"""Quantum circuit optimizers: analytic Rotosolve and noisy SPSA."""

import math
import random
from typing import Callable, Dict, List, Sequence


class RotosolveOptimizer:
    """Gradient-free closed-form coordinate minimizer for parameterized rotation circuits."""

    def minimize(
        self,
        fn: Callable[[Sequence[float]], float],
        theta0: Sequence[float],
        cycles: int = 3,
    ) -> Dict[str, object]:
        theta = list(theta0)
        history: List[float] = [float(fn(theta))]
        n_evals = 1
        half_pi = 0.5 * math.pi

        for _ in range(cycles):
            for idx in range(len(theta)):
                th0 = list(theta)
                th0[idx] = 0.0
                m0 = float(fn(th0))

                thp = list(theta)
                thp[idx] = half_pi
                mp = float(fn(thp))

                thm = list(theta)
                thm[idx] = -half_pi
                mm = float(fn(thm))
                n_evals += 3

                theta[idx] = -half_pi - math.atan2(2.0 * m0 - mp - mm, mp - mm)
                history.append(float(fn(theta)))
                n_evals += 1

        return {
            "theta": theta,
            "initial_loss": history[0],
            "final_loss": history[-1],
            "history": history,
            "n_evals": n_evals,
            "improved": bool(history[-1] <= history[0] + 1e-12),
        }


class SPSAOptimizer:
    """Simultaneous Perturbation Stochastic Approximation using 2 circuit evaluations per step."""

    def __init__(self, a: float = 0.35, c: float = 0.12, alpha: float = 0.602, gamma: float = 0.101) -> None:
        self.a = float(a)
        self.c = float(c)
        self.alpha = float(alpha)
        self.gamma = float(gamma)

    def minimize(
        self,
        fn: Callable[[Sequence[float]], float],
        theta0: Sequence[float],
        steps: int = 25,
        seed: int = 42,
    ) -> Dict[str, object]:
        rng = random.Random(seed)
        theta = list(theta0)
        history: List[float] = [float(fn(theta))]
        n_evals = 1

        for k in range(steps):
            ak = self.a / ((k + 2.0) ** self.alpha)
            ck = self.c / ((k + 1.0) ** self.gamma)
            delta = [1.0 if rng.random() > 0.5 else -1.0 for _ in theta]
            tp = [t + ck * d for t, d in zip(theta, delta)]
            tm = [t - ck * d for t, d in zip(theta, delta)]
            yp = float(fn(tp))
            ym = float(fn(tm))
            n_evals += 2
            grad_scale = (yp - ym) / (2.0 * ck)
            theta = [t - ak * grad_scale / d for t, d in zip(theta, delta)]
            history.append(float(fn(theta)))
            n_evals += 1

        return {
            "theta": theta,
            "initial_loss": history[0],
            "final_loss": history[-1],
            "history": history,
            "n_evals": n_evals,
            "improved": bool(history[-1] <= history[0] + 1e-6),
        }
