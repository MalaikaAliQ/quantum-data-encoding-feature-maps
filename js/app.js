/**
 * app.js
 * Interactive controller for all 8 sections of the QNG Quantum x AI Winter School
 * Day 2 Study Guide: Introduction to Quantum Feature Maps & Data Encoding.
 */

import { QuantumEngine } from "./quantum-engine.js";
import {
  drawScalingChart,
  drawBlochSphere,
  drawKernelHeatmap,
  drawFidelityCurve,
  drawCyberBoundary,
  drawQRCChart,
} from "./visualizations.js";

// ============================================================================
// GLOBAL STATE
// ============================================================================
const state = {
  // Section 2: Bottleneck
  bottleneckN: 4,

  // Section 3: Core Encoding Methods
  basisBits: [1, 0, 1, 1],
  ampPixels: [0.85, 0.25, 0.45, 0.95],
  angleFeatures: [0.8, 1.9, 2.7],

  // Section 4: Side-by-Side Comparison Calculator
  compareFeaturesN: 16,

  // Section 5: ZZFeatureMap
  zzX: [1.2, 2.4],
  zzXPrime: [2.8, 1.1],
  zzEntangled: true,
  zzReps: 1,

  // Section 6: Hardware Constraints
  hwQubits: 6,
  hwDepth: 12,
  hwSingleQ: 18,
  hwCNOT: 6,

  // Section 7: Cybersecurity VQC
  cyberFeatures: [2.75, 0.3, 2.65], // [packetSize, flowDuration, portCount] in [0, pi]
  cyberParams: [0.4, -0.6, 0.9, 0.3, -0.4, 0.5],
  cyberDataset: QuantumEngine.getCyberDataset(),
  cyberEpoch: 0,
  cyberTraining: false,

  // Section 8: Quantum Reservoir Computing (QRC)
  qrcSeries: "sine",
  qrcCouplingJ: 1.2,
  qrcFadingGamma: 0.45,
  qrcRidgeLambda: 0.01,
};

// ============================================================================
// UTILITIES
// ============================================================================
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function formatComplex(c) {
  const re = c[0].toFixed(2);
  const im = Math.abs(c[1]).toFixed(2);
  const sign = c[1] >= 0 ? "+" : "-";
  return `${re} ${sign} ${im}i`;
}

// ============================================================================
// SECTION 2: THE INPUT BOTTLENECK (N vs 2^N)
// ============================================================================
function renderBottleneck() {
  const N = state.bottleneckN;
  const amps = Math.pow(2, N);

  document.getElementById("bottleneck-n-val").textContent = N;
  document.getElementById("classical-count").textContent = N;
  document.getElementById("quantum-count").textContent = amps.toLocaleString();
  document.getElementById("compression-ratio").textContent = `${(amps / N).toFixed(1)}×`;

  // Classical register visual
  const classicalGrid = document.getElementById("classical-register-viz");
  classicalGrid.innerHTML = "";
  for (let i = 0; i < N; i++) {
    const cell = document.createElement("div");
    cell.className = "reg-cell classical";
    cell.innerHTML = `<span>b<sub>${i}</sub></span><strong>${i % 2}</strong>`;
    classicalGrid.appendChild(cell);
  }

  // Quantum amplitude space visual (cap rendered cells at 64 for readability)
  const quantumGrid = document.getElementById("quantum-register-viz");
  quantumGrid.innerHTML = "";
  const showCount = Math.min(amps, 64);
  for (let i = 0; i < showCount; i++) {
    const cell = document.createElement("div");
    cell.className = "reg-cell quantum";
    const bin = i.toString(2).padStart(N, "0");
    cell.title = `|${bin}⟩ amplitude α_${i}`;
    cell.textContent = N <= 4 ? `|${bin}⟩` : `α${i}`;
    quantumGrid.appendChild(cell);
  }
  if (amps > 64) {
    const more = document.createElement("div");
    more.className = "reg-cell more";
    more.textContent = `+${(amps - 64).toLocaleString()} more`;
    quantumGrid.appendChild(more);
  }

  const canvas = document.getElementById("scaling-chart");
  drawScalingChart(canvas, N);
}

