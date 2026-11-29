import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import createNgspiceFactory from '@o.z/ngspice-wasm';
import LZString from 'lz-string';
import { describe, expect, it } from 'vitest';
import {
  CURATED_AUTHOR_NAME,
  CURATED_COMMUNITY_CATEGORIES,
  CURATED_COMMUNITY_CIRCUITS,
  isSeededCommunityCircuitId,
} from '../../data/curatedCommunityCircuits';
import type { Probe, SchematicComponent, Wire } from '../../store/useSchematicStore';
import { resolveSpiceSourceName } from '../noiseAnalysis';
import {
  CURATED_COMMUNITY_COUNT,
  filterCommunityCircuits,
  mergeCommunityCircuits,
} from '../communityCatalog';
import { generateNetlist, getSpiceNodeForPoint } from '../netlister';
import { getComponentPins } from '../netlister/getComponentPins';
import { isPointOnSegment, PIN_TOLERANCE } from '../netlister/utils';
import type { NgspiceModule } from '../spiceTypes';

interface DecodedSchematic {
  components: SchematicComponent[];
  wires: Wire[];
  probes: Probe[];
  analysisMode: 'transient' | 'ac' | 'dc' | 'op';
  transientSettings?: { endTime: string; step: string };
  acSettings?: { fStart: string; fStop: string; points: string };
  dcSettings?: { source: string; start: string; stop: string; step: string };
}

function buildSimulationNetlist(decoded: DecodedSchematic): string {
  let netlist = generateNetlist(decoded.components, decoded.wires, decoded.probes);
  let analysisCmd = '.tran 100u 10m';
  if (decoded.analysisMode === 'ac' && decoded.acSettings) {
    analysisCmd = `.ac dec ${decoded.acSettings.points} ${decoded.acSettings.fStart} ${decoded.acSettings.fStop}`;
  } else if (decoded.analysisMode === 'dc' && decoded.dcSettings) {
    const srcComp = decoded.components.find((c) => c.id === decoded.dcSettings!.source);
    const dcSource = resolveSpiceSourceName(srcComp, decoded.dcSettings.source);
    analysisCmd = `.dc ${dcSource} ${decoded.dcSettings.start} ${decoded.dcSettings.stop} ${decoded.dcSettings.step}`;
  } else if (decoded.transientSettings) {
    analysisCmd = `.tran ${decoded.transientSettings.step} ${decoded.transientSettings.endTime}`;
  }
  netlist = netlist.replace(/^\.tran .+$/m, analysisCmd);
  const controlBlock = '.control\nrun\nset filetype=ascii\nwrite /output.raw\n.endc';
  return netlist.replace(/\.end\s*$/, `${controlBlock}\n.end\n`);
}

async function runNgspiceAndReadRaw(netlist: string): Promise<{ raw: string; stderr: string }> {
  const errLines: string[] = [];
  const mod = (await createNgspiceFactory({
    print: () => {},
    printErr: (line: string) => {
      if (line) errLines.push(line);
    },
    noExitRuntime: false,
  })) as unknown as NgspiceModule;

  mod.FS.writeFile('/circuit.cir', netlist);
  try {
    mod.FS.mkdir('/proc');
  } catch {
    // already exists
  }
  mod.FS.writeFile('/proc/meminfo', 'MemTotal: 16384000 kB\nMemFree: 8192000 kB\n');

  const args = ['ngspice', '-b', '/circuit.cir'];
  const sp = mod.stackSave ? mod.stackSave() : 0;
  try {
    const ptrs = args.map((arg) => {
      const p = mod.__emscripten_stack_alloc(arg.length + 1);
      mod.stringToUTF8(arg, p, arg.length + 1);
      return p;
    });
    const argv = mod.__emscripten_stack_alloc(args.length * 4);
    for (let i = 0; i < args.length; i++) {
      mod.HEAP32[(argv >> 2) + i] = ptrs[i];
    }
    try {
      mod._main(args.length, argv);
    } catch (err: unknown) {
      const exit = err as { name?: string; status?: number } | null;
      if (!exit || exit.name !== 'ExitStatus' || exit.status !== 0) {
        const msg = err instanceof Error ? err.message : JSON.stringify(err);
        throw new Error(`${msg}${errLines.length ? ` | stderr: ${errLines.join(' ; ')}` : ''}`, { cause: err });
      }
    }
  } finally {
    mod.stackRestore?.(sp);
  }

  let raw: string;
  try {
    raw = mod.FS.readFile('/output.raw', { encoding: 'utf8' });
  } catch (err: unknown) {
    throw new Error(`Missing /output.raw${errLines.length ? ` | stderr: ${errLines.join(' ; ')}` : ''}`, { cause: err });
  }
  return { raw, stderr: errLines.join('\n') };
}

