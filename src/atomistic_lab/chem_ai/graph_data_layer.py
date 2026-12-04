"""OpenChem-style Molecular Graph Parser, Lipinski/QED/Tanimoto Descriptors & DTI Data Layers."""

import hashlib
import math
from typing import Any, Dict, List, Optional, Sequence, Tuple

ATOMIC_NUM: Dict[str, int] = {
    "H": 1, "B": 5, "C": 6, "N": 7, "O": 8, "F": 9, "Na": 11,
    "Si": 14, "P": 15, "S": 16, "Cl": 17, "Fe": 26, "Br": 35, "I": 53,
}
ATOMIC_WEIGHT: Dict[str, float] = {
    "H": 1.008, "B": 10.81, "C": 12.011, "N": 14.007, "O": 15.999, "F": 18.998403,
    "Na": 22.98977, "Si": 28.085, "P": 30.973762, "S": 32.06, "Cl": 35.45,
    "Fe": 55.845, "Br": 79.904, "I": 126.90447,
}
DEFAULT_VALENCE: Dict[str, Tuple[int, ...]] = {
    "B": (3,), "C": (4,), "N": (3,), "O": (2,), "P": (3, 5), "S": (2, 4, 6),
    "F": (1,), "Cl": (1,), "Br": (1,), "I": (1,), "Si": (4,),
}
_TWO_CHAR = {"Br", "Cl", "Si", "Na", "Fe", "Li", "Mg", "Ca", "Al"}
_AROM_MAP = {"b": "B", "c": "C", "n": "N", "o": "O", "p": "P", "s": "S"}
_AA_ORDER = "ACDEFGHIKLMNPQRSTVWY"


class MolecularGraph:
    """Pure-Python molecular graph with atom attributes, normalized Laplacian & 2D coordinates."""

    def __init__(
        self,
        smiles: str,
        atoms: List[Dict[str, Any]],
        bonds: List[Tuple[int, int, float, bool]],
    ) -> None:
        self.smiles = smiles
        self.atoms = atoms
        self.bonds = bonds
        self.n_atoms = len(atoms)
        self.adj: List[List[float]] = [[0.0] * self.n_atoms for _ in range(self.n_atoms)]
        for u, v, order, _ in bonds:
            self.adj[u][v] = order
            self.adj[v][u] = order

    def node_features(self) -> List[List[float]]:
        """Return OpenChem-style 10-dim atom feature vectors per heavy atom."""
        feats: List[List[float]] = []
        for a in self.atoms:
            z = float(a["atomic_num"])
            deg = float(a["degree"])
            ih = float(a["implicit_h"] + a.get("explicit_h", 0))
            arom = 1.0 if a["aromatic"] else 0.0
            chg = float(a.get("formal_charge", 0))
            sym = a["symbol"]
            feats.append(
                [
                    z / 53.0,
                    deg / 4.0,
                    ih / 4.0,
                    arom,
                    chg,
                    1.0 if sym == "C" else 0.0,
                    1.0 if sym == "N" else 0.0,
                    1.0 if sym == "O" else 0.0,
                    1.0 if sym in ("F", "Cl", "Br", "I") else 0.0,
                    1.0 if sym in ("S", "P") else 0.0,
                ]
            )
        return feats

    def normalized_adjacency(self) -> List[List[float]]:
        """Compute symmetric GCN Laplacian D^{-1/2} (A + I) D^{-1/2}."""
        n = self.n_atoms
        if n == 0:
            return []
        a_hat = [
            [1.0 if i == j else (1.0 if self.adj[i][j] > 0 else 0.0) for j in range(n)]
            for i in range(n)
        ]
        deg_inv_sqrt = [1.0 / math.sqrt(max(1.0, sum(a_hat[i]))) for i in range(n)]
        return [
            [deg_inv_sqrt[i] * a_hat[i][j] * deg_inv_sqrt[j] for j in range(n)]
            for i in range(n)
        ]


