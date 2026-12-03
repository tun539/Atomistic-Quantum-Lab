"""Shared pure-Python numerical primitives used across all sovereign physics engines."""

import math
from typing import Any, Callable, List, Sequence, Tuple


def vec_dot(a: Sequence[float], b: Sequence[float]) -> float:
    """Return Euclidean inner product of two vectors."""
    return sum(x * y for x, y in zip(a, b))


def vec_norm(a: Sequence[float]) -> float:
    """Return Euclidean L2 norm of a vector."""
    return math.sqrt(vec_dot(a, a))


def vec_cross(a: Sequence[float], b: Sequence[float]) -> List[float]:
    """Return 3D cross product a x b."""
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]


def linspace(start: float, stop: float, num: int) -> List[float]:
    """Return ``num`` evenly spaced floats over ``[start, stop]``."""
    if num <= 1:
        return [float(start)]
    step = (stop - start) / (num - 1)
    return [start + i * step for i in range(num)]


def _lincomb(a: Any, b: Any, scale: float) -> Any:
    """Recursively compute ``a + scale * b`` over scalars or nested lists."""
    if isinstance(a, list):
        return [_lincomb(x, y, scale) for x, y in zip(a, b)]
    return a + scale * b


def rk4_step(
    rhs: Callable[[Any, float], Any],
    state: Any,
    t: float,
    dt: float,
) -> Any:
    """Advance ``state`` by ``dt`` using classical 4th-order Runge-Kutta."""
    k1 = rhs(state, t)
    k2 = rhs(_lincomb(state, k1, 0.5 * dt), t + 0.5 * dt)
    k3 = rhs(_lincomb(state, k2, 0.5 * dt), t + 0.5 * dt)
    k4 = rhs(_lincomb(state, k3, dt), t + dt)
    s12 = _lincomb(k1, k2, 2.0)
    s34 = _lincomb(k4, k3, 2.0)
    total = _lincomb(s12, s34, 1.0)
    return _lincomb(state, total, dt / 6.0)


def central_grad(
    fn: Callable[[Any], float],
    coords: Any,
    h: float = 1e-5,
) -> Any:
    """Compute central finite-difference gradient for flat or Nx3 coordinate lists."""
    if coords and isinstance(coords[0], (list, tuple)):
        work = [list(row) for row in coords]
        grad: List[List[float]] = []
        inv_2h = 0.5 / h
        for i, row in enumerate(work):
            g_row: List[float] = []
            for d in range(len(row)):
                orig = row[d]
                row[d] = orig + h
                ep = fn(work)
                row[d] = orig - h
                em = fn(work)
                row[d] = orig
                g_row.append((ep - em) * inv_2h)
            grad.append(g_row)
        return grad

    work_flat = list(coords)
    grad_flat: List[float] = []
    inv_2h = 0.5 / h
    for i in range(len(work_flat)):
        orig = work_flat[i]
        work_flat[i] = orig + h
        ep = fn(work_flat)
        work_flat[i] = orig - h
        em = fn(work_flat)
        work_flat[i] = orig
        grad_flat.append((ep - em) * inv_2h)
    return grad_flat


def jacobi_eigh(
    mat: Sequence[Sequence[float]],
    tol: float = 1e-12,
    max_sweeps: int = 60,
) -> Tuple[List[float], List[List[float]]]:
    """Diagonalize a real symmetric matrix via Jacobi rotations.

    Returns ``(evals, evecs)`` sorted ascending where column ``k`` of ``evecs``
    (``[evecs[i][k] for i in range(n)]``) is the eigenvector for ``evals[k]``.
    """
    n = len(mat)
    if n == 0:
        return [], []
    a = [[float(mat[i][j]) for j in range(n)] for i in range(n)]
    v = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
    if n == 1:
        return [a[0][0]], v

    for _ in range(max_sweeps):
        off_max = 0.0
        for p_idx in range(n - 1):
            for q_idx in range(p_idx + 1, n):
                apq = a[p_idx][q_idx]
                if abs(apq) > off_max:
                    off_max = abs(apq)
                if abs(apq) <= tol:
                    continue
                app = a[p_idx][p_idx]
                aqq = a[q_idx][q_idx]
                tau = (aqq - app) / (2.0 * apq)
                t = (1.0 / (tau + math.sqrt(1.0 + tau * tau))) if tau >= 0.0 else (
                    -1.0 / (-tau + math.sqrt(1.0 + tau * tau))
                )
                c = 1.0 / math.sqrt(1.0 + t * t)
                s = t * c

                a[p_idx][p_idx] = app - t * apq
                a[q_idx][q_idx] = aqq + t * apq
                a[p_idx][q_idx] = 0.0
                a[q_idx][p_idx] = 0.0

                for k in range(n):
                    if k != p_idx and k != q_idx:
                        akp = a[k][p_idx]
                        akq = a[k][q_idx]
                        a[k][p_idx] = a[p_idx][k] = c * akp - s * akq
                        a[k][q_idx] = a[q_idx][k] = s * akp + c * akq
                    vkp = v[k][p_idx]
                    vkq = v[k][q_idx]
                    v[k][p_idx] = c * vkp - s * vkq
                    v[k][q_idx] = s * vkp + c * vkq
        if off_max <= tol:
            break

    order = sorted(range(n), key=lambda k: a[k][k])
    evals = [a[k][k] for k in order]
    evecs = [[v[i][k] for k in order] for i in range(n)]
    return evals, evecs
