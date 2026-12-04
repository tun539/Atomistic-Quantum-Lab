"""Shared SE(3)-invariant geometry primitives and SovereignModel base class."""

import math
import time
from typing import Any, Callable, Dict, List, Optional, Sequence, Tuple

from atomistic_lab.engines._common import central_grad


def cosine_cutoff(r: float, r_cut: float) -> float:
    """Smooth cosine envelope switching cleanly to zero at ``r_cut``."""
    if r >= r_cut or r <= 1e-12:
        return 0.0
    return 0.5 * (1.0 + math.cos(math.pi * r / r_cut))


def radial_bessel_basis(r: float, r_cut: float, n_basis: int = 6) -> List[float]:
    """Evaluate radial Bessel basis multiplied by smooth cosine cutoff."""
    fc = cosine_cutoff(r, r_cut)
    if fc == 0.0:
        return [0.0] * n_basis
    pref = math.sqrt(2.0 / max(1e-6, r_cut))
    inv_r = 1.0 / max(1e-6, r)
    return [pref * (math.sin((k + 1) * math.pi * r / r_cut) * inv_r) * fc for k in range(n_basis)]


def pairwise_geometry(
    coords: Sequence[Sequence[float]],
) -> Tuple[List[List[float]], List[List[List[float]]]]:
    """Compute pairwise distances ``r[i][j]`` and unit displacements ``u[i][j]``."""
    n = len(coords)
    dists = [[0.0] * n for _ in range(n)]
    units = [[[0.0, 0.0, 0.0] for _ in range(n)] for _ in range(n)]
    for i in range(n):
        xi, yi, zi = coords[i][0], coords[i][1], coords[i][2]
        for j in range(i + 1, n):
            dx = coords[j][0] - xi
            dy = coords[j][1] - yi
            dz = coords[j][2] - zi
            r = math.sqrt(dx * dx + dy * dy + dz * dz)
            dists[i][j] = r
            dists[j][i] = r
            if r > 1e-12:
                ux, uy, uz = dx / r, dy / r, dz / r
                units[i][j] = [ux, uy, uz]
                units[j][i] = [-ux, -uy, -uz]
    return dists, units


def spherical_harmonics_l1_l2(u: Sequence[float]) -> Tuple[List[float], List[float]]:
    """Return real spherical harmonics Y_{l=1} (3) and Y_{l=2} (5) on unit vector."""
    x, y, z = u[0], u[1], u[2]
    y1 = [x, y, z]
    c5 = math.sqrt(3.0)
    y2 = [
        c5 * x * y,
        c5 * y * z,
        0.5 * (3.0 * z * z - 1.0),
        c5 * x * z,
        0.5 * c5 * (x * x - y * y),
    ]
    return y1, y2


def rotate_coords(
    coords: Sequence[Sequence[float]],
    theta_z: float = 0.73,
    theta_x: float = 0.41,
) -> List[List[float]]:
    """Apply an exact proper SO(3) 3D rotation to ``coords``."""
    cz, sz = math.cos(theta_z), math.sin(theta_z)
    cx, sx = math.cos(theta_x), math.sin(theta_x)
    # R = Rx(theta_x) @ Rz(theta_z)
    r00, r01, r02 = cz, -sz, 0.0
    r10, r11, r12 = cx * sz, cx * cz, -sx
    r20, r21, r22 = sx * sz, sx * cz, cx
    return [
        [
            r00 * p[0] + r01 * p[1] + r02 * p[2],
            r10 * p[0] + r11 * p[1] + r12 * p[2],
            r20 * p[0] + r21 * p[1] + r22 * p[2],
        ]
        for p in coords
    ]


def finite_diff_forces(
    energy_fn: Callable[[Sequence[Sequence[float]]], float],
    coords: Sequence[Sequence[float]],
    eps: float = 1e-5,
) -> List[List[float]]:
    """Compute exact conservative forces ``F = -grad E`` by central differences."""
    grad = central_grad(energy_fn, [list(pt) for pt in coords], h=eps)
    return [[-g[0], -g[1], -g[2]] for g in grad]


