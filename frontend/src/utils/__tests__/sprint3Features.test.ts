import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import createNgspiceFactory from '@o.z/ngspice-wasm';
import { describe, expect, it } from 'vitest';
import { runSpiceSimulationNode } from '../../../scripts/nodeSpiceRunner.mjs';
import { standardICLibrary, PINOUT_STUB_NOTES } from '../../data/components';
import { importLtspiceAsc, looksLikeLtspiceAsc } from '../ltspiceAscImporter';
import { generateNetlist, getSpiceNodeForPoint } from '../netlister';
import { formatProbeBadge, formatVoltageReadout, summarizeSignalSeries } from '../probeMetrics';
import type { SimulationData } from '../spiceTypes';
import { buildWireNodeMap, buildWireVoltageResult } from '../wireVoltageMap';

const FRONTEND_ROOT = resolve(__dirname, '../../..');

describe('Sprint 3 features: spinit VFS, live probe/wire readouts, LTspice .asc import, and responsive More menu', () => {
  it('configures /usr/local/share/ngspice/scripts/spinit in spiceWorker and suppresses spinit warning in real WASM', async () => {
    const workerSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/utils/spiceWorker.ts'), 'utf8');
    expect(workerSrc).toContain('/usr/local/share/ngspice/scripts/spinit');

    const printErrs: string[] = [];
    const mod = (await createNgspiceFactory({
      print: () => {},
      printErr: (t: string) => printErrs.push(t),
      noExitRuntime: false,
    })) as unknown as {
      FS: { mkdir: (p: string) => void; writeFile: (p: string, d: string) => void };
      __emscripten_stack_alloc: (n: number) => number;
      stringToUTF8: (s: string, p: number, l: number) => void;
      HEAP32: Int32Array;
      _main: (argc: number, argv: number) => number;
    };

    for (const dir of ['/usr', '/usr/local', '/usr/local/share', '/usr/local/share/ngspice', '/usr/local/share/ngspice/scripts', '/proc']) {
      try { mod.FS.mkdir(dir); } catch { /* exists */ }
    }
    mod.FS.writeFile('/usr/local/share/ngspice/scripts/spinit', '* NodeSim VFS spinit\n');
    mod.FS.writeFile('/proc/meminfo', 'MemTotal: 16384000 kB\nMemFree: 8192000 kB\n');
    mod.FS.writeFile('/circuit.cir', '* spinit check\nV1 in 0 5\nR1 in 0 1k\n.op\n.control\nrun\nset filetype=ascii\nwrite /output.raw\n.endc\n.end\n');

    const args = ['ngspice', '-b', '/circuit.cir'];
    const ptrs = args.map((a) => {
      const p = mod.__emscripten_stack_alloc(a.length + 1);
      mod.stringToUTF8(a, p, a.length + 1);
      return p;
    });
    const argv = mod.__emscripten_stack_alloc(args.length * 4);
    for (let i = 0; i < args.length; i++) mod.HEAP32[(argv >> 2) + i] = ptrs[i];
    try { mod._main(args.length, argv); } catch { /* ExitStatus 0 */ }

    expect(printErrs.some((line) => line.includes('spinit'))).toBe(false);
  });

  it('computes Vpp probe readouts & peak wire heatmap even when transient buffer starts at 0V (t=0)', () => {
    const sineRows = Array.from({ length: 41 }, (_, i) => {
      const t = i * 2.5e-5;
      return {
        time: t,
        'v(n_in)': 5 * Math.sin(2 * Math.PI * 1000 * t),
        'v(n_out)': 3.1 * Math.sin(2 * Math.PI * 1000 * t - 0.8),
      };
    }) as SimulationData;
    sineRows.__plotType = 'transient';

    const inSummary = summarizeSignalSeries(sineRows, ['v(n_in)'], 0);
    const outSummary = summarizeSignalSeries(sineRows, ['v(n_out)'], 0);
    expect(inSummary).not.toBeNull();
    expect(outSummary).not.toBeNull();
    expect(formatProbeBadge(inSummary!, 'voltage', false, false)).toBe('10.0Vpp');
    expect(formatProbeBadge(outSummary!, 'voltage', false, false)).toBe('6.20Vpp');

    const components = [
      { id: 'V1', type: 'ACSource', position: { x: 260, y: 220 }, value: '5Vpk 1kHz', rotation: 90 },
      { id: 'R1', type: 'Resistor', position: { x: 340, y: 220 }, value: '1k', rotation: 0 },
      { id: 'G1', type: 'Ground', position: { x: 260, y: 350 }, value: '', rotation: 0 },
    ];
    const wires = [
      { id: 'w_in', points: [{ x: 260, y: 220 }, { x: 340, y: 220 }] },
      { id: 'w_gnd', points: [{ x: 260, y: 310 }, { x: 260, y: 350 }] },
    ];
    const wireMap = new Map<string, string>([
      ['w_in', 'n_in'],
      ['w_gnd', '0'],
    ]);
    expect(buildWireNodeMap(wires, components).size).toBe(2);

    const heat = buildWireVoltageResult(wireMap, sineRows, 0);
    expect(Math.abs(heat.wireVoltageMap.get('w_in') ?? 0)).toBeGreaterThan(4.5);
    expect(heat.wireVoltageMap.get('w_gnd')).toBe(0);
    expect(heat.wireColorMap.get('w_gnd')).toBe('#16a34a');

    // Silent auto-sim sets playbackTime = Infinity; wire heatmaps and probe readouts must treat Infinity as idle summary
    const heatInfinity = buildWireVoltageResult(wireMap, sineRows, Infinity);
    expect(Math.abs(heatInfinity.wireVoltageMap.get('w_in') ?? 0)).toBeGreaterThan(4.5);
    expect(formatVoltageReadout(-1e-12)).toBe('0.00V');
    const simControlsSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SimulationControls.tsx'), 'utf8');
    expect(simControlsSrc).toContain('Number.isFinite(playbackTime)');

    const curProbeSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/symbols/CurrentProbe.tsx'), 'utf8');
    expect(curProbeSrc).not.toContain('console.log');
  });

  it('imports a genuine LTspice .asc schematic and simulates it accurately in ngspice-wasm', async () => {
    // Classic LTspice RC Low-Pass Filter with R1 rotated R270 (horizontal from +16..+96 -> x+16..x+96), V1 vertical R0, C1 vertical R0
    const sampleAsc = `Version 4
SHEET 1 880 680
WIRE 112 112 112 160
WIRE 112 112 224 112
WIRE 304 112 368 112
WIRE 368 112 368 160
WIRE 112 240 112 272
WIRE 368 224 368 272
FLAG 112 272 0
FLAG 368 272 0
FLAG 368 112 Vout
SYMBOL voltage 112 144 R0
SYMATTR InstName V1
SYMATTR Value SINE(0 5 1k)
SYMBOL res 208 128 R270
SYMATTR InstName R1
SYMATTR Value 1k
SYMBOL cap 352 160 R0
SYMATTR InstName C1
SYMATTR Value 220n
TEXT 96 40 Left 2 !.tran 3m
`;

    expect(looksLikeLtspiceAsc(sampleAsc)).toBe(true);
    const imported = importLtspiceAsc(sampleAsc);
    expect(imported.warnings).toEqual([]);
    expect(imported.componentCount).toBe(3);
    expect(imported.analysisCommand).toContain('.tran');

    const netlist = generateNetlist(imported.components, imported.wires, []);
    expect(netlist).not.toContain('NC_');

    // Find the out net corresponding to the cap top node (node on capacitor C1)
    const c1 = imported.components.find((c) => c.id === 'C1');
    expect(c1).toBeDefined();
    const nOut = getSpiceNodeForPoint(c1!.position, imported.components, imported.wires);
    expect(nOut).not.toBe('0');

    const simNet = `${netlist.replace(/\.end\s*$/i, '')}\n.tran 20u 3m\n.print tran v(${nOut})\n.end\n`;
    const rows = await runSpiceSimulationNode(simNet);
    expect(rows.length).toBeGreaterThan(20);
    const vals = rows.map((r: Record<string, number>) => r[`v(${nOut})`]).filter((v: number) => typeof v === 'number');
    const vpp = Math.max(...vals) - Math.min(...vals);
    // 5Vpk 1kHz into 1k + 220n RC filter -> Vout peak ~4.05V (~8.1Vpp across 3 cycles) or >4Vpp attenuated below 10Vpp
    expect(vpp).toBeGreaterThan(3.5);
    expect(vpp).toBeLessThan(9.5);
  }, 15000);

  it('wires responsive header overflow menu, clamps portal width, and deduplicates wire badges under probes', () => {
    const headerSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SimulatorHeader.tsx'), 'utf8');
    const cssSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/index.css'), 'utf8');
    const editorSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SchematicEditor.tsx'), 'utf8');
    expect(headerSrc).toContain('sim-header-wide-only');
    expect(headerSrc).toContain('sim-header-more-wrap');
    expect(headerSrc).toContain('document.documentElement.clientWidth');
    expect(headerSrc).toContain('calc(100vw - 16px)');
    expect(headerSrc).toContain('.asc');
    expect(cssSrc).toContain('.sim-header-more-wrap');
    expect(cssSrc).toContain('.sim-header-wide-only');
    expect(editorSrc).toContain('if (nearProbe) return null;');

    expect(standardICLibrary.length).toBeGreaterThanOrEqual(280);
    expect(Object.keys(PINOUT_STUB_NOTES).length).toBe(67);

    const privacySrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/PrivacyPage.tsx'), 'utf8');
    const simSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/Simulator.tsx'), 'utf8');
    const bootSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/hooks/useCircuitBoot.ts'), 'utf8');
    const measurementsSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/grapher/MeasurementsPanel.tsx'), 'utf8');
    expect(measurementsSrc).toContain('Run Simulation');
    expect(measurementsSrc).toContain('runSimulation');
    expect(editorSrc).toContain('setIsFlowMode(true);');
    expect(privacySrc).toContain('Microsoft Clarity');
    expect(privacySrc).toContain('Short Share Links');
    expect(simSrc).toContain("track('File_Imported'");
    expect(simSrc).toContain("track('Export_Clicked'");
    expect(bootSrc).toContain("track('Circuit_Boot'");
  });
});