// ============================================================================
// SECTION 3A: BASIS ENCODING
// ============================================================================
function renderBasisEncoding() {
  const res = QuantumEngine.basisEncode(state.basisBits);

  // Bit toggle buttons
  const bitContainer = document.getElementById("basis-bit-controls");
  bitContainer.innerHTML = "";
  state.basisBits.forEach((bit, idx) => {
    const btn = document.createElement("button");
    btn.className = `bit-toggle ${bit === 1 ? "active" : ""}`;
    btn.innerHTML = `<span class="bit-label">b<sub>${idx + 1}</sub></span><span class="bit-val">${bit}</span>`;
    btn.addEventListener("click", () => {
      state.basisBits[idx] = bit === 1 ? 0 : 1;
      renderBasisEncoding();
    });
    bitContainer.appendChild(btn);
  });

  // Ket readout
  document.getElementById("basis-ket").textContent = `|x⟩ = |${res.bitstring}⟩`;
  document.getElementById("basis-stats").textContent = `${res.qubits} Qubits · Depth ${res.depth} (O(1))`;

  // Dynamic Circuit Diagram
  const circuit = document.getElementById("basis-circuit");
  circuit.innerHTML = state.basisBits
    .map(
      (b, idx) => `
      <div class="circuit-wire">
        <span class="wire-label">q<sub>${idx}</sub> |0⟩</span>
        <div class="wire-line">
          ${b === 1 ? `<span class="gate gate-x" title="Pauli-X flips |0⟩ to |1⟩">X</span>` : `<span class="gate gate-id" title="Identity (stays |0⟩)">I</span>`}
        </div>
        <span class="wire-out">|${b}⟩</span>
      </div>`
    )
    .join("");

  // Statevector probability bars (16 states for 4 qubits)
  const bars = document.getElementById("basis-probs");
  bars.innerHTML = res.probabilities
    .map((p, idx) => {
      const bin = idx.toString(2).padStart(res.qubits, "0");
      const active = p > 0.5;
      return `
        <div class="prob-col ${active ? "highlight" : ""}">
          <div class="prob-track">
            <div class="prob-fill" style="height:${(p * 100).toFixed(1)}%"></div>
          </div>
          <span class="prob-lbl">${bin}</span>
        </div>`;
    })
    .join("");
}

// ============================================================================
// SECTION 3B: AMPLITUDE ENCODING
// ============================================================================
function renderAmplitudeEncoding() {
  const res = QuantumEngine.amplitudeEncode(state.ampPixels);

  // Update pixel preview tiles
  state.ampPixels.forEach((val, idx) => {
    const tile = document.getElementById(`amp-pixel-${idx}`);
    if (tile) {
      const shade = Math.round(val * 255);
      tile.style.background = `rgb(${Math.round(shade * 0.25)}, ${Math.round(shade * 0.85)}, ${shade})`;
      tile.style.color = val > 0.55 ? "#0f172a" : "#e2e8f0";
      tile.querySelector("strong").textContent = val.toFixed(2);
    }
    const valLbl = document.getElementById(`amp-val-${idx}`);
    if (valLbl) valLbl.textContent = val.toFixed(2);
  });

  document.getElementById("amp-norm").textContent = `‖x‖ = ${res.norm.toFixed(3)} → Normalized ‖φ‖ = 1.000`;
  document.getElementById("amp-qubits").textContent = `4 features → ${res.qubits} Qubits (O(log N)) · Est. Depth ~${res.estimatedDepth}`;

  // Amplitudes & Probabilities
  const basisLabels = ["|00⟩", "|01⟩", "|10⟩", "|11⟩"];
  const ampBars = document.getElementById("amp-bars");
  ampBars.innerHTML = res.amplitudes
    .map((a, idx) => {
      const prob = res.probabilities[idx] * 100;
      return `
        <div class="amp-row">
          <span class="mono">${basisLabels[idx]}</span>
          <div class="amp-bar-track">
            <div class="amp-bar-fill" style="width:${prob.toFixed(1)}%"></div>
          </div>
          <span class="mono amp-num">α=${a.toFixed(3)} (${prob.toFixed(1)}%)</span>
        </div>`;
    })
    .join("");
}

