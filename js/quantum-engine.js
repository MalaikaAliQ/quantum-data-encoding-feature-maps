/**
 * quantum-engine.js
 * Exact Complex-Number Statevector Quantum Simulator for QML Data Encoding,
 * Quantum Feature Maps (ZZFeatureMap), NISQ Noise Modeling, and VQC Classification.
 */

export const QuantumEngine = (() => {
  // Complex number helpers: [re, im]
  const cAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const cMul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cConj = (a) => [a[0], -a[1]];
  const cAbs2 = (a) => a[0] * a[0] + a[1] * a[1];
  const cAbs = (a) => Math.sqrt(cAbs2(a));
  const cPhase = (a) => Math.atan2(a[1], a[0]);

  /**
   * Create |0...0> statevector for n qubits (length 2^n)
   */
  function createZeroState(nQubits) {
    const dim = 1 << nQubits;
    const state = new Array(dim);
    for (let i = 0; i < dim; i++) {
      state[i] = [i === 0 ? 1 : 0, 0];
    }
    return state;
  }

  /**
   * Apply a 2x2 unitary gate to targetQubit (0 = MSB / top wire)
   */
  function applySingleQubitGate(state, nQubits, targetQubit, U) {
    const dim = state.length;
    const bit = 1 << (nQubits - 1 - targetQubit);
    const next = state.map((c) => [c[0], c[1]]);

    for (let i = 0; i < dim; i++) {
      if ((i & bit) === 0) {
        const j = i | bit;
        const a0 = state[i];
        const a1 = state[j];
        next[i] = cAdd(cMul(U[0][0], a0), cMul(U[0][1], a1));
        next[j] = cAdd(cMul(U[1][0], a0), cMul(U[1][1], a1));
      }
    }
    return next;
  }

  /**
   * Apply CNOT(control, target) where qubit 0 is MSB
   */
  function applyCNOT(state, nQubits, control, target) {
    const dim = state.length;
    const cBit = 1 << (nQubits - 1 - control);
    const tBit = 1 << (nQubits - 1 - target);
    const next = state.map((c) => [c[0], c[1]]);

    for (let i = 0; i < dim; i++) {
      if ((i & cBit) !== 0 && (i & tBit) === 0) {
        const j = i | tBit;
        next[i] = state[j];
        next[j] = state[i];
      }
    }
    return next;
  }

  // Standard Gates
  const INV_SQRT2 = 1 / Math.SQRT2;
  const GateH = [
    [[INV_SQRT2, 0], [INV_SQRT2, 0]],
    [[INV_SQRT2, 0], [-INV_SQRT2, 0]],
  ];

  const GateX = [
    [[0, 0], [1, 0]],
    [[1, 0], [0, 0]],
  ];

  function GateRy(theta) {
    const c = Math.cos(theta / 2);
    const s = Math.sin(theta / 2);
    return [
      [[c, 0], [-s, 0]],
      [[s, 0], [c, 0]],
    ];
  }

  function GateRz(theta) {
    const c = Math.cos(theta / 2);
    const s = Math.sin(theta / 2);
    return [
      [[c, -s], [0, 0]],
      [[0, 0], [c, s]],
    ];
  }

  /**
   * Inner product <psi | phi> and fidelity |<psi | phi>|^2
   */
  function innerProduct(psi, phi) {
    let sum = [0, 0];
    for (let i = 0; i < psi.length; i++) {
      sum = cAdd(sum, cMul(cConj(psi[i]), phi[i]));
    }
    return sum;
  }

  function stateFidelity(psi, phi) {
    return cAbs2(innerProduct(psi, phi));
  }

  /**
   * 1. BASIS ENCODING: |x> = |b1 b2 ... bn>
   */
  function basisEncode(bits) {
    const n = bits.length;
    let state = createZeroState(n);
    for (let q = 0; q < n; q++) {
      if (bits[q] === 1) {
        state = applySingleQubitGate(state, n, q, GateX);
      }
    }
    return {
      state,
      probabilities: state.map(cAbs2),
      bitstring: bits.join(""),
      qubits: n,
      depth: bits.some((b) => b === 1) ? 1 : 0,
    };
  }

  /**
   * 2. AMPLITUDE ENCODING: |phi(x)> = sum_i (x_i / ||x||) |i>
   */
  function amplitudeEncode(values) {
    const nQubits = Math.max(1, Math.ceil(Math.log2(values.length)));
    const dim = 1 << nQubits;
    const padded = new Array(dim).fill(0);
    for (let i = 0; i < values.length; i++) padded[i] = values[i];

    const norm = Math.sqrt(padded.reduce((acc, v) => acc + v * v, 0));
    const state = padded.map((v, idx) => {
      if (norm < 1e-9) return [idx === 0 ? 1 : 0, 0];
      return [v / norm, 0];
    });

    return {
      state,
      norm,
      amplitudes: state.map((c) => c[0]),
      probabilities: state.map(cAbs2),
      qubits: nQubits,
      estimatedDepth: Math.max(2, dim * 2 - 2),
    };
  }

  /**
   * 3. ANGLE ENCODING: Ry(x_i)|0> per qubit
   */
  function angleEncode(angles) {
    const n = angles.length;
    let state = createZeroState(n);
    const blochCoords = [];

    for (let q = 0; q < n; q++) {
      const theta = angles[q];
      state = applySingleQubitGate(state, n, q, GateRy(theta));
      // Ry(theta)|0> = cos(theta/2)|0> + sin(theta/2)|1>
      // Bloch vector: (sin(theta), 0, cos(theta))
      blochCoords.push({
        x: Math.sin(theta),
        y: 0,
        z: Math.cos(theta),
        p0: Math.cos(theta / 2) ** 2,
        p1: Math.sin(theta / 2) ** 2,
      });
    }

    return {
      state,
      probabilities: state.map(cAbs2),
      blochCoords,
      qubits: n,
      depth: 1,
    };
  }

  /**
   * 4. 2-QUBIT ZZFeatureMap
   * H on q0, q1 -> Rz(x0), Rz(x1) -> [if entangled: CNOT(0,1) -> Rz(x0*x1) -> CNOT(0,1)]
   * Optionally supports reps (repetitions) to illustrate depth vs expressivity.
   */
  function zzFeatureMap(x0, x1, entangled = true, reps = 1) {
    let state = createZeroState(2);
    const stages = [{ label: "Init |00⟩", state: state.map((c) => [...c]) }];

    for (let r = 0; r < reps; r++) {
      // Hadamard layer
      state = applySingleQubitGate(state, 2, 0, GateH);
      state = applySingleQubitGate(state, 2, 1, GateH);
      if (r === 0) stages.push({ label: "After H⊗H", state: state.map((c) => [...c]) });

      // Single-qubit phase rotations Rz(x0), Rz(x1)
      state = applySingleQubitGate(state, 2, 0, GateRz(x0));
      state = applySingleQubitGate(state, 2, 1, GateRz(x1));
      if (r === 0) stages.push({ label: "After Rz(x₀), Rz(x₁)", state: state.map((c) => [...c]) });

      // Entangling ZZ interaction: CNOT - Rz(x0*x1) - CNOT
      if (entangled) {
        state = applyCNOT(state, 2, 0, 1);
        state = applySingleQubitGate(state, 2, 1, GateRz(x0 * x1));
        state = applyCNOT(state, 2, 0, 1);
        if (r === 0) stages.push({ label: "After CNOT-Rz(x₀x₁)-CNOT", state: state.map((c) => [...c]) });
      }
    }

    return {
      state,
      stages,
      probabilities: state.map(cAbs2),
      phases: state.map(cPhase),
      magnitudes: state.map(cAbs),
    };
  }

  /**
   * Quantum Kernel K(x, x') = |<phi(x) | phi(x')>|^2
   */
  function quantumKernel(x, xPrime, entangled = true, reps = 1) {
    const phiX = zzFeatureMap(x[0], x[1], entangled, reps).state;
    const phiXp = zzFeatureMap(xPrime[0], xPrime[1], entangled, reps).state;
    return stateFidelity(phiX, phiXp);
  }

  /**
   * 5. NISQ HARDWARE FIDELITY MODEL
   * Models realistic gate errors (1Q ~ 0.1%, CNOT ~ 1.5%) and decoherence with depth.
   */
  function evaluateHardwareBudget({ qubits, depth, singleQGates, cnotGates }) {
    const err1Q = 0.001; // 0.1% single-qubit gate error
    const errCNOT = 0.015; // 1.5% two-qubit CNOT error
    const decoherenceRate = 0.012; // per-layer T1/T2 decay factor

    const f1Q = Math.pow(1 - err1Q, singleQGates);
    const fCNOT = Math.pow(1 - errCNOT, cnotGates);
    const fDepth = Math.exp(-decoherenceRate * depth * (1 + qubits * 0.03));
    const totalFidelity = Math.max(0, Math.min(1, f1Q * fCNOT * fDepth));

    // Memory for complex128 statevector (16 bytes per amplitude)
    const amplitudes = Math.pow(2, qubits);
    const bytes = amplitudes * 16;

    return {
      totalFidelity,
      f1Q,
      fCNOT,
      fDepth,
      amplitudes,
      bytes,
      rules: {
        qubitsOk: qubits <= 10,
        depthOk: depth < 20,
        cnotOk: cnotGates <= 12,
      },
    };
  }

  /**
   * 6. APPLIED SPOTLIGHT: 3-QUBIT VQC FOR CYBERSECURITY ANOMALY DETECTION
   * Pipeline:
   *  1. Features (packetSize, flowDuration, portCount) normalized to [0, pi]
   *  2. Angle Encoding: Ry(x0) on q0, Ry(x1) on q1, Ry(x2) on q2
   *  3. Variational Layer: Ry(theta0..2) -> CNOT(0,1) -> CNOT(1,2) -> Ry(theta3..5)
   *  4. Measurement: <Z_0> expectation value -> Anomaly score in [0, 1]
   */
  function runCyberVQC(features, params) {
    // features: [x0, x1, x2] in [0, pi]
    // params: 6 variational angles [t0..t5]
    let state = createZeroState(3);

    // Step 2: Angle Encoding
    state = applySingleQubitGate(state, 3, 0, GateRy(features[0]));
    state = applySingleQubitGate(state, 3, 1, GateRy(features[1]));
    state = applySingleQubitGate(state, 3, 2, GateRy(features[2]));

    // Step 3: Variational Ansatz
    state = applySingleQubitGate(state, 3, 0, GateRy(params[0]));
    state = applySingleQubitGate(state, 3, 1, GateRy(params[1]));
    state = applySingleQubitGate(state, 3, 2, GateRy(params[2]));

    state = applyCNOT(state, 3, 0, 1);
    state = applyCNOT(state, 3, 1, 2);

    state = applySingleQubitGate(state, 3, 0, GateRy(params[3]));
    state = applySingleQubitGate(state, 3, 1, GateRy(params[4]));
    state = applySingleQubitGate(state, 3, 2, GateRy(params[5]));

    // Step 4: Expectation value <Z_2> = P(q2=0) - P(q2=1)
    // Measuring q2 (target of CNOT 0->1->2 chain) integrates all 3 features with only 2 CNOTs
    let p0 = 0;
    let p1 = 0;
    for (let i = 0; i < 8; i++) {
      const prob = cAbs2(state[i]);
      if ((i & 1) === 0) p0 += prob;
      else p1 += prob;
    }
    const expZ = p0 - p1; // in [-1, 1]
    // Map <Z_2> to anomaly probability: closer to -1 => Malicious (1), closer to +1 => Benign (0)
    const anomalyProb = (1 - expZ) / 2;

    return {
      state,
      probabilities: state.map(cAbs2),
      expZ0: expZ,
      anomalyProb,
      prediction: anomalyProb >= 0.5 ? "MALICIOUS" : "BENIGN",
    };
  }

  /**
   * Generate a synthetic cybersecurity dataset (benign vs malicious traffic)
   * Features: [packetSizeNorm, flowDurationNorm, portCountNorm] in [0, pi]
   */
  function getCyberDataset() {
    return [
      // Benign flows (label = 0)
      { x: [0.65, 1.35, 0.25], y: 0, tag: "HTTPS Web" },
      { x: [0.40, 0.80, 0.20], y: 0, tag: "DNS Query" },
      { x: [0.90, 1.60, 0.35], y: 0, tag: "API Call" },
      { x: [0.55, 1.15, 0.30], y: 0, tag: "SSH Session" },
      { x: [1.10, 1.85, 0.45], y: 0, tag: "Video Stream" },
      { x: [0.75, 1.05, 0.40], y: 0, tag: "Email Sync" },
      { x: [0.50, 1.45, 0.28], y: 0, tag: "Cloud Backup" },
      { x: [0.85, 1.25, 0.32], y: 0, tag: "Auth Token" },
      // Malicious flows (label = 1)
      { x: [2.85, 0.25, 2.75], y: 1, tag: "DDoS Flood" },
      { x: [0.30, 0.20, 2.95], y: 1, tag: "Port Scan" },
      { x: [2.95, 2.80, 2.20], y: 1, tag: "Exfiltration" },
      { x: [2.60, 0.35, 2.50], y: 1, tag: "SYN Flood" },
      { x: [2.40, 2.65, 1.95], y: 1, tag: "C2 Beacon" },
      { x: [0.45, 0.30, 2.80], y: 1, tag: "Brute Force" },
      { x: [2.75, 2.40, 2.60], y: 1, tag: "Ransomware" },
      { x: [2.30, 0.40, 2.40], y: 1, tag: "UDP Amp" },
    ];
  }

  /**
   * Compute MSE loss for VQC on the cybersecurity dataset
   */
  function computeCyberLoss(params, dataset) {
    let loss = 0;
    let correct = 0;
    for (const sample of dataset) {
      const res = runCyberVQC(sample.x, params);
      const diff = res.anomalyProb - sample.y;
      loss += diff * diff;
      if ((res.anomalyProb >= 0.5 ? 1 : 0) === sample.y) correct++;
    }
    return {
      loss: loss / dataset.length,
      accuracy: correct / dataset.length,
    };
  }

  /**
   * One step of parameter-shift gradient descent for the 3-qubit VQC
   */
  function trainCyberStep(params, dataset, lr = 0.65) {
    const shift = Math.PI / 2;
    const nextParams = [...params];
    const grads = new Array(params.length).fill(0);

    for (let k = 0; k < params.length; k++) {
      const pPlus = [...params];
      const pMinus = [...params];
      pPlus[k] += shift;
      pMinus[k] -= shift;

      let gradK = 0;
      for (const sample of dataset) {
        const base = runCyberVQC(sample.x, params).anomalyProb;
        const plus = runCyberVQC(sample.x, pPlus).anomalyProb;
        const minus = runCyberVQC(sample.x, pMinus).anomalyProb;
        const dProb = 0.5 * (plus - minus);
        gradK += 2 * (base - sample.y) * dProb;
      }
      grads[k] = gradK / dataset.length;
      nextParams[k] = params[k] - lr * grads[k];
    }

    const metrics = computeCyberLoss(nextParams, dataset);
    return { params: nextParams, ...metrics };
  }

  return {
    cAbs,
    cAbs2,
    cPhase,
    basisEncode,
    amplitudeEncode,
    angleEncode,
    zzFeatureMap,
    quantumKernel,
    evaluateHardwareBudget,
    runCyberVQC,
    getCyberDataset,
    computeCyberLoss,
    trainCyberStep,
  };
})();
