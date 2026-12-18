# Introduction to Quantum Feature Maps & Data Encoding — Interactive Simulator

An interactive web-based quantum computing simulator built for **QNG Quantum × AI Winter School (Day 2)** — *Speaker & Co-Mentor: Malaika Qitluq*.

Every concept from the Day 2 study guide is implemented with a real complex-number statevector quantum simulator in vanilla ES-Module JavaScript and rendered visually with HTML5 Canvas and live circuit diagrams.

---

## Interactive Modules Covered

1. **Session Roadmap** — Interactive agenda linking directly to each visual simulation.
2. **The Input Bottleneck (Classical $N$ vs. Quantum $2^N$)** — Live register expansion visualizer and exponential scaling chart demonstrating why state preparation sets the ceiling on QML accuracy and runtime.
3. **Three Core Encoding Methods**:
   - **Basis Encoding** (`|x⟩ = |b₁b₂…bₙ⟩`): Toggleable 4-bit binary mask, dynamic Pauli-`X` circuit diagram, and 16-state probability histogram.
   - **Amplitude Encoding** (`|φ(x)⟩ = ∑ xᵢ|i⟩`, `‖x‖ = 1`): Interactive 2×2 pixel patch with live L2 normalization compressing 4 features into 2 qubits.
   - **Angle Encoding** (`Ry(xᵢ)|0⟩`): Continuous sensor sliders driving three live 3D Bloch spheres and a constant-depth `O(1)` circuit.
4. **Side-by-Side Comparison & Scaling Calculator** — Interactive comparison table for `N = 4, 16, 64, 1024` features across qubit count, circuit depth, NISQ readiness, and use cases.
5. **Quantum Feature Maps & the 2-Qubit `ZZFeatureMap`** — Exact 2-qubit complex statevector simulation (`H → Rz(xᵢ) → CNOT–Rz(x₀x₁)–CNOT`), phase-dial amplitudes, entanglement ON/OFF toggle, and a live 2D **Quantum Kernel Heatmap** `K(x, x′) = |⟨φ(x)|φ(x′)⟩|²`.
6. **Hardware Constraints & NISQ Rules of Thumb** — Interactive fidelity simulator evaluating the study guide's three rules (`≤ 10` qubits, depth `< 20`, minimal CNOTs) with a live decoherence decay curve and statevector RAM calculator.
7. **Applied Spotlight: Cybersecurity Anomaly Detection (VQC)** — Live 3-qubit Variational Quantum Circuit classifying network traffic (`Packet Size`, `Flow Duration`, `Port Count`) with preset attacks (DDoS, Port Scan, Data Exfiltration) and in-browser **parameter-shift gradient descent training** that updates the 2D decision boundary in real time.
8. **Post-Session Review, Q&A Prompts & Study Notes** — Expandable answers to all three review prompts plus a persistent student scratchpad with `.md` export.

---

## Project Structure

```text
├── index.html            # Main web application (all 8 interactive sections)
├── css/
│   └── styles.css        # Responsive dark/light theme & circuit styling
├── js/
│   ├── quantum-engine.js # Complex-number statevector simulator, ZZFeatureMap & VQC trainer
│   ├── visualizations.js # HiDPI Canvas renderers (Bloch spheres, heatmaps, charts)
│   └── app.js            # UI state management, controls, presets & Markdown notes export
├── package.json          # Local dev script
├── vercel.json           # Zero-config static deployment config for Vercel
└── README.md             # Project documentation
```

---

## Run Locally

Because this site uses ES modules (`<script type="module">`), serve it over HTTP rather than opening via `file://`:

```bash
npm run dev
# or
npx serve .
```

Then open `http://localhost:3000` in your browser.

---

## Push to GitHub & Deploy on Vercel

1. **Initialize Git & Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Add interactive Quantum Data Encoding & Feature Maps simulator"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```

2. **Deploy on Vercel**:
   - Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
   - Framework Preset: **Other** (static HTML/CSS/JS — no build command needed).
   - Click **Deploy** — your live interactive quantum simulator will be online in seconds.