// ============================================================================
// SECTION 3C: ANGLE ENCODING
// ============================================================================
function renderAngleEncoding() {
  const res = QuantumEngine.angleEncode(state.angleFeatures);
  const featureNames = ["Sensor x₀", "Sensor x₁", "Sensor x₂"];

  state.angleFeatures.forEach((theta, idx) => {
    const valEl = document.getElementById(`angle-val-${idx}`);
    if (valEl) valEl.textContent = `${theta.toFixed(2)} rad (${Math.round((theta * 180) / Math.PI)}°)`;

    const canvas = document.getElementById(`bloch-${idx}`);
    if (canvas) drawBlochSphere(canvas, theta, `q${idx}`);

    const probEl = document.getElementById(`bloch-prob-${idx}`);
    if (probEl) {
      const b = res.blochCoords[idx];
      probEl.innerHTML = `P(|0⟩)=<strong>${(b.p0 * 100).toFixed(0)}%</strong> · P(|1⟩)=<strong>${(b.p1 * 100).toFixed(0)}%</strong>`;
    }
  });

  // Circuit diagram
  const circuit = document.getElementById("angle-circuit");
  circuit.innerHTML = state.angleFeatures
    .map(
      (theta, idx) => `
      <div class="circuit-wire">
        <span class="wire-label">q<sub>${idx}</sub> |0⟩</span>
        <div class="wire-line">
          <span class="gate gate-ry" title="${featureNames[idx]}">R<sub>y</sub>(${theta.toFixed(2)})</span>
        </div>
        <span class="wire-out">Depth 1</span>
      </div>`
    )
    .join("");
}

// ============================================================================
// SECTION 4: SIDE-BY-SIDE COMPARISON CALCULATOR
// ============================================================================
function renderComparisonCalculator() {
  const N = state.compareFeaturesN;
  document.getElementById("compare-n-display").textContent = N.toLocaleString();

  const basisQ = N;
  const ampQ = Math.max(1, Math.ceil(Math.log2(N)));
  const angleQ = N;

  document.getElementById("cmp-basis-q").textContent = `${basisQ.toLocaleString()} qubits`;
  document.getElementById("cmp-basis-d").textContent = `1 layer (shallow)`;

  document.getElementById("cmp-amp-q").textContent = `${ampQ} qubits`;
  document.getElementById("cmp-amp-d").textContent = `~${(N * 2).toLocaleString()} layers (deep)`;

  document.getElementById("cmp-angle-q").textContent = `${angleQ.toLocaleString()} qubits`;
  document.getElementById("cmp-angle-d").textContent = `1 layer (constant)`;
}

// ============================================================================
// SECTION 5: QUANTUM FEATURE MAPS & 2-QUBIT ZZFeatureMap
// ============================================================================
function renderZZFeatureMap() {
  const [x0, x1] = state.zzX;
  const [xp0, xp1] = state.zzXPrime;

  document.getElementById("zz-x0-val").textContent = x0.toFixed(2);
  document.getElementById("zz-x1-val").textContent = x1.toFixed(2);
  document.getElementById("zz-xp0-val").textContent = xp0.toFixed(2);
  document.getElementById("zz-xp1-val").textContent = xp1.toFixed(2);

  // Run exact 2-qubit simulation
  const simX = QuantumEngine.zzFeatureMap(x0, x1, state.zzEntangled, state.zzReps);
  const kernelVal = QuantumEngine.quantumKernel(state.zzX, state.zzXPrime, state.zzEntangled, state.zzReps);

  // Update kernel readout
  document.getElementById("zz-kernel-score").textContent = kernelVal.toFixed(4);
  document.getElementById("zz-kernel-bar").style.width = `${(kernelVal * 100).toFixed(1)}%`;

  // Update circuit display
  const zzBlock = document.getElementById("zz-entangle-block");
  if (zzBlock) {
    zzBlock.classList.toggle("disabled-block", !state.zzEntangled);
  }
  document.getElementById("zz-gate-x0").textContent = `Rz(${x0.toFixed(1)})`;
  document.getElementById("zz-gate-x1").textContent = `Rz(${x1.toFixed(1)})`;
  document.getElementById("zz-gate-x0x1").textContent = `Rz(${(x0 * x1).toFixed(1)})`;

  // Render complex amplitudes of |phi(x)>
  const labels = ["|00⟩", "|01⟩", "|10⟩", "|11⟩"];
  const ampContainer = document.getElementById("zz-statevector");
  ampContainer.innerHTML = simX.state
    .map((c, idx) => {
      const mag = QuantumEngine.cAbs(c);
      const phaseDeg = Math.round((QuantumEngine.cPhase(c) * 180) / Math.PI);
      return `
        <div class="zz-amp-card">
          <div class="zz-phase-dial" style="--phase:${phaseDeg}deg">
            <div class="dial-needle"></div>
          </div>
          <div class="zz-amp-meta">
            <strong>${labels[idx]}</strong>
            <span class="mono">${formatComplex(c)}</span>
            <span class="muted">P=${(mag * mag * 100).toFixed(1)}% · φ=${phaseDeg}°</span>
          </div>
        </div>`;
    })
    .join("");

  // Draw Kernel Heatmap
  const canvas = document.getElementById("kernel-heatmap");
  drawKernelHeatmap(canvas, state.zzX, state.zzXPrime, state.zzEntangled, state.zzReps);
}

