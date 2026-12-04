"""High-level QML layers & models: PQC, ControlledPQC, NoisyPQC, QCNN, and QAOA MaxCut."""

import math
from typing import Dict, List, Optional, Sequence, Tuple, Union

from atomistic_lab.qml.circuits import NoisyQuantumSimulator, ParameterizedCircuit, QuantumCircuit
from atomistic_lab.qml.differentiators import AdjointDifferentiator, ParameterShiftDifferentiator


class PQCLayer:
    """Parameterized Quantum Circuit layer with Adam optimization and optional PyTorch autograd bridge."""

    def __init__(
        self,
        pqc: ParameterizedCircuit,
        observable: Union[str, Dict[str, float]] = "Z",
        theta_init: Optional[Sequence[float]] = None,
    ) -> None:
        self.pqc = pqc
        self.observable = observable if isinstance(observable, dict) else observable
        if isinstance(self.observable, str) and len(self.observable) != pqc.n_qubits:
            self.observable = self.observable[0] + "I" * (pqc.n_qubits - 1)
        self.theta = list(theta_init) if theta_init is not None else [0.35] * pqc.n_params
        self.adjoint = AdjointDifferentiator()
        self.param_shift = ParameterShiftDifferentiator()

    def forward(self, theta: Optional[Sequence[float]] = None) -> float:
        t = self.theta if theta is None else theta
        return self.pqc.expectation(t, self.observable)

    def gradients(self, theta: Optional[Sequence[float]] = None, method: str = "adjoint") -> List[float]:
        t = self.theta if theta is None else theta
        if method == "parameter_shift":
            return self.param_shift.differentiate(self.pqc, t, self.observable)
        return self.adjoint.differentiate(self.pqc, t, self.observable)

    def train_minimize(self, steps: int = 20, lr: float = 0.12) -> Dict[str, object]:
        m = [0.0] * len(self.theta)
        v = [0.0] * len(self.theta)
        losses: List[float] = [self.forward()]
        for s in range(1, steps + 1):
            g = self.gradients()
            for i in range(len(self.theta)):
                m[i] = 0.9 * m[i] + 0.1 * g[i]
                v[i] = 0.999 * v[i] + 0.001 * g[i] * g[i]
                mh = m[i] / (1.0 - 0.9**s)
                vh = v[i] / (1.0 - 0.999**s)
                self.theta[i] -= lr * mh / (math.sqrt(vh) + 1e-8)
            losses.append(self.forward())
        return {"initial": losses[0], "final": losses[-1], "history": losses, "theta": list(self.theta)}

    def to_torch_layer(self):
        """Return a differentiable torch.nn.Module wrapping this PQC when PyTorch is installed."""
        import torch  # type: ignore
        import torch.nn as nn  # type: ignore

        pqc = self.pqc
        obs = self.observable
        diff = self.adjoint

        class _PQCAutogradFn(torch.autograd.Function):
            @staticmethod
            def forward(ctx, theta_tensor):
                ctx.save_for_backward(theta_tensor)
                val = pqc.expectation(theta_tensor.detach().cpu().tolist(), obs)
                return torch.tensor(val, dtype=theta_tensor.dtype, device=theta_tensor.device)

            @staticmethod
            def backward(ctx, grad_output):
                (theta_tensor,) = ctx.saved_tensors
                grads = diff.differentiate(pqc, theta_tensor.detach().cpu().tolist(), obs)
                gt = torch.tensor(grads, dtype=theta_tensor.dtype, device=theta_tensor.device)
                return grad_output * gt

        class _TorchPQCModule(nn.Module):
            def __init__(self, init_theta: Sequence[float]) -> None:
                super().__init__()
                self.theta = nn.Parameter(torch.tensor(list(init_theta), dtype=torch.float64))

            def forward(self, offset: float = 0.0):
                return _PQCAutogradFn.apply(self.theta + offset)

        return _TorchPQCModule(self.theta)