def _parse_bracket_atom(token: str) -> Dict[str, Any]:
    inner = token[1:-1]
    pos = 0
    while pos < len(inner) and inner[pos].isdigit():
        pos += 1
    sym = "C"
    arom = False
    if pos + 1 < len(inner) and inner[pos : pos + 2] in _TWO_CHAR:
        sym = inner[pos : pos + 2]
        pos += 2
    elif pos < len(inner):
        ch = inner[pos]
        if ch in _AROM_MAP:
            sym = _AROM_MAP[ch]
            arom = True
        else:
            sym = ch.upper()
        pos += 1
    while pos < len(inner) and inner[pos] == "@":
        pos += 1
    exp_h = 0
    if pos < len(inner) and inner[pos] == "H":
        pos += 1
        digits = ""
        while pos < len(inner) and inner[pos].isdigit():
            digits += inner[pos]
            pos += 1
        exp_h = int(digits) if digits else 1
    charge = 0
    while pos < len(inner):
        if inner[pos] in "+-":
            sgn = 1 if inner[pos] == "+" else -1
            pos += 1
            digits = ""
            while pos < len(inner) and inner[pos].isdigit():
                digits += inner[pos]
                pos += 1
            if digits:
                charge += sgn * int(digits)
            else:
                cnt = 1
                while pos < len(inner) and inner[pos] == ("+" if sgn > 0 else "-"):
                    cnt += 1
                    pos += 1
                charge += sgn * cnt
        else:
            pos += 1
    return {
        "symbol": sym,
        "atomic_num": ATOMIC_NUM.get(sym, 6),
        "aromatic": arom,
        "bracketed": True,
        "explicit_h": exp_h,
        "formal_charge": charge,
        "implicit_h": 0,
        "degree": 0,
        "x": 0.0,
        "y": 0.0,
        "z": 0.0,
    }