// ============================================================================
// SECTION 6: HARDWARE CONSTRAINTS & RULES OF THUMB
// ============================================================================
function renderHardwareBudget() {
  const cfg = {
    qubits: state.hwQubits,
    depth: state.hwDepth,
    singleQGates: state.hwSingleQ,
    cnotGates: state.hwCNOT,
  };
  const res = QuantumEngine.evaluateHardwareBudget(cfg);

  document.getElementById("hw-qubits-val").textContent = cfg.qubits;
  document.getElementById("hw-depth-val").textContent = cfg.depth;
  document.getElementById("hw-1q-val").textContent = cfg.singleQGates;
  document.getElementById("hw-cnot-val").textContent = cfg.cnotGates;

  const fidPct = (res.totalFidelity * 100).toFixed(1);
  const fidEl = document.getElementById("hw-fidelity-val");
  fidEl.textContent = `${fidPct}%`;
  fidEl.className = `fidelity-big ${res.totalFidelity > 0.65 ? "good" : res.totalFidelity > 0.35 ? "warn" : "bad"}`;

  document.getElementById("hw-ram-val").textContent = `${res.amplitudes.toLocaleString()} amps (${formatBytes(res.bytes)})`;

  // Rule of thumb badges
  const setBadge = (id, ok, passText, failText) => {
    const el = document.getElementById(id);
    el.className = `rule-pill ${ok ? "pass" : "fail"}`;
    el.textContent = ok ? `✓ ${passText}` : `⚠ ${failText}`;
  };

  setBadge("rule-qubits", res.rules.qubitsOk, "≤ 10 Qubits (Fast Local Sim)", "> 10 Qubits (Slow Local Sim)");
  setBadge("rule-depth", res.rules.depthOk, "Depth < 20 (NISQ Safe)", "Depth ≥ 20 (High Decoherence)");
  setBadge("rule-cnot", res.rules.cnotOk, "Low CNOT Count", "High CNOT Error Accumulation");

  const canvas = document.getElementById("fidelity-chart");
  drawFidelityCurve(canvas, cfg);
}

// ============================================================================
// SECTION 7: CYBERSECURITY ANOMALY DETECTION VQC
// ============================================================================
function renderCyberVQC() {
  const [f0, f1, f2] = state.cyberFeatures;
  document.getElementById("cyber-f0-val").textContent = `${Math.round((f0 / Math.PI) * 1500)} B (${f0.toFixed(2)} rad)`;
  document.getElementById("cyber-f1-val").textContent = `${((f1 / Math.PI) * 120).toFixed(1)} s (${f1.toFixed(2)} rad)`;
  document.getElementById("cyber-f2-val").textContent = `${Math.round((f2 / Math.PI) * 64)} ports (${f2.toFixed(2)} rad)`;

  // Update VQC circuit labels
  document.getElementById("vqc-enc-0").textContent = `Ry(${f0.toFixed(2)})`;
  document.getElementById("vqc-enc-1").textContent = `Ry(${f1.toFixed(2)})`;
  document.getElementById("vqc-enc-2").textContent = `Ry(${f2.toFixed(2)})`;

  const out = QuantumEngine.runCyberVQC(state.cyberFeatures, state.cyberParams);
  const metrics = QuantumEngine.computeCyberLoss(state.cyberParams, state.cyberDataset);

  // Verdict badge
  const verdict = document.getElementById("cyber-verdict");
  verdict.textContent = out.prediction === "MALICIOUS" ? "🚨 MALICIOUS ANOMALY" : "🛡️ BENIGN TRAFFIC";
  verdict.className = `verdict-badge ${out.prediction === "MALICIOUS" ? "malicious" : "benign"}`;

  document.getElementById("cyber-prob").textContent = `${(out.anomalyProb * 100).toFixed(1)}%`;
  document.getElementById("cyber-expz").textContent = out.expZ0.toFixed(3);
  document.getElementById("cyber-meter-fill").style.width = `${(out.anomalyProb * 100).toFixed(1)}%`;

  document.getElementById("cyber-epoch").textContent = state.cyberEpoch;
  document.getElementById("cyber-loss").textContent = metrics.loss.toFixed(4);
  document.getElementById("cyber-acc").textContent = `${(metrics.accuracy * 100).toFixed(0)}%`;

  const canvas = document.getElementById("cyber-boundary");
  drawCyberBoundary(canvas, state.cyberParams, state.cyberFeatures, state.cyberDataset);
}

