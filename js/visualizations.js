/**
 * visualizations.js
 * High-DPI HTML5 Canvas & SVG visualizations for all QML Data Encoding
 * and Quantum Feature Map simulations.
 */

import { QuantumEngine } from "./quantum-engine.js";

function setupHiDPI(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(100, Math.round(rect.width || canvas.width));
  const h = Math.max(100, Math.round(rect.height || canvas.height));
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function getThemeColors() {
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  return {
    isLight,
    bg: isLight ? "#f8fafc" : "#0b1120",
    cardBg: isLight ? "#ffffff" : "#111827",
    grid: isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(148, 163, 184, 0.12)",
    axis: isLight ? "rgba(15, 23, 42, 0.35)" : "rgba(148, 163, 184, 0.4)",
    text: isLight ? "#0f172a" : "#e2e8f0",
    muted: isLight ? "#64748b" : "#94a3b8",
    cyan: isLight ? "#0284c7" : "#22d3ee",
    violet: isLight ? "#7c3aed" : "#a78bfa",
    emerald: isLight ? "#059669" : "#34d399",
    amber: isLight ? "#d97706" : "#fbbf24",
    rose: isLight ? "#e11d48" : "#fb7185",
  };
}

/**
 * 1. Exponential Scaling Chart: Classical (N) vs Quantum (2^N)
 */
export function drawScalingChart(canvas, currentN) {
  const { ctx, w, h } = setupHiDPI(canvas);
  const c = getThemeColors();
  ctx.clearRect(0, 0, w, h);

  const pad = { top: 26, right: 24, bottom: 38, left: 54 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const maxN = 10;
  const maxY = Math.pow(2, maxN); // 1024

  // Gridlines
  ctx.strokeStyle = c.grid;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (plotH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();

    const val = Math.round(maxY * (1 - i / 4));
    ctx.fillStyle = c.muted;
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.textAlign = "right";
    ctx.fillText(val.toString(), pad.left - 8, y + 4);
  }

  // X ticks
  for (let n = 1; n <= maxN; n++) {
    const x = pad.left + ((n - 1) / (maxN - 1)) * plotW;
    ctx.fillStyle = n === currentN ? c.cyan : c.muted;
    ctx.font = n === currentN ? "bold 11px 'JetBrains Mono', monospace" : "11px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`N=${n}`, x, h - 14);
  }

  // Area under 2^N curve
  const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
  grad.addColorStop(0, c.isLight ? "rgba(124, 58, 237, 0.25)" : "rgba(167, 139, 250, 0.30)");
  grad.addColorStop(1, "rgba(167, 139, 250, 0.0)");

  ctx.beginPath();
  for (let n = 1; n <= maxN; n++) {
    const x = pad.left + ((n - 1) / (maxN - 1)) * plotW;
    const y = pad.top + plotH * (1 - Math.pow(2, n) / maxY);
    if (n === 1) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Quantum 2^N curve
  ctx.beginPath();
  ctx.strokeStyle = c.violet;
  ctx.lineWidth = 2.5;
  for (let n = 1; n <= maxN; n++) {
    const x = pad.left + ((n - 1) / (maxN - 1)) * plotW;
    const y = pad.top + plotH * (1 - Math.pow(2, n) / maxY);
    if (n === 1) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Classical N line
  ctx.beginPath();
  ctx.strokeStyle = c.cyan;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  for (let n = 1; n <= maxN; n++) {
    const x = pad.left + ((n - 1) / (maxN - 1)) * plotW;
    const y = pad.top + plotH * (1 - n / maxY);
    if (n === 1) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Highlight current N marker
  const clampedN = Math.min(currentN, maxN);
  const cx = pad.left + ((clampedN - 1) / (maxN - 1)) * plotW;
  const cyQ = pad.top + plotH * (1 - Math.pow(2, clampedN) / maxY);
  const cyC = pad.top + plotH * (1 - clampedN / maxY);

  // Vertical guide line
  ctx.strokeStyle = c.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, pad.top);
  ctx.lineTo(cx, pad.top + plotH);
  ctx.stroke();

  // Quantum dot
  ctx.beginPath();
  ctx.arc(cx, cyQ, 6, 0, Math.PI * 2);
  ctx.fillStyle = c.violet;
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Classical dot
  ctx.beginPath();
  ctx.arc(cx, cyC, 5, 0, Math.PI * 2);
  ctx.fillStyle = c.cyan;
  ctx.fill();

  // Legend
  ctx.font = "600 11px 'Inter', sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = c.violet;
  ctx.fillText("● Quantum Amplitudes (2ⁿ)", pad.left + 8, pad.top + 12);
  ctx.fillStyle = c.cyan;
  ctx.fillText("--- Classical Values (N)", pad.left + 178, pad.top + 12);
}

/**
 * 2. Interactive 3D Bloch Sphere Renderer (for Angle Encoding Ry(theta)|0>)
 */
export function drawBlochSphere(canvas, theta, label = "q₀") {
  const { ctx, w, h } = setupHiDPI(canvas);
  const c = getThemeColors();
  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2 + 4;
  const R = Math.min(w, h) * 0.36;

  // Helper to project 3D (x, y, z) to 2D isometric view
  const proj = (x, y, z) => {
    const px = cx + R * (y * 0.92 - x * 0.36);
    const py = cy - R * (z * 0.95 - x * 0.22);
    return [px, py];
  };

  // Outer sphere glow
  const sphereGrad = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.1, cx, cy, R);
  sphereGrad.addColorStop(0, c.isLight ? "rgba(2, 132, 199, 0.08)" : "rgba(34, 211, 238, 0.12)");
  sphereGrad.addColorStop(1, c.isLight ? "rgba(124, 58, 237, 0.03)" : "rgba(167, 139, 250, 0.03)");
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = sphereGrad;
  ctx.fill();
  ctx.strokeStyle = c.axis;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Equator ellipse (z = 0)
  ctx.beginPath();
  ctx.strokeStyle = c.grid;
  ctx.lineWidth = 1;
  for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.1) {
    const [px, py] = proj(Math.cos(a), Math.sin(a), 0);
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // X-Z meridian (where Ry rotates!)
  ctx.beginPath();
  ctx.strokeStyle = c.isLight ? "rgba(2, 132, 199, 0.28)" : "rgba(34, 211, 238, 0.32)";
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 3]);
  for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.1) {
    const [px, py] = proj(Math.sin(a), 0, Math.cos(a));
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Axes: Z (|0> to |1>), X (|+> to |->), Y
  const axes = [
    { from: [0, 0, -1], to: [0, 0, 1], top: "|0⟩", bot: "|1⟩" },
    { from: [-1, 0, 0], to: [1, 0, 0], top: "|+⟩", bot: "" },
    { from: [0, -1, 0], to: [0, 1, 0], top: "|i⟩", bot: "" },
  ];
  ctx.strokeStyle = c.axis;
  ctx.lineWidth = 1;
  for (const ax of axes) {
    const [x1, y1] = proj(...ax.from);
    const [x2, y2] = proj(...ax.to);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Axis labels
  ctx.font = "600 11px 'JetBrains Mono', monospace";
  ctx.fillStyle = c.muted;
  ctx.textAlign = "center";
  const [zTopX, zTopY] = proj(0, 0, 1.18);
  const [zBotX, zBotY] = proj(0, 0, -1.2);
  const [xTopX, xTopY] = proj(1.22, 0, 0);
  ctx.fillText("|0⟩", zTopX, zTopY + 3);
  ctx.fillText("|1⟩", zBotX, zBotY + 3);
  ctx.fillText("X", xTopX, xTopY + 3);

  // Arc showing rotation angle theta from |0> along X-Z plane
  if (theta > 0.05) {
    ctx.beginPath();
    ctx.strokeStyle = c.amber;
    ctx.lineWidth = 2;
    const steps = 20;
    for (let s = 0; s <= steps; s++) {
      const a = (theta * s) / steps;
      const [px, py] = proj(Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // State vector arrow: (sin(theta), 0, cos(theta))
  const [vx, vy] = proj(Math.sin(theta), 0, Math.cos(theta));
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(vx, vy);
  ctx.strokeStyle = c.cyan;
  ctx.lineWidth = 3;
  ctx.stroke();

  // State tip dot
  ctx.beginPath();
  ctx.arc(vx, vy, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = c.cyan;
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Corner label
  ctx.fillStyle = c.text;
  ctx.font = "bold 12px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";
  ctx.fillText(label, 10, 18);
  ctx.fillStyle = c.amber;
  ctx.textAlign = "right";
  ctx.fillText(`θ=${theta.toFixed(2)} rad`, w - 10, 18);
}

/**
 * 3. ZZFeatureMap 2D Quantum Kernel Heatmap: K(x, x') = |<phi(x) | phi(x')>|^2
 */
export function drawKernelHeatmap(canvas, refPoint, targetPoint, entangled, reps) {
  const { ctx, w, h } = setupHiDPI(canvas);
  const c = getThemeColors();
  ctx.clearRect(0, 0, w, h);

  const pad = { top: 14, right: 14, bottom: 32, left: 36 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const gridN = 36;
  const cellW = plotW / gridN;
  const cellH = plotH / gridN;
  const maxVal = Math.PI * 2;

  for (let iy = 0; iy < gridN; iy++) {
    const x1 = ((gridN - 1 - iy) / (gridN - 1)) * maxVal;
    for (let ix = 0; ix < gridN; ix++) {
      const x0 = (ix / (gridN - 1)) * maxVal;
      const kVal = QuantumEngine.quantumKernel(refPoint, [x0, x1], entangled, reps);

      // Smooth scientific plasma/teal-violet colormap
      const r = Math.round(15 + kVal * 155);
      const g = Math.round(23 + Math.pow(kVal, 1.3) * 195);
      const b = Math.round(60 + Math.pow(kVal, 0.7) * 195);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(pad.left + ix * cellW, pad.top + iy * cellH, cellW + 0.6, cellH + 0.6);
    }
  }

  // Border
  ctx.strokeStyle = c.axis;
  ctx.lineWidth = 1;
  ctx.strokeRect(pad.left, pad.top, plotW, plotH);

  // Plot reference point x (star/ring)
  const rx = pad.left + (refPoint[0] / maxVal) * plotW;
  const ry = pad.top + (1 - refPoint[1] / maxVal) * plotH;
  ctx.beginPath();
  ctx.arc(rx, ry, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#fbbf24";
  ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Plot comparison point x'
  const tx = pad.left + (targetPoint[0] / maxVal) * plotW;
  const ty = pad.top + (1 - targetPoint[1] / maxVal) * plotH;
  ctx.beginPath();
  ctx.arc(tx, ty, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#fb7185";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Labels on points
  ctx.font = "bold 11px 'JetBrains Mono', monospace";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText("x", rx + 10, ry + 4);
  ctx.fillText("x'", tx + 10, ty + 4);

  // Axis labels
  ctx.fillStyle = c.muted;
  ctx.font = "11px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText("Feature x₀ (0 → 2π)", pad.left + plotW / 2, h - 8);
  ctx.save();
  ctx.translate(13, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Feature x₁ (0 → 2π)", 0, 0);
  ctx.restore();
}

/**
 * 4. NISQ Fidelity vs Circuit Depth Decay Curve
 */
export function drawFidelityCurve(canvas, config) {
  const { ctx, w, h } = setupHiDPI(canvas);
  const c = getThemeColors();
  ctx.clearRect(0, 0, w, h);

  const pad = { top: 24, right: 20, bottom: 36, left: 46 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;
  const maxDepth = 45;

  // Safe NISQ zone (< 20 depth) highlight
  const safeX = pad.left + (20 / maxDepth) * plotW;
  ctx.fillStyle = c.isLight ? "rgba(5, 150, 105, 0.08)" : "rgba(52, 211, 153, 0.08)";
  ctx.fillRect(pad.left, pad.top, safeX - pad.left, plotH);

  // Danger zone (>= 20 depth)
  ctx.fillStyle = c.isLight ? "rgba(225, 29, 72, 0.05)" : "rgba(251, 113, 133, 0.05)";
  ctx.fillRect(safeX, pad.top, pad.left + plotW - safeX, plotH);

  // Depth = 20 threshold line
  ctx.strokeStyle = c.amber;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(safeX, pad.top);
  ctx.lineTo(safeX, pad.top + plotH);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = c.amber;
  ctx.font = "600 10px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";
  ctx.fillText("NISQ Limit (Depth < 20)", safeX + 6, pad.top + 14);

  // Horizontal grid
  ctx.strokeStyle = c.grid;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (plotH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();

    ctx.fillStyle = c.muted;
    ctx.font = "10px 'JetBrains Mono', monospace";
    ctx.textAlign = "right";
    ctx.fillText(`${100 - i * 25}%`, pad.left - 6, y + 3);
  }

  // Curve: Fidelity as function of depth (holding current qubit/CNOT density)
  ctx.beginPath();
  ctx.strokeStyle = c.cyan;
  ctx.lineWidth = 2.5;
  for (let d = 1; d <= maxDepth; d++) {
    const scaledCNOT = Math.round((config.cnotGates / Math.max(1, config.depth)) * d);
    const scaled1Q = Math.round((config.singleQGates / Math.max(1, config.depth)) * d);
    const res = QuantumEngine.evaluateHardwareBudget({
      qubits: config.qubits,
      depth: d,
      singleQGates: scaled1Q,
      cnotGates: scaledCNOT,
    });
    const x = pad.left + (d / maxDepth) * plotW;
    const y = pad.top + plotH * (1 - res.totalFidelity);
    if (d === 1) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Current operating point
  const currRes = QuantumEngine.evaluateHardwareBudget(config);
  const cx = pad.left + (Math.min(config.depth, maxDepth) / maxDepth) * plotW;
  const cy = pad.top + plotH * (1 - currRes.totalFidelity);
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = currRes.totalFidelity > 0.65 ? c.emerald : currRes.totalFidelity > 0.35 ? c.amber : c.rose;
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();

  // X-axis label
  ctx.fillStyle = c.muted;
  ctx.font = "11px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText("Circuit Depth (Layers)", pad.left + plotW / 2, h - 8);
}

/**
 * 5. Cybersecurity VQC Decision Boundary Canvas (Packet Size vs Port Count, holding Flow Duration)
 */
export function drawCyberBoundary(canvas, params, currentFeatures, dataset) {
  const { ctx, w, h } = setupHiDPI(canvas);
  const c = getThemeColors();
  ctx.clearRect(0, 0, w, h);

  const pad = { top: 14, right: 14, bottom: 32, left: 40 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const gridN = 28;
  const cellW = plotW / gridN;
  const cellH = plotH / gridN;

  // Render decision landscape (x0 = Packet Size, x2 = Port Count, x1 = current Flow Duration)
  for (let iy = 0; iy < gridN; iy++) {
    const portNorm = ((gridN - 1 - iy) / (gridN - 1)) * Math.PI;
    for (let ix = 0; ix < gridN; ix++) {
      const pktNorm = (ix / (gridN - 1)) * Math.PI;
      const out = QuantumEngine.runCyberVQC([pktNorm, currentFeatures[1], portNorm], params);
      const p = out.anomalyProb; // 0 = benign (emerald), 1 = malicious (rose)
      if (p < 0.5) {
        const alpha = 0.12 + (0.5 - p) * 0.55;
        ctx.fillStyle = `rgba(16, 185, 129, ${alpha.toFixed(2)})`;
      } else {
        const alpha = 0.12 + (p - 0.5) * 0.55;
        ctx.fillStyle = `rgba(244, 63, 94, ${alpha.toFixed(2)})`;
      }
      ctx.fillRect(pad.left + ix * cellW, pad.top + iy * cellH, cellW + 0.6, cellH + 0.6);
    }
  }

  ctx.strokeStyle = c.axis;
  ctx.lineWidth = 1;
  ctx.strokeRect(pad.left, pad.top, plotW, plotH);

  // Plot dataset samples
  for (const s of dataset) {
    const sx = pad.left + (s.x[0] / Math.PI) * plotW;
    const sy = pad.top + (1 - s.x[2] / Math.PI) * plotH;
    ctx.beginPath();
    ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = s.y === 1 ? "#f43f5e" : "#10b981";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Plot live inspected traffic packet
  const lx = pad.left + (currentFeatures[0] / Math.PI) * plotW;
  const ly = pad.top + (1 - currentFeatures[2] / Math.PI) * plotH;
  ctx.beginPath();
  ctx.arc(lx, ly, 8, 0, Math.PI * 2);
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = "#fbbf24";
  ctx.fill();

  // Axes
  ctx.fillStyle = c.muted;
  ctx.font = "11px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText("Packet Size (0 → π)", pad.left + plotW / 2, h - 8);
  ctx.save();
  ctx.translate(13, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Port Count (0 → π)", 0, 0);
  ctx.restore();
}

/**
 * 6. Quantum Reservoir Computing (QRC) Time-Series Prediction & <Z_i> Trace Chart
 */
export function drawQRCChart(canvas, qrcResult) {
  const { ctx, w, h } = setupHiDPI(canvas);
  const c = getThemeColors();
  ctx.clearRect(0, 0, w, h);

  const { targets, predictions, zTraces, washout, splitIdx } = qrcResult;
  const total = targets.length;

  const pad = { top: 26, right: 18, bottom: 34, left: 44 };
  const plotW = w - pad.left - pad.right;
  const topH = Math.round((h - pad.top - pad.bottom) * 0.62);
  const gap = 22;
  const botTop = pad.top + topH + gap;
  const botH = Math.max(40, h - botTop - pad.bottom);

  const xOf = (t) => pad.left + (t / Math.max(1, total - 1)) * plotW;
  const yTopOf = (v) => pad.top + topH * (1 - v);
  const yBotOf = (z) => botTop + botH * (1 - (z + 1) / 2);

  // Train vs Test region shading in top panel
  const splitX = xOf(splitIdx);
  ctx.fillStyle = c.isLight ? "rgba(2, 132, 199, 0.06)" : "rgba(34, 211, 238, 0.06)";
  ctx.fillRect(xOf(washout), pad.top, splitX - xOf(washout), topH);
  ctx.fillStyle = c.isLight ? "rgba(124, 58, 237, 0.07)" : "rgba(167, 139, 250, 0.08)";
  ctx.fillRect(splitX, pad.top, pad.left + plotW - splitX, topH);

  // Split line
  ctx.strokeStyle = c.amber;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(splitX, pad.top);
  ctx.lineTo(splitX, pad.top + topH);
  ctx.stroke();
  ctx.setLineDash([]);

  // Gridlines for top panel
  ctx.strokeStyle = c.grid;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 2; i++) {
    const y = pad.top + (topH * i) / 2;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();
    ctx.fillStyle = c.muted;
    ctx.font = "10px 'JetBrains Mono', monospace";
    ctx.textAlign = "right";
    ctx.fillText((1 - i * 0.5).toFixed(1), pad.left - 6, y + 3);
  }

  // Target series line
  ctx.beginPath();
  ctx.strokeStyle = c.cyan;
  ctx.lineWidth = 2.2;
  for (let t = washout; t < total; t++) {
    const x = xOf(t);
    const y = yTopOf(targets[t]);
    if (t === washout) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // QRC predicted line
  ctx.beginPath();
  ctx.strokeStyle = c.emerald;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([5, 3]);
  for (let t = washout; t < total; t++) {
    const x = xOf(t);
    const y = yTopOf(predictions[t]);
    if (t === washout) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Legend top
  ctx.font = "600 10.5px 'Inter', sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = c.cyan;
  ctx.fillText("— Target x(t+1)", pad.left + 4, pad.top - 9);
  ctx.fillStyle = c.emerald;
  ctx.fillText("--- QRC Readout", pad.left + 104, pad.top - 9);
  ctx.fillStyle = c.amber;
  ctx.textAlign = "right";
  ctx.fillText("Train | Test Split", pad.left + plotW, pad.top - 9);

  // Bottom panel: Reservoir qubit expectations <Z_0>, <Z_1>, <Z_2>
  ctx.strokeStyle = c.grid;
  ctx.lineWidth = 1;
  ctx.strokeRect(pad.left, botTop, plotW, botH);

  // Zero line for <Z>
  const zeroY = yBotOf(0);
  ctx.beginPath();
  ctx.moveTo(pad.left, zeroY);
  ctx.lineTo(pad.left + plotW, zeroY);
  ctx.stroke();

  const zColors = [c.cyan, c.violet, c.emerald];
  zTraces.forEach((trace, qIdx) => {
    ctx.beginPath();
    ctx.strokeStyle = zColors[qIdx];
    ctx.lineWidth = 1.6;
    for (let t = washout; t < total; t++) {
      const x = xOf(t);
      const y = yBotOf(trace[t]);
      if (t === washout) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });

  ctx.fillStyle = c.muted;
  ctx.font = "10px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";
  ctx.fillText("Reservoir ⟨Z₀⟩ ⟨Z₁⟩ ⟨Z₂⟩ Temporal States", pad.left + 4, botTop - 6);
  ctx.textAlign = "right";
  ctx.fillText("+1", pad.left - 6, botTop + 8);
  ctx.fillText("-1", pad.left - 6, botTop + botH);

  ctx.textAlign = "center";
  ctx.fillText("Time Step (t)", pad.left + plotW / 2, h - 8);
}
