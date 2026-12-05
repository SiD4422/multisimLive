# AGENTS.md — NodeSim (`multisimLive`)

Project instructions for coding agents working in `multisimfree/`.

## Architecture & Key Paths
- **App root**: `frontend/` (React 19, TypeScript, Vite, Konva, `uPlot`, Zustand, `@o.z/ngspice-wasm`, Vercel Serverless Functions).
- **IC catalog & pinout-only stubs**: `frontend/src/data/standardIcCatalog.ts`, `frontend/src/data/pinoutStubs.ts`.
- **SPICE netlister & subcircuits**: `frontend/src/utils/netlister/` (`getComponentPins.ts`, `getComponentNetlist.ts`, `subcktDefinitions.ts`).
- **Solver & importers**: `frontend/src/utils/spiceWorker.ts`, `frontend/src/utils/ltspiceAscImporter.ts`, `frontend/src/utils/spiceImporter.ts`.
- **Editor, waveforms & store**: `frontend/src/store/useSchematicStore.ts`, `frontend/src/pages/Simulator.tsx`, `frontend/src/components/Grapher.tsx`, `frontend/src/components/InlineQuickEditor.tsx`, `frontend/src/components/symbols/geometry/extendedIcSymbols.ts`.
- **AI / API / Hosting**: `frontend/api/`, `frontend/vercel.json`, `frontend/.vercelignore`.

## Required Verification Gates (CI-Enforced)
Run from `frontend/` (matches `.github/workflows/test.yml`):

```bash
npm run typecheck                  # tsc -b --noEmit
npm run lint -- --max-warnings 0   # zero ESLint errors or warnings
npm test                           # vitest run
npm run build:seo                  # client + SSR + prerender (required for routing/SSR/build changes)
```

- Install dependencies with `npm install --legacy-peer-deps` (or `npm ci --legacy-peer-deps`) when syncing lockfile packages.
- Never claim a check passed unless you ran it after your final edit and saw exit code `0`.

## Engineering & SPICE Invariants
- **TypeScript constraints**: `tsconfig.app.json` enables `verbatimModuleSyntax` and `erasableSyntaxOnly`; use `import type` for type-only imports and avoid parameter properties or enums where non-erasable. Avoid untyped `any` without an inline justification.
- **State & React style**: Functional components only. Simulation/schematic state belongs in `useSchematicStore.ts`, not ad-hoc component state. Target `< 400` lines per component file.
- **SPICE correctness**: Never change pin ordering or `.subckt` node order without verifying netlist syntax and `ngspice-wasm` simulation output in `frontend/src/utils/__tests__/`. Use `\n` (never `\r\n`) in generated netlists. Non-SPICE peripherals stay quarantined in `pinoutStubs.ts`.
- **Hygiene & secrets**: Never commit `.env*` files (`.env.example` excepted) or modify vendored/ignored directories (`emsdk/`, `ngspice/`, `wasm-build/`, `kicad-symbols-master/`, `skywater-pdk-main/`, `frontend/scratch/`).