async function runCyberTraining() {
  if (state.cyberTraining) return;
  state.cyberTraining = true;
  const btn = document.getElementById("btn-train-vqc");
  btn.disabled = true;
  btn.textContent = "Training VQC (Parameter-Shift)...";

  const totalSteps = 28;
  for (let s = 0; s < totalSteps; s++) {
    const res = QuantumEngine.trainCyberStep(state.cyberParams, state.cyberDataset, 0.75);
    state.cyberParams = res.params;
    state.cyberEpoch += 1;
    renderCyberVQC();
    await new Promise((r) => setTimeout(r, 45));
  }

  state.cyberTraining = false;
  btn.disabled = false;
  btn.textContent = "Train VQC (+28 Epochs)";
}

// ============================================================================
// SECTION 8: QUANTUM RESERVOIR COMPUTING (QRC)
// ============================================================================
function renderQRC() {
  document.getElementById("qrc-j-val").textContent = state.qrcCouplingJ.toFixed(2);
  document.getElementById("qrc-gamma-val").textContent = state.qrcFadingGamma.toFixed(2);
  document.getElementById("qrc-lambda-val").textContent = state.qrcRidgeLambda.toFixed(3);

  const res = QuantumEngine.runQuantumReservoir({
    seriesKind: state.qrcSeries,
    couplingJ: state.qrcCouplingJ,
    fadingGamma: state.qrcFadingGamma,
    ridgeLambda: state.qrcRidgeLambda,
  });

  const r2El = document.getElementById("qrc-r2-val");
  r2El.textContent = res.testR2.toFixed(2);
  r2El.className = `fidelity-big ${res.testR2 >= 0.75 ? "good" : res.testR2 >= 0.4 ? "warn" : "bad"}`;

  document.getElementById("qrc-mse-val").textContent = `${res.trainMSE.toFixed(4)} / ${res.testMSE.toFixed(4)}`;

  const canvas = document.getElementById("qrc-chart");
  if (canvas) drawQRCChart(canvas, res);
}

// ============================================================================
// SECTION 9: STUDENT NOTES (localStorage + Markdown Export)
// ============================================================================
function initNotesAndQA() {
  // Accordion toggles
  document.querySelectorAll(".qa-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".qa-card");
      card.classList.toggle("open");
      btn.textContent = card.classList.contains("open") ? "Hide Explanation" : "Reveal Explanation";
    });
  });

  // Persistent Student Notes
  const notesEl = document.getElementById("student-notes");
  const saved = localStorage.getItem("qng_day2_student_notes");
  if (saved) notesEl.value = saved;

  notesEl.addEventListener("input", () => {
    localStorage.setItem("qng_day2_student_notes", notesEl.value);
  });

  document.getElementById("btn-export-notes").addEventListener("click", () => {
    const content = `# QNG Quantum × AI Winter School — Day 2 Notes\n\n${notesEl.value || "(No notes written yet)"}\n`;
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "qng-day2-quantum-encoding-notes.md";
    a.click();
    URL.revokeObjectURL(url);
  });
}

// ============================================================================
// INIT & EVENT BINDINGS
// ============================================================================
function renderAll() {
  renderBottleneck();
  renderBasisEncoding();
  renderAmplitudeEncoding();
  renderAngleEncoding();
  renderComparisonCalculator();
  renderZZFeatureMap();
  renderHardwareBudget();
  renderCyberVQC();
  renderQRC();
}