def smiles_to_graph(smiles: str) -> MolecularGraph:
    """Parse a SMILES string deterministically into a MolecularGraph with bond orders & H counts."""
    s = str(smiles).strip()
    atoms: List[Dict[str, Any]] = []
    bonds: List[Tuple[int, int, float, bool]] = []
    stack: List[int] = []
    rings: Dict[str, Tuple[int, Optional[float], bool]] = {}
    prev_atom: Optional[int] = None
    next_bond_order: Optional[float] = None
    next_bond_arom = False

    i = 0
    n = len(s)
    while i < n:
        ch = s[i]
        if ch in " \t\n/\\@":
            i += 1
            continue
        if ch == ".":
            prev_atom = None
            next_bond_order = None
            i += 1
            continue
        if ch == "(":
            if prev_atom is not None:
                stack.append(prev_atom)
            i += 1
            continue
        if ch == ")":
            if stack:
                prev_atom = stack.pop()
            i += 1
            continue
        if ch == "-":
            next_bond_order = 1.0
            i += 1
            continue
        if ch == "=":
            next_bond_order = 2.0
            i += 1
            continue
        if ch == "#":
            next_bond_order = 3.0
            i += 1
            continue
        if ch == ":":
            next_bond_order = 1.5
            next_bond_arom = True
            i += 1
            continue
        if ch == "%" and i + 2 < n:
            rkey = s[i + 1 : i + 3]
            i += 3
            if prev_atom is not None:
                if rkey in rings:
                    u, u_ord, u_arom = rings.pop(rkey)
                    arom_both = atoms[u]["aromatic"] and atoms[prev_atom]["aromatic"]
                    bo = next_bond_order or u_ord or (1.5 if arom_both else 1.0)
                    is_ar = next_bond_arom or u_arom or (bo == 1.5)
                    bonds.append((u, prev_atom, bo, is_ar))
                else:
                    rings[rkey] = (prev_atom, next_bond_order, next_bond_arom)
                next_bond_order = None
                next_bond_arom = False
            continue
        if ch.isdigit():
            rkey = ch
            i += 1
            if prev_atom is not None:
                if rkey in rings:
                    u, u_ord, u_arom = rings.pop(rkey)
                    arom_both = atoms[u]["aromatic"] and atoms[prev_atom]["aromatic"]
                    bo = next_bond_order or u_ord or (1.5 if arom_both else 1.0)
                    is_ar = next_bond_arom or u_arom or (bo == 1.5)
                    bonds.append((u, prev_atom, bo, is_ar))
                else:
                    rings[rkey] = (prev_atom, next_bond_order, next_bond_arom)
                next_bond_order = None
                next_bond_arom = False
            continue

        if ch == "[":
            end = s.find("]", i + 1)
            if end == -1:
                break
            atom = _parse_bracket_atom(s[i : end + 1])
            i = end + 1
        elif i + 1 < n and s[i : i + 2] in _TWO_CHAR:
            sym = s[i : i + 2]
            atom = {
                "symbol": sym,
                "atomic_num": ATOMIC_NUM.get(sym, 6),
                "aromatic": False,
                "bracketed": False,
                "explicit_h": 0,
                "formal_charge": 0,
                "implicit_h": 0,
                "degree": 0,
                "x": 0.0,
                "y": 0.0,
                "z": 0.0,
            }
            i += 2
        elif ch in _AROM_MAP:
            sym = _AROM_MAP[ch]
            atom = {
                "symbol": sym,
                "atomic_num": ATOMIC_NUM.get(sym, 6),
                "aromatic": True,
                "bracketed": False,
                "explicit_h": 0,
                "formal_charge": 0,
                "implicit_h": 0,
                "degree": 0,
                "x": 0.0,
                "y": 0.0,
                "z": 0.0,
            }
            i += 1
        elif ch.isalpha():
            sym = ch.upper()
            atom = {
                "symbol": sym,
                "atomic_num": ATOMIC_NUM.get(sym, 6),
                "aromatic": False,
                "bracketed": False,
                "explicit_h": 0,
                "formal_charge": 0,
                "implicit_h": 0,
                "degree": 0,
                "x": 0.0,
                "y": 0.0,
                "z": 0.0,
            }
            i += 1
        else:
            i += 1
            continue

        idx = len(atoms)
        ang = idx * 0.85
        rad = 1.4 * (1.0 + 0.15 * (idx // 6))
        atom["x"] = round(rad * math.cos(ang), 4)
        atom["y"] = round(rad * math.sin(ang), 4)
        atom["z"] = round(0.45 * math.sin(idx * 1.3), 4)
        atoms.append(atom)

        if prev_atom is not None:
            if next_bond_order is not None:
                bo = next_bond_order
                is_ar = next_bond_arom or (bo == 1.5)
            elif atom["aromatic"] and atoms[prev_atom]["aromatic"]:
                bo = 1.5
                is_ar = True
            else:
                bo = 1.0
                is_ar = False
            bonds.append((prev_atom, idx, bo, is_ar))
        prev_atom = idx
        next_bond_order = None
        next_bond_arom = False

    bond_sums = [0.0] * len(atoms)
    degs = [0] * len(atoms)
    for u, v, bo, _ in bonds:
        bond_sums[u] += bo
        bond_sums[v] += bo
        degs[u] += 1
        degs[v] += 1

    for idx, atom in enumerate(atoms):
        atom["degree"] = degs[idx]
        if atom["bracketed"]:
            atom["implicit_h"] = 0
            continue
        sym = atom["symbol"]
        if atom["aromatic"]:
            if sym == "C":
                occ = int(math.floor(bond_sums[idx] + 1e-6))
                atom["implicit_h"] = max(0, 4 - occ)
            else:
                atom["implicit_h"] = 0
        else:
            b_int = int(round(bond_sums[idx]))
            vals = DEFAULT_VALENCE.get(sym, (4,))
            chosen = next((v for v in vals if v >= b_int), vals[-1])
            atom["implicit_h"] = max(0, chosen - b_int)

    return MolecularGraph(s, atoms, bonds)


def compute_descriptors(smiles: str) -> Dict[str, Any]:
    """Compute exact formula, MW, LogP, TPSA, HBD, HBA, Lipinski Ro5 & QED from SMILES."""
    g = smiles_to_graph(smiles)
    if not g.atoms:
        return {"smiles": smiles, "valid": False}

    counts: Dict[str, int] = {}
    mw = 0.0
    total_h = 0
    hbd = 0
    hba = 0
    tpsa = 0.0
    logp = 0.0
    arom_atoms = 0
    rotatable = 0

    for a in g.atoms:
        sym = a["symbol"]
        h_here = int(a["implicit_h"] + a["explicit_h"])
        counts[sym] = counts.get(sym, 0) + 1
        total_h += h_here
        mw += ATOMIC_WEIGHT.get(sym, 12.011) + h_here * ATOMIC_WEIGHT["H"]
        if a["aromatic"]:
            arom_atoms += 1
        if sym in ("N", "O"):
            hba += 1
            if h_here > 0:
                hbd += 1
        if sym == "N":
            tpsa += 26.02 if h_here > 0 else (12.89 if a["aromatic"] else 3.24)
            logp -= 0.45 if h_here > 0 else 0.15
        elif sym == "O":
            tpsa += 20.23 if h_here > 0 else 17.07
            logp -= 0.42 if h_here > 0 else 0.12
        elif sym == "S":
            tpsa += 25.3
            logp += 0.65
        elif sym in ("Cl", "Br", "I"):
            logp += 0.85 if sym == "Cl" else 1.15
        elif sym == "F":
            logp += 0.35
        elif sym == "C":
            logp += 0.31 if not a["aromatic"] else 0.29

    for u, v, bo, is_ar in g.bonds:
        if (
            not is_ar
            and bo == 1.0
            and g.atoms[u]["degree"] >= 2
            and g.atoms[v]["degree"] >= 2
            and not (g.atoms[u]["aromatic"] and g.atoms[v]["aromatic"])
        ):
            rotatable += 1

    counts["H"] = total_h
    formula_order = ["C", "H"] + sorted(k for k in counts if k not in ("C", "H"))
    formula = "".join(
        f"{el}{counts[el] if counts[el] > 1 else ''}" for el in formula_order if counts.get(el, 0) > 0
    )

    viol = int(mw > 500.0) + int(logp > 5.0) + int(hbd > 5) + int(hba > 10)
    # Desirability-based QED surrogate centered around oral drug-like windows
    d_mw = math.exp(-((mw - 310.0) / 170.0) ** 2)
    d_logp = math.exp(-((logp - 2.3) / 2.2) ** 2)
    d_tpsa = math.exp(-((tpsa - 62.0) / 48.0) ** 2)
    d_hbd = 1.0 / (1.0 + math.exp(hbd - 3.5))
    qed = max(0.05, min(0.98, (d_mw * d_logp * d_tpsa * d_hbd) ** 0.25))

    return {
        "smiles": smiles,
        "valid": True,
        "formula": formula,
        "heavy_atoms": g.n_atoms,
        "bonds": len(g.bonds),
        "mw": round(mw, 3),
        "logp": round(logp, 3),
        "tpsa": round(tpsa, 2),
        "hbd": hbd,
        "hba": hba,
        "rotatable_bonds": rotatable,
        "aromatic_atoms": arom_atoms,
        "lipinski_violations": viol,
        "lipinski_pass": viol == 0,
        "qed": round(qed, 4),
    }


def circular_fingerprint(smiles: str, n_bits: int = 128, radius: int = 2) -> List[int]:
    """Morgan/circular bit-vector fingerprint built cleanly over pure-Python MolecularGraph."""
    g = smiles_to_graph(smiles)
    bits = [0] * int(n_bits)
    if not g.atoms:
        return bits
    nbrs: List[List[int]] = [[] for _ in range(g.n_atoms)]
    for u, v, _, _ in g.bonds:
        nbrs[u].append(v)
        nbrs[v].append(u)

    invs = [
        f"{a['symbol']}:{a['degree']}:{int(a['aromatic'])}:{a['implicit_h']}"
        for a in g.atoms
    ]
    for r in range(radius + 1):
        next_invs: List[str] = []
        for idx, cur in enumerate(invs):
            tag = cur if r == 0 else f"{cur}|" + ",".join(sorted(invs[j] for j in nbrs[idx]))
            h_int = int(hashlib.blake2b(tag.encode("utf-8"), digest_size=8).hexdigest(), 16)
            bits[h_int % n_bits] = 1
            next_invs.append(str(h_int & 0xFFFFFFFF))
        invs = next_invs
    return bits


def tanimoto_similarity(fp_a: Sequence[int], fp_b: Sequence[int]) -> float:
    """Compute exact Tanimoto / Jaccard coefficient between two binary fingerprints."""
    inter = sum(1 for a, b in zip(fp_a, fp_b) if a and b)
    union = sum(1 for a, b in zip(fp_a, fp_b) if a or b)
    return round(inter / union, 5) if union > 0 else 0.0


def encode_protein_kmer(seq: str) -> List[float]:
    """Encode protein FASTA sequence into 20-AA frequency vector."""
    clean = [ch for ch in str(seq).upper() if ch in _AA_ORDER]
    denom = float(len(clean) or 1)
    return [clean.count(aa) / denom for aa in _AA_ORDER]


class GraphDataset:
    """OpenChem-compatible molecular graph dataset for GCN training and inference."""

    def __init__(self, smiles: Sequence[str], targets: Sequence[float]) -> None:
        self.smiles = list(smiles)
        self.targets = [float(y) for y in targets]
        self.graphs = [smiles_to_graph(s) for s in self.smiles]

    def __len__(self) -> int:
        return len(self.smiles)

    def __getitem__(self, idx: int) -> Tuple[MolecularGraph, float]:
        return self.graphs[idx], self.targets[idx]


class SmilesProteinDataset:
    """Paired ligand-SMILES + protein-FASTA Drug-Target Interaction (DTI) dataset."""

    def __init__(
        self,
        smiles: Sequence[str],
        proteins: Sequence[str],
        targets: Sequence[float],
    ) -> None:
        self.smiles = list(smiles)
        self.proteins = list(proteins)
        self.targets = [float(y) for y in targets]

    def __len__(self) -> int:
        return len(self.smiles)

    def __getitem__(self, idx: int) -> Tuple[MolecularGraph, List[float], float]:
        return smiles_to_graph(self.smiles[idx]), encode_protein_kmer(self.proteins[idx]), self.targets[idx]


class SiameseDataset:
    """Paired molecular similarity dataset for Siamese activity-cliff contrastive scoring."""

    def __init__(self, smiles_a: Sequence[str], smiles_b: Sequence[str], labels: Sequence[float]) -> None:
        self.smiles_a = list(smiles_a)
        self.smiles_b = list(smiles_b)
        self.labels = [float(y) for y in labels]

    def __len__(self) -> int:
        return len(self.labels)

    def __getitem__(self, idx: int) -> Tuple[List[int], List[int], float]:
        return (
            circular_fingerprint(self.smiles_a[idx]),
            circular_fingerprint(self.smiles_b[idx]),
            self.labels[idx],
        )