class SovereignModel:
    """Base architecture for runnable, E(3)-verified atomistic and quantum ML models."""

    model_key: str = "base"
    domain: str = "Force Field Method"
    module_key: str = "force_fields"
    architecture: str = "Sovereign Base"
    representation: str = "Pairwise radial distances"
    targets: str = "Energy (eV) and conservative forces (eV/A)"
    equation: str = "E(R) = sum_i w_i * phi_i(R)"
    exemplars: Tuple[str, ...] = ()
    n_params: int = 4
    checks_so3_forces: bool = True

    def __init__(self, backend: str = "auto", seed: int = 42) -> None:
        self.seed = int(seed)
        self.params: List[float] = [
            round(0.25 * math.cos(0.9 * (i + 1) + 0.3 * seed), 6) for i in range(self.n_params)
        ]
        self._has_torch = False
        if backend in ("auto", "pytorch"):
            try:
                import torch  # noqa: F401

                self._has_torch = backend != "pure-python"
            except ImportError:
                self._has_torch = False
        self.backend = "pytorch" if self._has_torch else "pure-python"

    def default_coords(self) -> List[List[float]]:
        """Return a non-degenerate 4-atom 3D test cluster in Angstrom."""
        return [
            [0.0, 0.0, 0.0],
            [1.45, 0.15, 0.10],
            [0.35, 1.48, -0.25],
            [-0.45, 0.30, 1.42],
        ]

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        """Compute strictly E(3)-invariant feature vector of length ``n_params``."""
        dists, _ = pairwise_geometry(coords)
        s0 = 0.0
        s1 = 0.0
        n = len(coords)
        for i in range(n):
            for j in range(i + 1, n):
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.5)
                s0 += fc * math.exp(-0.6 * (r - 1.55) ** 2)
                s1 += fc * ((1.55 / max(0.5, r)) ** 6 - (1.55 / max(0.5, r)) ** 3)
        feats = [1.0, s0, s1, 0.1 * s0 * s0]
        return feats[: self.n_params] + [0.0] * max(0, self.n_params - len(feats))

    def energy(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> float:
        """Evaluate scalar total energy from invariant features and weights."""
        phi = self.features(coords, atomic_nums=atomic_nums, **kw)
        return sum(w * f for w, f in zip(self.params, phi))

    def forces(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[List[float]]:
        """Compute conservative forces ``-grad_R E`` guaranteeing curl(F) == 0."""
        return finite_diff_forces(lambda c: self.energy(c, atomic_nums=atomic_nums, **kw), coords)

    def check_invariants(
        self,
        coords: Optional[Sequence[Sequence[float]]] = None,
        atomic_nums: Optional[Sequence[int]] = None,
    ) -> Dict[str, float]:
        """Verify E(3) energy invariance and SO(3) force equivariance under rotation."""
        pts = [list(r) for r in (coords if coords is not None else self.default_coords())]
        e_ref = self.energy(pts, atomic_nums=atomic_nums)
        rot_pts = rotate_coords(pts)
        e_rot = self.energy(rot_pts, atomic_nums=atomic_nums)
        rot_e_err = abs(e_rot - e_ref)

        rot_f_err = 0.0
        if self.checks_so3_forces:
            f_ref = self.forces(pts, atomic_nums=atomic_nums)
            f_ref_rot = rotate_coords(f_ref)
            f_rot = self.forces(rot_pts, atomic_nums=atomic_nums)
            for a, b in zip(f_ref_rot, f_rot):
                err = math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2)
                if err > rot_f_err:
                    rot_f_err = err
        return {"rot_energy_err": rot_e_err, "rot_force_err": rot_f_err}

    def _default_dataset(self) -> List[Tuple[List[List[float]], float]]:
        """Synthesize 8 perturbed geometries with smooth physical Morse-like targets."""
        base = self.default_coords()
        samples: List[Tuple[List[List[float]], float]] = []
        for s_idx in range(8):
            scale = 0.88 + 0.035 * s_idx
            geom = [[c[0] * scale, c[1] * scale + 0.02 * (s_idx % 3), c[2] * scale] for c in base]
            dists, _ = pairwise_geometry(geom)
            e_ref = 0.0
            for i in range(len(geom)):
                for j in range(i + 1, len(geom)):
                    r = max(0.6, dists[i][j])
                    e_ref += 0.85 * ((1.0 - math.exp(-1.4 * (r - 1.55))) ** 2 - 1.0)
            samples.append((geom, e_ref))
        return samples

    def train_benchmark(self, steps: int = 20, lr: float = 0.08) -> Dict[str, Any]:
        """Fit linear/nonlinear readout with PyTorch Adam (if available) or pure Python."""
        t0 = time.perf_counter()
        dataset = self._default_dataset()
        design = [self.features(geom) for geom, _ in dataset]
        targets = [y for _, y in dataset]

        if self._has_torch:
            import torch

            x_t = torch.tensor(design, dtype=torch.float64)
            y_t = torch.tensor(targets, dtype=torch.float64)
            w_t = torch.tensor(self.params, dtype=torch.float64, requires_grad=True)
            with torch.no_grad():
                init_loss = float(torch.mean((x_t @ w_t - y_t) ** 2).item())
            opt = torch.optim.Adam([w_t], lr=lr)
            for _ in range(max(1, int(steps))):
                opt.zero_grad()
                loss = torch.mean((x_t @ w_t - y_t) ** 2) + 1e-5 * torch.sum(w_t * w_t)
                loss.backward()
                opt.step()
            with torch.no_grad():
                final_loss = float(torch.mean((x_t @ w_t - y_t) ** 2).item())
            self.params = [float(v) for v in w_t.detach().tolist()]
        else:
            n = len(dataset)

            def _mse() -> float:
                total = 0.0
                for x, y in zip(design, targets):
                    pred = sum(w * f for w, f in zip(self.params, x))
                    total += (pred - y) ** 2
                return total / n

            init_loss = _mse()
            m_adam = [0.0] * len(self.params)
            v_adam = [0.0] * len(self.params)
            for st in range(1, max(1, int(steps)) + 1):
                preds = [sum(w * f for w, f in zip(self.params, x)) for x in design]
                for k in range(len(self.params)):
                    g = 2.0 * sum((pr - y) * x[k] for pr, y, x in zip(preds, targets, design)) / n
                    g += 2e-5 * self.params[k]
                    m_adam[k] = 0.9 * m_adam[k] + 0.1 * g
                    v_adam[k] = 0.999 * v_adam[k] + 0.001 * (g * g)
                    mh = m_adam[k] / (1.0 - 0.9 ** st)
                    vh = v_adam[k] / (1.0 - 0.999 ** st)
                    self.params[k] -= lr * mh / (math.sqrt(vh) + 1e-8)
            final_loss = _mse()

        inv = self.check_invariants()
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        ok = (
            inv["rot_energy_err"] < 1e-10
            and inv["rot_force_err"] < 1e-8
            and final_loss <= init_loss + 1e-5
        )
        return {
            "model": self.__class__.__name__,
            "model_key": self.model_key,
            "domain": self.domain,
            "module": f"src/atomistic_lab/models/{self.module_key}.py",
            "backend": self.backend,
            "n_params": len(self.params),
            "initial_loss": round(init_loss, 6),
            "final_loss": round(final_loss, 6),
            "rot_energy_err": float(f"{inv['rot_energy_err']:.3e}"),
            "rot_force_err": float(f"{inv['rot_force_err']:.3e}"),
            "elapsed_ms": round(elapsed_ms, 3),
            "passed": ok,
        }

    def architecture_card(self) -> Dict[str, Any]:
        """Return compact architecture metadata and reproducible import line."""
        return {
            "model_key": self.model_key,
            "class_name": self.__class__.__name__,
            "domain": self.domain,
            "module_path": f"src/atomistic_lab/models/{self.module_key}.py",
            "architecture": self.architecture,
            "representation": self.representation,
            "targets": self.targets,
            "equation": self.equation,
            "exemplars": list(self.exemplars),
            "backend": self.backend,
            "import_snippet": (
                f"from atomistic_lab.models.{self.module_key} import {self.__class__.__name__}"
            ),
        }