class ControlledPQCLayer:
    """Classical feature encoder feeding conditional control rotations into a PQC readout."""

    def __init__(self, n_qubits: int = 2, n_features: int = 3) -> None:
        self.n_qubits = n_qubits
        self.weights = [0.45 - 0.1 * i for i in range(n_features)]
        self.bias = 0.25

        def _build(c: QuantumCircuit, th: Sequence[float]) -> None:
            for q in range(n_qubits):
                c.h(q)
                c.ry(q, th[0], param_idx=0)
            if n_qubits >= 2:
                c.cnot(0, 1)
                c.rz(1, th[1], param_idx=1)

        self.pqc = ParameterizedCircuit(n_qubits, 2, _build)

    def forward(self, features: Sequence[float]) -> float:
        angle = self.bias + sum(w * f for w, f in zip(self.weights, features))
        return self.pqc.expectation([angle, 0.5 * angle], "Z" + "I" * (self.n_qubits - 1))


class NoisyPQCLayer:
    """Density-matrix PQC layer with configurable depolarizing and amplitude-damping Kraus noise."""

    def __init__(self, pqc: ParameterizedCircuit, noise_p: float = 0.05, gamma_amp: float = 0.02) -> None:
        self.pqc = pqc
        self.noise_p = float(noise_p)
        self.gamma_amp = float(gamma_amp)

    def evaluate(self, theta: Sequence[float], observable: str = "Z") -> Dict[str, float]:
        obs = (
            observable
            if len(observable) == self.pqc.n_qubits
            else observable[0] + "I" * (self.pqc.n_qubits - 1)
        )
        circ = self.pqc.bind(theta)
        ideal = circ.expectation(obs)
        sim = NoisyQuantumSimulator(self.pqc.n_qubits).run_circuit(circ)
        for q in range(self.pqc.n_qubits):
            sim.depolarizing(q, self.noise_p)
            sim.amplitude_damping(q, self.gamma_amp)
        noisy = sim.expectation(obs)
        return {
            "ideal_expectation": ideal,
            "noisy_expectation": noisy,
            "noise_shift": abs(ideal - noisy),
            "trace": sim.trace(),
            "purity": sim.purity(),
        }


class QCNNModel:
    """4-qubit Quantum Convolutional Neural Network (conv + pooling layers) classifying quantum phases."""

    def __init__(self) -> None:
        self.n_qubits = 4

        def _qcnn_builder(c: QuantumCircuit, th: Sequence[float]) -> None:
            # Conv layer 1 on (0,1) and (2,3)
            for pair in ((0, 1), (2, 3)):
                c.ry(pair[0], th[0], param_idx=0)
                c.ry(pair[1], th[1], param_idx=1)
                c.cnot(pair[0], pair[1])
                c.rz(pair[1], th[2], param_idx=2)
            # Pooling 1 -> 0, 3 -> 2
            c.cnot(1, 0)
            c.cnot(3, 2)
            # Conv layer 2 on surviving qubits (0, 2)
            c.ry(0, th[3], param_idx=3)
            c.ry(2, th[4], param_idx=4)
            c.cnot(0, 2)
            c.ry(2, th[5], param_idx=5)

        self.pqc = ParameterizedCircuit(4, 6, _qcnn_builder)
        self.theta = [0.75, -0.45, 0.35, 0.62, -0.38, 0.55]
        self.adjoint = AdjointDifferentiator()

    def _cluster_or_product_state(self, angle: float, is_entangled_phase: bool) -> List[complex]:
        c = QuantumCircuit(4)
        for q in range(4):
            c.ry(q, angle)
        if is_entangled_phase:
            for q in range(4):
                c.h(q)
            for q in range(3):
                c.cz(q, q + 1)
        return c.statevector()

    def predict_score(self, state: Sequence[complex]) -> float:
        return self.pqc.expectation(self.theta, "IIZI", initial_state=state)

    def fit_and_eval(self, steps: int = 18, lr: float = 0.22) -> Dict[str, object]:
        dataset = []
        for idx in range(8):
            ang = 0.15 + 0.12 * idx
            dataset.append((self._cluster_or_product_state(ang, True), 1.0))
            dataset.append((self._cluster_or_product_state(ang, False), -1.0))

        def _acc_loss() -> Tuple[float, float]:
            loss = 0.0
            hits = 0
            for st, label in dataset:
                pred = self.predict_score(st)
                loss += (pred - label) ** 2
                if (pred >= 0.0 and label > 0.0) or (pred < 0.0 and label < 0.0):
                    hits += 1
            return loss / len(dataset), hits / len(dataset)

        init_loss, init_acc = _acc_loss()
        for _ in range(steps):
            grad = [0.0] * len(self.theta)
            for st, label in dataset:
                pred = self.predict_score(st)
                g_pred = self.adjoint.differentiate(self.pqc, self.theta, "IIZI", initial_state=st)
                err = 2.0 * (pred - label) / len(dataset)
                for k in range(len(grad)):
                    grad[k] += err * g_pred[k]
            self.theta = [t - lr * gk for t, gk in zip(self.theta, grad)]
        final_loss, final_acc = _acc_loss()
        return {
            "initial_loss": round(init_loss, 5),
            "final_loss": round(final_loss, 5),
            "initial_accuracy": round(init_acc, 4),
            "final_accuracy": round(final_acc, 4),
            "theta": [round(v, 5) for v in self.theta],
        }


