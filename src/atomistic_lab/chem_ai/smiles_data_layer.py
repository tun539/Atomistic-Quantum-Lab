"""OpenChem-style SMILES Data Layer: tokenizer, DFS enumerator, and batchable dataset."""

import random
import re
from typing import Any, Dict, List, Optional, Sequence, Tuple

_SMILES_TOKEN_RE = re.compile(
    r"(\[[^\]]+\]|Br?|Cl?|Si|Na|Fe|Li|Mg|Ca|Al|%[0-9]{2}|@@?|//?|\\\\|[^\s])"
)


def tokenize_smiles(smiles: str) -> List[str]:
    """Tokenize a SMILES string preserving bracket atoms, halogens, stereochemistry & rings."""
    return _SMILES_TOKEN_RE.findall(str(smiles).strip())


class SmilesTokenizer:
    """Vocabulary encoder/decoder mapping chemical SMILES strings into integer tensors & one-hot."""

    def __init__(self, max_len: int = 64) -> None:
        self.max_len = int(max_len)
        self.pad_token = "<PAD>"
        self.unk_token = "<UNK>"
        self.bos_token = "<BOS>"
        self.eos_token = "<EOS>"
        self.token_to_id: Dict[str, int] = {
            self.pad_token: 0,
            self.unk_token: 1,
            self.bos_token: 2,
            self.eos_token: 3,
        }
        self.id_to_token: Dict[int, str] = {v: k for k, v in self.token_to_id.items()}

    def fit(self, smiles_list: Sequence[str]) -> "SmilesTokenizer":
        for smi in smiles_list:
            for tok in tokenize_smiles(smi):
                if tok not in self.token_to_id:
                    idx = len(self.token_to_id)
                    self.token_to_id[tok] = idx
                    self.id_to_token[idx] = tok
        return self

    @property
    def vocab_size(self) -> int:
        return len(self.token_to_id)

    def encode(self, smiles: str, max_len: Optional[int] = None, add_special: bool = True) -> List[int]:
        lim = int(max_len or self.max_len)
        toks = tokenize_smiles(smiles)
        ids = [self.token_to_id.get(t, 1) for t in toks]
        if add_special:
            ids = [2] + ids[: max(0, lim - 2)] + [3]
        else:
            ids = ids[:lim]
        if len(ids) < lim:
            ids.extend([0] * (lim - len(ids)))
        return ids

    def decode(self, ids: Sequence[int]) -> str:
        toks: List[str] = []
        for idx in ids:
            tok = self.id_to_token.get(int(idx), "")
            if tok in ("", self.pad_token, self.bos_token):
                continue
            if tok == self.eos_token:
                break
            toks.append(tok)
        return "".join(toks)

    def one_hot(self, smiles: str, max_len: Optional[int] = None) -> List[List[float]]:
        ids = self.encode(smiles, max_len=max_len)
        v = self.vocab_size
        out: List[List[float]] = []
        for idx in ids:
            row = [0.0] * v
            row[idx] = 1.0
            out.append(row)
        return out


class SmilesEnumerator:
    """Data-augmentation enumerator generating diverse equivalent non-canonical SMILES."""

    def randomize_smiles(self, smiles: str, seed: Optional[int] = None) -> str:
        try:
            from rdkit import Chem  # type: ignore

            mol = Chem.MolFromSmiles(smiles)
            if mol is not None:
                return str(Chem.MolToSmiles(mol, doRandom=True, canonical=False))
        except Exception:
            pass

        from atomistic_lab.chem_ai.graph_data_layer import smiles_to_graph

        graph = smiles_to_graph(smiles)
        if not graph.atoms:
            return smiles
        rng = random.Random(seed)
        return _dfs_serialize_graph(graph, rng)

    def enumerate_many(self, smiles: str, n: int = 5, seed: int = 42) -> List[str]:
        seen: List[str] = [smiles]
        for k in range(n * 3):
            if len(seen) >= n:
                break
            cand = self.randomize_smiles(smiles, seed=seed + k)
            if cand and cand not in seen:
                seen.append(cand)
        return seen


def _atom_smiles_token(atom: Dict[str, Any]) -> str:
    sym = str(atom["symbol"])
    arom = bool(atom["aromatic"])
    ch = int(atom.get("formal_charge", 0))
    exp_h = int(atom.get("explicit_h", 0))
    base = sym.lower() if arom else sym
    if ch != 0 or (arom and exp_h > 0 and sym == "N"):
        h_part = f"H{exp_h if exp_h > 1 else ''}" if exp_h > 0 else ""
        c_part = (
            f"+{ch if ch > 1 else ''}"
            if ch > 0
            else (f"-{abs(ch) if ch < -1 else ''}" if ch < 0 else "")
        )
        return f"[{base}{h_part}{c_part}]"
    return base