function init() {
  // Theme Toggle
  const themeBtn = document.getElementById("theme-toggle");
  const savedTheme = localStorage.getItem("qng_theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  themeBtn.textContent = savedTheme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";

  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("qng_theme", next);
    themeBtn.textContent = next === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
    renderAll();
  });

  // Section 2 slider
  document.getElementById("bottleneck-n").addEventListener("input", (e) => {
    state.bottleneckN = parseInt(e.target.value, 10);
    renderBottleneck();
  });

  // Section 3B Amplitude sliders
  for (let i = 0; i < 4; i++) {
    document.getElementById(`amp-slider-${i}`).addEventListener("input", (e) => {
      state.ampPixels[i] = parseFloat(e.target.value);
      renderAmplitudeEncoding();
    });
  }

  // Section 3C Angle sliders
  for (let i = 0; i < 3; i++) {
    document.getElementById(`angle-slider-${i}`).addEventListener("input", (e) => {
      state.angleFeatures[i] = parseFloat(e.target.value);
      renderAngleEncoding();
    });
  }

  // Section 4 Comparison presets
  document.querySelectorAll(".cmp-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cmp-preset").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.compareFeaturesN = parseInt(btn.dataset.n, 10);
      renderComparisonCalculator();
    });
  });

  // Section 5 ZZFeatureMap controls
  document.getElementById("zz-x0").addEventListener("input", (e) => {
    state.zzX[0] = parseFloat(e.target.value);
    renderZZFeatureMap();
  });
  document.getElementById("zz-x1").addEventListener("input", (e) => {
    state.zzX[1] = parseFloat(e.target.value);
    renderZZFeatureMap();
  });
  document.getElementById("zz-xp0").addEventListener("input", (e) => {
    state.zzXPrime[0] = parseFloat(e.target.value);
    renderZZFeatureMap();
  });
  document.getElementById("zz-xp1").addEventListener("input", (e) => {
    state.zzXPrime[1] = parseFloat(e.target.value);
    renderZZFeatureMap();
  });
  document.getElementById("zz-entangle-toggle").addEventListener("change", (e) => {
    state.zzEntangled = e.target.checked;
    renderZZFeatureMap();
  });
  document.getElementById("zz-reps").addEventListener("change", (e) => {
    state.zzReps = parseInt(e.target.value, 10);
    renderZZFeatureMap();
  });

  // Section 6 Hardware sliders
  document.getElementById("hw-qubits").addEventListener("input", (e) => {
    state.hwQubits = parseInt(e.target.value, 10);
    renderHardwareBudget();
  });
  document.getElementById("hw-depth").addEventListener("input", (e) => {
    state.hwDepth = parseInt(e.target.value, 10);
    renderHardwareBudget();
  });
  document.getElementById("hw-1q").addEventListener("input", (e) => {
    state.hwSingleQ = parseInt(e.target.value, 10);
    renderHardwareBudget();
  });
  document.getElementById("hw-cnot").addEventListener("input", (e) => {
    state.hwCNOT = parseInt(e.target.value, 10);
    renderHardwareBudget();
  });

  // Section 7 Cybersecurity VQC controls
  for (let i = 0; i < 3; i++) {
    document.getElementById(`cyber-f${i}`).addEventListener("input", (e) => {
      state.cyberFeatures[i] = parseFloat(e.target.value);
      renderCyberVQC();
    });
  }

  // Presets for Cybersecurity Traffic
  const cyberPresets = {
    https: [0.65, 1.35, 0.25],
    dns: [0.35, 0.75, 0.2],
    ddos: [2.85, 0.25, 2.75],
    portscan: [0.3, 0.2, 2.95],
    exfil: [2.95, 2.8, 2.25],
  };
  document.querySelectorAll(".cyber-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      const vals = cyberPresets[btn.dataset.preset];
      if (!vals) return;
      state.cyberFeatures = [...vals];
      vals.forEach((v, i) => {
        document.getElementById(`cyber-f${i}`).value = v;
      });
      renderCyberVQC();
    });
  });

  document.getElementById("btn-train-vqc").addEventListener("click", runCyberTraining);
  document.getElementById("btn-reset-vqc").addEventListener("click", () => {
    state.cyberParams = [0.4, -0.6, 0.9, 0.3, -0.4, 0.5];
    state.cyberEpoch = 0;
    renderCyberVQC();
  });

  // Section 8 QRC controls
  document.querySelectorAll(".qrc-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".qrc-preset").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.qrcSeries = btn.dataset.series;
      renderQRC();
    });
  });
  document.getElementById("qrc-j").addEventListener("input", (e) => {
    state.qrcCouplingJ = parseFloat(e.target.value);
    renderQRC();
  });
  document.getElementById("qrc-gamma").addEventListener("input", (e) => {
    state.qrcFadingGamma = parseFloat(e.target.value);
    renderQRC();
  });
  document.getElementById("qrc-lambda").addEventListener("input", (e) => {
    state.qrcRidgeLambda = parseFloat(e.target.value);
    renderQRC();
  });

  initNotesAndQA();
  renderAll();

  // Re-render canvases on resize
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderAll, 120);
  });
}

document.addEventListener("DOMContentLoaded", init);
