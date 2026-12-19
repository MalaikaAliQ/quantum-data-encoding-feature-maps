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

  /**
   * 7. QUANTUM RESERVOIR COMPUTING (QRC) — 3-Qubit Temporal Feature Map
   * Pipeline:
   *  1. Input Encoding: Classical stream x_t via Ry(x_t * pi)
   *  2. Quantum Reservoir: Fixed entangling unitary U_res(J) + open-system fading (gamma)
   *  3. Classical Readout: Closed-form Ridge Regression on <Z_i> and <Z_i Z_j>
   */
  function generateQRCSeries(kind = "sine", length = 42) {
    const series = [];
    for (let t = 0; t < length; t++) {
      let val = 0.5;
      if (kind === "sine") {
        val = 0.5 + 0.34 * Math.sin(0.45 * t) + 0.14 * Math.cos(0.95 * t);
      } else if (kind === "chirp") {
        val = 0.5 + 0.28 * Math.sin(0.55 * t) + 0.16 * Math.sin(1.1 * t + 0.6) - 0.08 * Math.cos(1.65 * t);
      } else if (kind === "burst") {
        const phase = t % 12;
        val = 0.18 + 0.68 * Math.exp(-Math.pow(phase - 5, 2) / 3.8) + 0.08 * Math.sin(0.7 * t);
      }
      series.push(Math.max(0.02, Math.min(0.98, val)));
    }
    return series;
  }

  function solveLinearSystem(A, b) {
    const n = A.length;
    const M = A.map((row, i) => [...row, b[i]]);

    for (let col = 0; col < n; col++) {
      // Partial pivoting
      let pivot = col;
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
      }
      if (Math.abs(M[pivot][col]) < 1e-12) continue;
      [M[col], M[pivot]] = [M[pivot], M[col]];

      const div = M[col][col];
      for (let j = col; j <= n; j++) M[col][j] /= div;

      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const factor = M[r][col];
        for (let j = col; j <= n; j++) {
          M[r][j] -= factor * M[col][j];
        }
      }
    }
    return M.map((row) => row[n]);
  }

  function measure3QubitExpectations(state) {
    const probs = state.map(cAbs2);
    // Bit 2 = q0 (MSB, mask 4), Bit 1 = q1 (mask 2), Bit 0 = q2 (LSB, mask 1)
    let z0 = 0, z1 = 0, z2 = 0, z01 = 0, z12 = 0, z02 = 0;
    for (let i = 0; i < 8; i++) {
      const p = probs[i];
      const s0 = (i & 4) === 0 ? 1 : -1;
      const s1 = (i & 2) === 0 ? 1 : -1;
      const s2 = (i & 1) === 0 ? 1 : -1;
      z0 += p * s0;
      z1 += p * s1;
      z2 += p * s2;
      z01 += p * s0 * s1;
      z12 += p * s1 * s2;
      z02 += p * s0 * s2;
    }
    return [z0, z1, z2, z01, z12, z02];
  }

  function runQuantumReservoir({ seriesKind = "sine", couplingJ = 1.2, fadingGamma = 0.45, ridgeLambda = 0.01 }) {
    const series = generateQRCSeries(seriesKind, 42);
    const totalSteps = series.length - 1; // predict x_{t+1} from x_t
    const washout = 4;
    const splitIdx = 26;

    let state = createZeroState(3);
    let prevObs = [0, 0, 0, 0, 0, 0];

    const features = [];
    const targets = [];
    const zTraces = [[], [], []];

    for (let t = 0; t < totalSteps; t++) {
      const xt = series[t];

      // Open-system fading: partially reset / damp reservoir amplitudes toward |000>
      const keep = Math.sqrt(Math.max(0.05, 1 - fadingGamma));
      const reset = Math.sqrt(Math.min(0.95, fadingGamma));
      state = state.map((c, idx) => {
        if (idx === 0) return [c[0] * keep + reset, c[1] * keep];
        return [c[0] * keep, c[1] * keep];
      });
      const norm = Math.sqrt(state.reduce((acc, c) => acc + cAbs2(c), 0)) || 1;
      state = state.map((c) => [c[0] / norm, c[1] / norm]);

      // Step 1: Input Encoding via Angle Encoding Ry(x_t * pi)
      state = applySingleQubitGate(state, 3, 0, GateRy(xt * Math.PI));
      state = applySingleQubitGate(state, 3, 1, GateRy(xt * Math.PI * 0.5));

      // Step 2: Fixed Entangling Reservoir Unitary U_res(J)
      state = applyCNOT(state, 3, 0, 1);
      state = applySingleQubitGate(state, 3, 1, GateRz(couplingJ));
      state = applyCNOT(state, 3, 0, 1);

      state = applyCNOT(state, 3, 1, 2);
      state = applySingleQubitGate(state, 3, 2, GateRz(couplingJ * 1.35));
      state = applyCNOT(state, 3, 1, 2);

      state = applyCNOT(state, 3, 2, 0);
      state = applySingleQubitGate(state, 3, 0, GateRz(couplingJ * 0.85));
      state = applyCNOT(state, 3, 2, 0);

      // Fixed local reservoir rotations (untrained)
      state = applySingleQubitGate(state, 3, 0, GateRy(0.65));
      state = applySingleQubitGate(state, 3, 1, GateRz(1.15));
      state = applySingleQubitGate(state, 3, 2, GateRy(1.25));

      // Measure <Z_i> and pair correlations with open-system fading memory trace
      const rawObs = measure3QubitExpectations(state);
      const obs = rawObs.map((v, k) => (1 - fadingGamma) * prevObs[k] + fadingGamma * v);
      prevObs = obs;

      zTraces[0].push(obs[0]);
      zTraces[1].push(obs[1]);
      zTraces[2].push(obs[2]);

      features.push([1, ...rawObs, ...obs]);
      targets.push(series[t + 1]);
    }

    // Step 3: Classical Ridge Regression on training window [washout .. splitIdx)
    const dim = features[0].length;
    const XtX = Array.from({ length: dim }, () => new Array(dim).fill(0));
    const Xty = new Array(dim).fill(0);

    for (let t = washout; t < splitIdx; t++) {
      const phi = features[t];
      const y = targets[t];
      for (let i = 0; i < dim; i++) {
        Xty[i] += phi[i] * y;
        for (let j = 0; j < dim; j++) {
          XtX[i][j] += phi[i] * phi[j];
        }
      }
    }
    for (let i = 1; i < dim; i++) {
      XtX[i][i] += ridgeLambda;
    }

    const weights = solveLinearSystem(XtX, Xty);

    const predictions = features.map((phi) => {
      let pred = 0;
      for (let i = 0; i < dim; i++) pred += phi[i] * weights[i];
      return Math.max(0, Math.min(1, pred));
    });

    let trainErr = 0, trainCount = 0;
    let testErr = 0, testCount = 0;
    let testMean = 0;
    for (let t = splitIdx; t < totalSteps; t++) testMean += targets[t];
    testMean /= Math.max(1, totalSteps - splitIdx);

    let testVar = 0;
    for (let t = washout; t < totalSteps; t++) {
      const diff = predictions[t] - targets[t];
      if (t < splitIdx) {
        trainErr += diff * diff;
        trainCount++;
      } else {
        testErr += diff * diff;
        testVar += (targets[t] - testMean) ** 2;
        testCount++;
      }
    }

    const trainMSE = trainErr / Math.max(1, trainCount);
    const testMSE = testErr / Math.max(1, testCount);
    const testR2 = testVar > 1e-9 ? Math.max(-1, 1 - testErr / testVar) : 0;

    return {
      targets,
      predictions,
      zTraces,
      washout,
      splitIdx,
      trainMSE,
      testMSE,
      testR2,
      weights,
    };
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
    runQuantumReservoir,
  };
})();
