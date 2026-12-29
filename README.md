# NodeSim — Free Online SPICE Circuit Simulator & Multisim Alternative

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Live](https://img.shields.io/badge/Launch-nodesimapp.com%2Fsimulator-16a34a)](https://www.nodesimapp.com/simulator)
[![Tests](https://github.com/SiD4422/multisimLive/actions/workflows/test.yml/badge.svg)](https://github.com/SiD4422/multisimLive/actions)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=SiD4422_multisimLive&metric=alert_status)](https://sonarcloud.io/summary/overall?id=SiD4422_multisimLive)
[![GitHub stars](https://img.shields.io/github/stars/SiD4422/multisimLive?style=social)](https://github.com/SiD4422/multisimLive/stargazers)

**NodeSim** runs real **`ngspice` WebAssembly** SPICE circuit simulation directly inside Chrome, Firefox, Edge, and Safari — built as an MIT-licensed, zero-install successor to retired NI Multisim Live for students, hobbyists, and engineers on Windows, macOS, Linux, and Chromebooks.

**[Open Live Simulator (Zero Signup)](https://www.nodesimapp.com/simulator)** · **[Verified SPICE Benchmarks](https://www.nodesimapp.com/benchmarks)** · **[Compare vs Multisim](https://www.nodesimapp.com/compare/multisim)** · **[Compare vs LTspice](https://www.nodesimapp.com/compare/ltspice)** · **[Compare vs Falstad](https://www.nodesimapp.com/compare/falstad)** · **[For Educators](https://www.nodesimapp.com/educators)** · **[277+ Simulated Models](https://www.nodesimapp.com/components)** · **[Ready Circuits](https://www.nodesimapp.com/circuits)** · **[21 Tutorials](https://www.nodesimapp.com/tutorials)** · **[Free Calculators](https://www.nodesimapp.com/tools)**

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://www.nodesimapp.com/simulator">
        <img src="frontend/public/docs/step2_canvas.png" alt="NodeSim Schematic Capture Canvas" width="100%" />
      </a>
      <sub><b>Interactive Schematic Canvas &amp; 277+ Verified SPICE Models</b></sub>
    </td>
    <td align="center" width="50%">
      <a href="https://www.nodesimapp.com/simulator">
        <img src="frontend/public/docs/step5_grapher.png" alt="NodeSim Oscilloscope Waveform Grapher" width="100%" />
      </a>
      <sub><b>Canvas uPlot Waveform Viewer, Bode Plots, FFT &amp; Cursors</b></sub>
    </td>
  </tr>
</table>

---

## Why NodeSim vs. Alternatives

| Capability | NodeSim (Web) | NI Multisim Live | LTspice (Desktop) | Falstad |
|---|---|---|---|---|
| **Availability** | Any modern browser | Retired / desktop paid | Windows / macOS install | Any modern browser |
| **Account Required** | **None** | Yes | None | None |
| **Solver Engine** | **Real `ngspice` (WASM)** | NI SPICE | Proprietary SPICE | Simplified solver |
| **Analyses** | `.tran`, `.ac`, `.dc`, `.op`, `.noise`, `.step`, `.step temp` | Limited on legacy web | Full SPICE | Transient / basic AC |
| **File Interop** | **LTspice `.asc`**, `.cir`/`.lib`, **KiCad `.net`**, CSV, **IEEE PDF** | Proprietary `.ms14` | `.asc` / `.cir` | Text export |
| **Visual Intuition** | **60 FPS current flow + click-to-edit sliders + ghost traces** | Static | Static traces | Animated dots |
| **License** | **MIT Open Source** | Commercial | Freeware (Closed) | GPL-2.0 |

---

## Features

- **Real SPICE engine (ngspice WASM)** — Transient analysis, AC frequency sweeps (Bode plots), DC sweeps, DC operating points, `.step` parametric sweeps, `.noise` spectral noise, and `.step temp` thermal sweeps executed locally in your browser with zero server queues
- **277+ verified SPICE & behavioral models** — Analog, power/PLLs (`LM2575`, `TPS61023`, `CD4046`, `LM567`), waveform generators (`ICL8038`, `XR2206`, `NE566`, `CD4047`), logic gates, flip-flops/counters, thyristors (`SCR`, `TRIAC`), PWM controllers (`SG3525`, `UC3842`), and precision references (with **67 non-SPICE MCU/display/RF/I2C/SPI peripherals** clearly quarantined as pinout-only schematic stubs)
- **Interactive Canvas waveform grapher & live mode** — Lightweight Canvas-based `uPlot` waveforms with cursors, FFT spectrum view, 1-click inline component value popovers & sliders with ghost-trace overlays, 60 FPS animated current-flow visualization, and PNG/CSV export
- **LTspice `.asc`, raw `.cir` & custom `.lib` import** — Open LTspice `.asc` schematics, import SPICE `.cir`/`.sp`/`.net` netlists, paste vendor `.subckt` models, or export to KiCad `.net`
- **Cloud saves & zero-login URL sharing** — Compressed `#circuit=` URL links that open immediately without an account, 8-character `/c/<id>` short links, 54+ SPICE-verified starter templates, and optional Firebase Auth cloud sync
- **AI circuit debugger & academic exports** — Gemini-powered netlist diagnosis (`AiExplainerPanel`) and IEEE-style A4 PDF lab reports (`LabReportModal`), alongside printable ECE worksheets and electronics calculators
- **100% Free & Open Source** — Forever free under MIT with zero paywalls, zero signup gates, and verified in CI by **497 automated tests across 38 suites** (`ngspice-wasm` real solver checks)

---

## Verified SPICE Benchmarks (`ngspice` WASM vs Closed-Form Theory)

Executed directly in CI ([`benchmarks.test.ts`](frontend/src/utils/__tests__/benchmarks.test.ts)):

| Circuit | Analysis | Closed-Form / Reference SPICE | Measured NodeSim (`ngspice` WASM) |
|---|---|---|---|
| RC Low-Pass (`1 kΩ`, `0.1 µF`) | `.ac` | `fc = 1591.55 Hz`, `-3.01 dB`, `-45.00°` | `-45.000°` (`-0.7854 rad`) at `1591.55 Hz` |
| RC Step Response (`5 V`, `τ = 100 µs`) | `.tran` | `Vc(τ) = 3.1606 V`, `Vc(5τ) = 4.9663 V` | `3.1625 V` @ `100.1 µs`; `4.9663 V` @ `500 µs` |
| Inverting Op-Amp (`Rf/Rin = 10`) | `.tran` | `Av = -10.000 V/V` | `Av = -9.9999 V/V` (`0.001%` error) |
| Series RLC (`10 mH`, `1 µF`, `100 Ω`) | `.ac` | `f0 = 1591.55 Hz`, `\|Vout\| = 1.0000` | Peak `0.99998 V/V` near `1597 Hz` |
| 2N3904 Common-Emitter Bias (`12 V`) | `.dc / .op` | Active forward mode (`VBE ≈ 0.7 V`) | `VB = 2.051 V`, `VE = 1.359 V`, `VC = 5.652 V` |
| 1N4007 Bridge Rectifier (`470 µF`) | `.tran` | `Vdc ≈ 15.8 V`, `ΔVpp ≈ 0.30 V` | `Vavg = 15.776 V`, `ΔVpp = 0.291 V` |
| 50 kHz Buck Converter (`24 V -> D=0.5`) | `.tran` | Ideal `12.0 V` (`~11.4–11.7 V` w/ loss) | `Vavg = 11.445 V`, `ΔVpp = 0.609 V` |

See interactive `.cir` decks and live circuits at **[nodesimapp.com/benchmarks](https://www.nodesimapp.com/benchmarks)**.

---

## Documentation, Simulators & Learning Resources

| Resource Area | Direct Links |
|---|---|
| **Quick Start & Tools** | [How to Use NodeSim](https://www.nodesimapp.com/procedure) · [Free Engineering Calculators](https://www.nodesimapp.com/tools) ([Ohm's Law](https://www.nodesimapp.com/tools/ohms-law), [Voltage Divider](https://www.nodesimapp.com/tools/voltage-divider), [RC Filter](https://www.nodesimapp.com/tools/rc-calculator), [555 Timer](https://www.nodesimapp.com/tools/555-timer)) · [Circuit Components Catalog](https://www.nodesimapp.com/components) |
| **Simulator Comparisons** | [Overview](https://www.nodesimapp.com/compare) · [vs NI Multisim Live](https://www.nodesimapp.com/compare/multisim) · [vs LTspice](https://www.nodesimapp.com/compare/ltspice) · [vs Falstad CircuitJS](https://www.nodesimapp.com/compare/falstad) · [vs CircuitLab](https://www.nodesimapp.com/compare/circuitlab) · [vs EasyEDA](https://www.nodesimapp.com/compare/easyeda) · [vs Tinkercad](https://www.nodesimapp.com/compare/tinkercad) · [vs Wokwi](https://www.nodesimapp.com/compare/wokwi) |
| **Interactive Circuit Labs** | [RC Low-Pass Filter](https://www.nodesimapp.com/circuits/rc-low-pass-filter) · [Inverting Op-Amp](https://www.nodesimapp.com/circuits/inverting-op-amp) · [Half-Wave Rectifier](https://www.nodesimapp.com/circuits/half-wave-rectifier) · [Full-Wave Bridge Rectifier](https://www.nodesimapp.com/circuits/full-wave-rectifier) · [555 Timer Astable](https://www.nodesimapp.com/circuits/555-timer-astable) · [50 kHz Buck Converter](https://www.nodesimapp.com/circuits/buck-converter) · [All Templates](https://www.nodesimapp.com/circuits) |
| **ECE / EEE Tutorials** | [All 21 SPICE Guides](https://www.nodesimapp.com/tutorials) · [Op-Amp Basics](https://www.nodesimapp.com/tutorials/op-amp) · [Diode Rectifier](https://www.nodesimapp.com/tutorials/diode-rectifier) · [RC Circuit](https://www.nodesimapp.com/tutorials/rc-circuit) · [Schmitt Trigger](https://www.nodesimapp.com/tutorials/schmitt-trigger) · [Colpitts Oscillator](https://www.nodesimapp.com/tutorials/colpitts-oscillator) |
| **Faculty & AI / LLM Index** | [Educators Hub & Lab Worksheets](https://www.nodesimapp.com/educators) · [`llms.txt`](https://www.nodesimapp.com/llms.txt) · [`llms-full.txt`](https://www.nodesimapp.com/llms-full.txt) · [`sitemap.xml`](https://www.nodesimapp.com/sitemap.xml) |

---

## Architecture

```
Browser
│
├── React 19 + Konva (Canvas)
│     ├── SchematicEditor.tsx      — drag-and-drop canvas, wire routing & InlineQuickEditor
│     ├── symbols/                 — modular symbol renderers + lazy extendedIcSymbols.ts
│     └── grapher/ + uPlot         — Canvas waveform viewer, cursors, FFT, CSV export
│
├── Zustand Store (useSchematicStore.ts)
│     ├── Components, wires, probes state
│     ├── runSimulation() — orchestrates the SPICE pipeline
│     └── Auto-saved to localStorage via Zustand persist
│
├── SPICE Pipeline & Importers
│     ├── netlister/               — getComponentNetlist.ts, subcktDefinitions.ts, generateNetlist.ts
│     ├── ltspiceAscImporter.ts    — LTspice .asc schematic → NodeSim converter
│     ├── spiceImporter.ts         — raw SPICE .cir/.sp/.net schematic builder
│     ├── spiceEngine.ts           — spawns ngspice-WASM Web Worker
│     └── spiceWorker.ts           — mounts VFS /spinit + executes ngspice WASM
│
└── AI Debugger & Exports
      ├── aiContext.ts             — extracts circuit topology + simulation stats
      ├── geminiClient.ts          — calls Gemini API (direct BYOK or hosted proxy)
      ├── AiExplainerPanel.tsx     — 3-mode UI: Diagnose / Chat / Explain
      ├── LabReportModal.tsx       — IEEE-style PDF lab report export
      └── exportKiCad.ts           — KiCad netlist export
```

---

## Companion Digital Logic Tool

Need gate-level digital design, 2–5 variable Karnaugh Maps, Custom IC subcircuits, 40 logic challenges, or automatic Verilog/SystemVerilog/VHDL testbenches? Explore Nodexi's companion offline PWA **[GateMeld (gatemeld.com)](https://gatemeld.com/)** ([Repository](https://github.com/SiD4422/gatemeld)).

## Local Development

### Prerequisites
- Node.js 20+
- npm 9+

### Setup

```bash
git clone https://github.com/SiD4422/multisimLive.git
cd multisimLive/frontend

npm install --legacy-peer-deps
npm run dev
```

The app runs at `http://localhost:5173`.

### Environment Variables (optional — for AI features)

Copy `.env.example` to `.env.local` and fill in your Gemini API key:

```bash
cp .env.example .env.local
```

Without this, the AI features will call the hosted proxy at `nodesimapp.com/api/gemini`.

### Running Tests

```bash
npm test           # run once
npm run test:watch # watch mode
```

### Build

```bash
npm run build      # production build to dist/
npm run build:seo  # full build + 90-route React SSR static prerendering
npm run preview    # preview the production build
```

---

## How to Add a New Component

Adding a component requires changes in 4 focused modules:

### 1. Define its metadata & pins — `src/data/standardIcCatalog.ts`
Add pins, coordinates, default props, and category (or add a pinout-only entry in `src/data/pinoutStubs.ts` if firmware/protocol simulation is out of scope).

### 2. Define SPICE netlist & `.subckt` — `src/utils/netlister/getComponentNetlist.ts` & `subcktDefinitions.ts`
Emit the native `ngspice` instance line + required `.subckt` dependencies.

### 3. Add its visual schematic geometry — `src/components/symbols/geometry/extendedIcSymbols.ts` (or `MultisimSymbol.tsx` for core primitives)

### 4. Verify in real `ngspice-wasm` — `src/utils/__tests__/subcktBehavioralMatrix.test.ts`
Add convergence & behavioral assertions proving real transient/DC/AC output in `npm test`.

---

## Known Scope & Boundaries

- **What simulates faithfully**: Analog passives, diodes, Zeners, BJTs, JFETs, MOSFETs, IGBTs, SCR/TRIAC thyristors, op-amps, comparators, timers, LDOs, PWM controllers, voltage references, and core combinational + clocked 74HC/CD40xx digital ICs.
- **What is Pinout-Only (Quarantined)**: Microcontrollers (`ATmega328P`, `ESP32`, `RP2040`, `STM32`), OLED displays, and I2C/SPI sensor modules (`MPU-6050`, `BMP280`, `ADS1115`) carry clear pinout-only badges — NodeSim does not emulate C++/Arduino firmware.

---

## Project Structure

```
multisimLive/
├── frontend/
│   ├── api/
│   │   └── gemini.ts              # Vercel Edge Function — AI proxy (needs GEMINI_API_KEY)
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AiExplainerPanel.tsx
│   │   │   ├── Grapher.tsx        # uPlot Canvas waveform viewer + FFT/Cursors
│   │   │   ├── InlineQuickEditor.tsx
│   │   │   ├── SchematicEditor.tsx
│   │   │   └── symbols/           # MultisimSymbol + lazy extendedIcSymbols
│   │   ├── data/                  # standardIcCatalog.ts, pinoutStubs.ts, curated circuits
│   │   ├── pages/                 # Simulator, LandingPage, circuits, tools, tutorials, compare
│   │   ├── routes/                # marketingRoutes.tsx
│   │   ├── store/                 # useSchematicStore.ts
│   │   └── utils/
│   │       ├── netlister/         # getComponentNetlist.ts, subcktDefinitions.ts, generateNetlist.ts
│   │       ├── ltspiceAscImporter.ts
│   │       ├── spiceImporter.ts
│   │       ├── spiceEngine.ts
│   │       └── spiceWorker.ts
│   ├── scripts/
│   │   └── prerender.mjs          # Build-time 90-route SSR HTML generator
│   ├── .env.example
│   └── vercel.json
└── LICENSE
```

---

## License

MIT — see [LICENSE](LICENSE).

### Note on the AI Proxy

The file `frontend/api/gemini.ts` implements a Vercel Edge Function that proxies requests to the Google Gemini API. It is open source under MIT, but requires a valid `GEMINI_API_KEY` environment variable to function. Forks and self-hosted deployments must supply their own API key — NodeSim's hosted instance at [nodesimapp.com](https://www.nodesimapp.com) uses a private key that is NOT included in this repository.

## Contributing

Contributions, `.subckt` model fixes, and bug reports are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

If NodeSim saves you a Windows VM or paid lab seat, please consider starring the repository (`SiD4422/multisimLive`)!

## Acknowledgements

- [ngspice](https://ngspice.sourceforge.io/) — SPICE simulation engine
- [@o.z/ngspice-wasm](https://www.npmjs.com/package/@o.z/ngspice-wasm) — ngspice compiled to WebAssembly
- [Konva](https://konvajs.org/) — Canvas rendering
- [Zustand](https://zustand-demo.pmnd.rs/) — State management
- [Google Gemini](https://ai.google.dev/) — AI circuit diagnosis