def _dfs_serialize_graph(graph: Any, rng: random.Random) -> str:
    n = len(graph.atoms)
    if n == 0:
        return ""
    adj: List[List[Tuple[int, float, bool]]] = [[] for _ in range(n)]
    for u, v, order, arom in graph.bonds:
        adj[u].append((v, order, arom))
        adj[v].append((u, order, arom))

    start = rng.randrange(n)
    visited = [False] * n
    parent = [-1] * n
    ring_counter = 1
    out_parts: Dict[int, List[str]] = {i: [] for i in range(n)}
    children: List[List[int]] = [[] for _ in range(n)]

    def _dfs(u: int) -> None:
        nonlocal ring_counter
        visited[u] = True
        nbrs = list(adj[u])
        rng.shuffle(nbrs)
        for v, b_order, b_arom in nbrs:
            if not visited[v]:
                parent[v] = u
                children[u].append(v)
                out_parts[v].append(_bond_prefix(b_order, b_arom))
                _dfs(v)
            elif v != parent[u] and u < v:
                lbl = str(ring_counter) if ring_counter < 10 else f"%{ring_counter}"
                ring_counter += 1
                b_sym = _bond_prefix(b_order, b_arom)
                out_parts[u].append(f"{b_sym}{lbl}")
                out_parts[v].append(lbl)

    _dfs(start)

    def _emit(u: int, skip_bond: bool = False) -> str:
        tok = _atom_smiles_token(graph.atoms[u])
        p_bond = "" if skip_bond else (out_parts[u][0] if parent[u] != -1 else "")
        ring_labels = out_parts[u][1:] if parent[u] != -1 else out_parts[u]
        ch_list = children[u]
        tail = ""
        if len(ch_list) == 1:
            tail = _emit(ch_list[0])
        elif len(ch_list) > 1:
            branches = "".join(f"({_emit(ch)})" for ch in ch_list[:-1])
            tail = branches + _emit(ch_list[-1])
        return f"{p_bond}{tok}{''.join(ring_labels)}{tail}"

    return _emit(start, skip_bond=True)


def _bond_prefix(order: float, aromatic: bool) -> str:
    if aromatic:
        return ""
    if order >= 2.9:
        return "#"
    if order >= 1.9:
        return "="
    return ""


class SmilesDataset:
    """OpenChem-compatible SMILES dataset supporting tokenization, augmentation & mini-batching."""

    def __init__(
        self,
        smiles: Sequence[str],
        targets: Sequence[float],
        max_len: int = 48,
        augment: bool = False,
        seed: int = 42,
        tokenizer: Optional[SmilesTokenizer] = None,
    ) -> None:
        if len(smiles) != len(targets):
            raise ValueError("smiles and targets must have equal length")
        self.smiles = list(smiles)
        self.targets = [float(y) for y in targets]
        self.max_len = int(max_len)
        self.augment = bool(augment)
        self.seed = int(seed)
        self.enumerator = SmilesEnumerator()
        if tokenizer is None:
            self.tokenizer = SmilesTokenizer(max_len=self.max_len).fit(self.smiles)
        else:
            self.tokenizer = tokenizer

    def __len__(self) -> int:
        return len(self.smiles)

    def __getitem__(self, idx: int) -> Tuple[List[int], float, str]:
        smi = self.smiles[idx]
        if self.augment:
            smi = self.enumerator.randomize_smiles(smi, seed=self.seed + idx)
        return self.tokenizer.encode(smi, max_len=self.max_len), self.targets[idx], smi

    def train_val_split(self, val_frac: float = 0.25) -> Tuple["SmilesDataset", "SmilesDataset"]:
        n_val = max(1, int(round(len(self.smiles) * val_frac)))
        split = len(self.smiles) - n_val
        train_ds = SmilesDataset(
            self.smiles[:split],
            self.targets[:split],
            max_len=self.max_len,
            augment=self.augment,
            seed=self.seed,
            tokenizer=self.tokenizer,
        )
        val_ds = SmilesDataset(
            self.smiles[split:],
            self.targets[split:],
            max_len=self.max_len,
            augment=False,
            seed=self.seed,
            tokenizer=self.tokenizer,
        )
        return train_ds, val_ds

    def get_batches(self, batch_size: int = 8) -> List[Tuple[List[List[int]], List[float]]]:
        batches: List[Tuple[List[List[int]], List[float]]] = []
        for start in range(0, len(self), batch_size):
            xs, ys = [], []
            for i in range(start, min(len(self), start + batch_size)):
                x, y, _ = self[i]
                xs.append(x)
                ys.append(y)
            batches.append((xs, ys))
        return batches