class QAOAMaxCut:
    """4-node ring QAOA MaxCut solver achieving high approximation ratio."""

    def __init__(self, p_layers: int = 2) -> None:
        self.n_qubits = 4
        self.edges = ((0, 1), (1, 2), (2, 3), (3, 0))
        self.p_layers = p_layers
        # Cost H_cut = 0.5 * sum_{(u,v)} (I - Z_u Z_v) -> minimize -<H_cut> = 0.5*sum(ZZ) - 2.0
        self.ham: Dict[str, float] = {
            "ZZII": 0.5,
            "IZZI": 0.5,
            "IIZZ": 0.5,
            "ZIIZ": 0.5,
        }

        def _qaoa_builder(c: QuantumCircuit, th: Sequence[float]) -> None:
            for q in range(4):
                c.h(q)
            for l_idx in range(p_layers):
                gamma = th[2 * l_idx]
                beta = th[2 * l_idx + 1]
                for u, v in self.edges:
                    c.rzz(u, v, gamma, param_idx=2 * l_idx)
                for q in range(4):
                    c.rx(q, 2.0 * beta, param_idx=2 * l_idx + 1)

        self.pqc = ParameterizedCircuit(4, 2 * p_layers, _qaoa_builder)

    def solve(self) -> Dict[str, object]:
        # Coordinate optimization of QAOA (gamma, beta) layers for maximum expected cut
        best_th = [0.6, -0.4] * self.p_layers
        best_zz = self.pqc.expectation(best_th, self.ham)
        for step in (0.3, 0.12, 0.04):
            for idx in range(len(best_th)):
                for sign in (-2, -1, 1, 2):
                    cand = list(best_th)
                    cand[idx] += sign * step
                    val = self.pqc.expectation(cand, self.ham)
                    if val < best_zz:
                        best_zz = val
                        best_th = cand
        expected_cut = 2.0 - best_zz
        optimal_cut = 4.0
        probs = self.pqc.bind(best_th).probabilities()
        p_opt = probs[int("0101", 2)] + probs[int("1010", 2)]
        return {
            "expected_cut": round(expected_cut, 5),
            "optimal_cut": optimal_cut,
            "approx_ratio": round(expected_cut / optimal_cut, 5),
            "optimal_bitstring_prob": round(p_opt, 5),
            "probs": [round(v, 5) for v in probs],
        }