describe('Phase 5.5: Curated Community Circuits Catalog (50+ ECE Labs)', () => {
  it('provides 50+ unique curated circuits under NodeSim Team spanning all 6 ECE categories', () => {
    expect(CURATED_COMMUNITY_CIRCUITS.length).toBeGreaterThanOrEqual(50);
    expect(CURATED_COMMUNITY_CIRCUITS).toHaveLength(CURATED_COMMUNITY_COUNT);

    const ids = new Set<string>();
    const names = new Set<string>();
    const byCategory = new Map<string, number>();

    for (const circuit of CURATED_COMMUNITY_CIRCUITS) {
      expect(circuit.id).toBeTruthy();
      expect(isSeededCommunityCircuitId(circuit.id)).toBe(true);
      expect(ids.has(circuit.id!)).toBe(false);
      ids.add(circuit.id!);

      const normalizedName = circuit.name.trim().toLowerCase();
      expect(names.has(normalizedName)).toBe(false);
      names.add(normalizedName);

      expect(circuit.authorName).toBe(CURATED_AUTHOR_NAME);
      expect(circuit.description.length).toBeGreaterThan(25);
      expect(circuit.componentCount).toBeGreaterThanOrEqual(3);
      expect(circuit.circuitData).toBeTruthy();

      const decodedRaw = LZString.decompressFromEncodedURIComponent(circuit.circuitData);
      expect(decodedRaw, `${circuit.name} failed LZString decompression`).toBeTruthy();
      const decoded = JSON.parse(decodedRaw!) as DecodedSchematic;
      expect(decoded.components).toHaveLength(circuit.componentCount);
      expect(decoded.components.some((c) => c.type === 'Ground')).toBe(true);
      expect(decoded.probes.length).toBeGreaterThanOrEqual(1);

      byCategory.set(circuit.category, (byCategory.get(circuit.category) ?? 0) + 1);
    }

    const expectedCategories = CURATED_COMMUNITY_CATEGORIES.filter((c) => c.id !== 'all').map((c) => c.id);
    for (const category of expectedCategories) {
      expect(byCategory.get(category) ?? 0, `Category "${category}" count`).toBeGreaterThanOrEqual(5);
    }
  });

  it('merges live Firestore docs with curated seeds without duplicates and filters cleanly', () => {
    const firstSeed = CURATED_COMMUNITY_CIRCUITS[0];
    const liveOverride = {
      ...firstSeed,
      id: 'firestore-live-doc-1',
      views: 42,
    };
    const merged = mergeCommunityCircuits([liveOverride], CURATED_COMMUNITY_CIRCUITS);
    expect(merged).toHaveLength(CURATED_COMMUNITY_CIRCUITS.length);
    expect(merged[0].id).toBe('firestore-live-doc-1');
    expect(merged.some((c) => c.id === firstSeed.id)).toBe(false);

    const opAmps = filterCommunityCircuits(merged, 'op-amp', '');
    expect(opAmps.length).toBeGreaterThanOrEqual(5);
    expect(filterCommunityCircuits(merged, 'all', 'wheatstone').length).toBeGreaterThanOrEqual(2);

    expect(resolveSpiceSourceName({ id: 'V1', type: 'DCSource', position: { x: 0, y: 0 } }, 'V1')).toBe('V_V1');
    expect(resolveSpiceSourceName(undefined, 'V_Vin')).toBe('V_Vin');

    const gallerySrc = readFileSync(resolve(__dirname, '../../pages/CircuitsPage.tsx'), 'utf8');
    expect(gallerySrc).toContain("import('../data/curatedCommunityCircuits')");
    expect(gallerySrc).not.toMatch(/^import\s+.*CURATED_COMMUNITY_CIRCUITS/m);
  });

  it('compiles without critical floating pins and converges every curated circuit in real ngspice-wasm', { timeout: 120000 }, async () => {
    const failures: string[] = [];

    for (const circuit of CURATED_COMMUNITY_CIRCUITS) {
      const jsonStr = LZString.decompressFromEncodedURIComponent(circuit.circuitData);
      if (!jsonStr) {
        failures.push(`${circuit.name}: failed LZString decode`);
        continue;
      }
      const decoded = JSON.parse(jsonStr) as DecodedSchematic;
      const netlist = buildSimulationNetlist(decoded);

      // Geometry guard: compare explicit-endpoint nets against segment-grazed nets to detect unintended shorts
      const allPins = decoded.components.flatMap((comp) =>
        getComponentPins(comp)
          .filter((pin) => Boolean(pin.p))
          .map((pin) => ({ compId: comp.id, compType: comp.type, pinId: pin.id, gridNode: pin.gridNode, p: pin.p! })),
      );
      // Build explicit connected components purely from wire endpoints + NetLabels (no segment tolerance)
      const explicitNets = new Map<string, number>();
      let netSeq = 0;
      const mergeKeyGroup = (keys: string[]) => {
        const hitIds = [...new Set(keys.map((k) => explicitNets.get(k)).filter((v): v is number => v !== undefined))];
        const target = hitIds[0] ?? ++netSeq;
        for (const k of keys) explicitNets.set(k, target);
        if (hitIds.length > 1) {
          for (const [k, v] of explicitNets.entries()) {
            if (hitIds.includes(v)) explicitNets.set(k, target);
          }
        }
      };
      for (const wire of decoded.wires) {
        const wStart = wire.points[0];
        const wEnd = wire.points[wire.points.length - 1];
        const endpointPins = allPins
          .filter(
            (pin) =>
              Math.hypot(pin.p.x - wStart.x, pin.p.y - wStart.y) <= PIN_TOLERANCE ||
              Math.hypot(pin.p.x - wEnd.x, pin.p.y - wEnd.y) <= PIN_TOLERANCE,
          )
          .map((pin) => `${pin.compId}.${pin.pinId}`);
        mergeKeyGroup([`wire:${wire.id}`, ...endpointPins]);
      }
      for (const lblComp of decoded.components.filter((c) => c.type === 'NetLabel')) {
        const lblName = (lblComp.value || '').trim();
        const lPin = allPins.find((p) => p.compId === lblComp.id);
        if (lblName && lPin) {
          mergeKeyGroup([`label:${lblName}`, `${lPin.compId}.${lPin.pinId}`]);
        }
      }
      let overlapIssue = '';
      outer: for (const wire of decoded.wires) {
        const wireNet = explicitNets.get(`wire:${wire.id}`);
        const wStart = wire.points[0];
        const wEnd = wire.points[wire.points.length - 1];
        for (let i = 0; i < wire.points.length - 1; i++) {
          const a = wire.points[i];
          const b = wire.points[i + 1];
          for (const pin of allPins) {
            if (pin.compType === 'Ground' || pin.compType === 'NetLabel') continue;
            const atTerminal =
              Math.hypot(pin.p.x - wStart.x, pin.p.y - wStart.y) < 2 ||
              Math.hypot(pin.p.x - wEnd.x, pin.p.y - wEnd.y) < 2;
            const pinNet = explicitNets.get(`${pin.compId}.${pin.pinId}`);
            if (!atTerminal && pinNet !== wireNet && isPointOnSegment(pin.p, a, b, PIN_TOLERANCE - 2)) {
              overlapIssue = `wire ${wire.id} shorts across net boundary to ${pin.compId}.${pin.pinId}`;
              break outer;
            }
          }
        }
      }
      if (overlapIssue) {
        failures.push(`${circuit.name}: ${overlapIssue}`);
        continue;
      }

      // DRC parity check: Q_, M_, and D_ must never leave NC_ floating pins
      const criticalFloating = netlist.split('\n').filter((line) => {
        if (!line.includes('NC_')) return false;
        return /^Q_|^M_|^D_[^_]/.test(line);
      });
      if (criticalFloating.length > 0) {
        failures.push(`${circuit.name}: floating critical pin (${criticalFloating[0]})`);
        continue;
      }

      try {
        const { raw, stderr } = await runNgspiceAndReadRaw(netlist);
        const ptsMatch = raw.match(/No\. Points:\s*(\d+)/);
        const pointCount = ptsMatch ? parseInt(ptsMatch[1], 10) : 0;
        if (!pointCount || pointCount < 2 || !raw.includes('Values:')) {
          failures.push(`${circuit.name}: ngspice produced insufficient points (${pointCount}) | ${stderr}`);
        }
      } catch (err) {
        failures.push(`${circuit.name}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    expect(failures, `Failed curated circuits:\n${failures.join('\n')}`).toEqual([]);
  });

  it('produces physically accurate waveforms on representative curated circuits across categories', { timeout: 60000 }, async () => {
    function parseAsciiVector(raw: string, varName: string): number[] {
      const lines = raw.split('\n').map((l) => l.trim());
      const vars: string[] = [];
      let mode: 'hdr' | 'vars' | 'vals' = 'hdr';
      let targetIdx = -1;
      const out: number[] = [];
      let colIdx = 0;

      for (const line of lines) {
        if (!line) continue;
        if (line === 'Variables:') {
          mode = 'vars';
          continue;
        }
        if (line === 'Values:') {
          mode = 'vals';
          targetIdx = vars.findIndex((v) => v.toLowerCase() === varName.toLowerCase());
          if (targetIdx === -1) return [];
          continue;
        }
        if (mode === 'vars') {
          const parts = line.split(/\s+/);
          if (parts.length >= 2) vars.push(parts[1]);
        } else if (mode === 'vals') {
          const idxMatch = line.match(/^(\d+)\s+(.+)$/);
          if (idxMatch) {
            colIdx = 0;
            if (colIdx === targetIdx) out.push(parseFloat(idxMatch[2]));
            colIdx = 1;
          } else {
            if (colIdx === targetIdx) out.push(parseFloat(line));
            colIdx++;
          }
        }
      }
      return out;
    }

    async function probeSeries(slug: string, probeIndex = 0): Promise<number[]> {
      const entry = CURATED_COMMUNITY_CIRCUITS.find((c) => c.id === `seed-${slug}`);
      expect(entry, `Missing seed-${slug}`).toBeDefined();
      const decoded = JSON.parse(LZString.decompressFromEncodedURIComponent(entry!.circuitData)!) as DecodedSchematic;
      const node = getSpiceNodeForPoint(decoded.probes[probeIndex].position, decoded.components, decoded.wires);
      const { raw } = await runNgspiceAndReadRaw(buildSimulationNetlist(decoded));
      return parseAsciiVector(raw, `v(${node})`);
    }

    // 1. Basic: 10V 1:2 voltage divider DC sweep ends at 5.0V
    const divSeries = await probeSeries('unloaded-voltage-divider');
    expect(divSeries[divSeries.length - 1]).toBeCloseTo(5.0, 2);

    // 2. Power: LM317 (1.25 * (1 + 910/240) ≈ 6.0V)
    const lm317Series = await probeSeries('lm317-adjustable-regulator');
    expect(lm317Series[lm317Series.length - 1]).toBeGreaterThan(5.8);
    expect(lm317Series[lm317Series.length - 1]).toBeLessThan(6.3);

    // 3. Power: Boost converter steps 5V input up past 6.5V across 100 ohm load
    const boostSeries = await probeSeries('dc-dc-boost-converter', 1);
    expect(boostSeries[boostSeries.length - 1]).toBeGreaterThan(6.5);

    // 4. 555 Timer: Astable oscillator swings between ~0V and ~5V
    const oscSeries = await probeSeries('555-astable-multivibrator', 0);
    expect(Math.max(...oscSeries)).toBeGreaterThan(4.5);
    expect(Math.min(...oscSeries)).toBeLessThan(0.5);

    // 5. Digital: Half Adder XOR Sum and AND Carry both toggle cleanly
    const sumSeries = await probeSeries('half-adder-circuit', 0);
    const carrySeries = await probeSeries('half-adder-circuit', 1);
    expect(Math.max(...sumSeries)).toBeGreaterThan(4.5);
    expect(Math.max(...carrySeries)).toBeGreaterThan(4.5);
    expect(Math.min(...carrySeries)).toBeLessThan(0.5);

    // 6. Op-Amp: Inverting Op-Amp Av=-10 with 0.5Vpk 1kHz input reaches ~5.0Vpk
    const invSeries = await probeSeries('inverting-opamp-amplifier', 1);
    expect(Math.max(...invSeries)).toBeGreaterThan(4.5);
    expect(Math.min(...invSeries)).toBeLessThan(-4.5);

    // 7. Counter: 4-Bit Ripple Counter (7490) clocks and toggles QA-QD across 0..8ms
    for (const probeIdx of [1, 2, 3, 4]) {
      const bitSeries = await probeSeries('4-bit-ripple-counter', probeIdx);
      expect(Math.max(...bitSeries), `7490 probe ${probeIdx} failed to reach HIGH`).toBeGreaterThan(4.5);
      expect(Math.min(...bitSeries), `7490 probe ${probeIdx} failed to reach LOW`).toBeLessThan(0.5);
    }
  });
});
