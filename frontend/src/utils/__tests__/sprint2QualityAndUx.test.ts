import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateNetlist } from '../netlister';
import { SUBCKT_DEFINITIONS as REEXPORTED_SUBCKTS } from '../netlister/getComponentNetlist';
import { SUBCKT_DEFINITIONS as DIRECT_SUBCKTS } from '../netlister/subcktDefinitions';
import { getPassiveSliderSpec, getAcFrequencyLogSlider } from '../liveSimulation';
import { validateValue, normalizeValue } from '../valueFormatter';
import { extractSpiceErrorMessage } from '../spiceError';
import {
  filterAcProbedDbKeys,
  formatBufferRows,
  normalizeSpiceTraceKey,
  resolveProbeDisplayName,
} from '../../components/grapher/grapherUtils';

const FRONTEND_ROOT = resolve(__dirname, '../../..');

describe('Sprint 2 quality, worker MIME, mobile layout, and inline quick-edit guards', () => {
  it('uses literal new Worker(new URL(...)) in spiceEngine.ts so Vite compiles spiceWorker to .js', () => {
    const engineSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/utils/spiceEngine.ts'), 'utf8');
    expect(engineSrc).toContain("new Worker(new URL('./spiceWorker.ts', import.meta.url), { type: 'module' })");
    expect(engineSrc).not.toContain('new CurrentWorker(');
  });

  it('prevents mobile header action overflow over logo via explicit responsive flex rules', () => {
    const headerSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SimulatorHeader.tsx'), 'utf8');
    const cssSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/index.css'), 'utf8');

    expect(headerSrc).toContain('className="sim-header-title-wrap"');
    expect(headerSrc).toContain('className="sim-header-actions"');
    expect(headerSrc).toContain("overflowX: 'auto'");
    expect(cssSrc).toContain('.header-top .sim-header-title-wrap');
    expect(cssSrc).toContain('.header-top .sim-header-actions');
    expect(cssSrc).toContain('.header-bottom .sim-toolbar-right');
  });

  it('keeps SUBCKT_DEFINITIONS extracted cleanly and emits dynamic NTC thermistor netlist', () => {
    expect(REEXPORTED_SUBCKTS).toBe(DIRECT_SUBCKTS);
    expect(REEXPORTED_SUBCKTS.LM35).toContain('temper * 0.01');
    expect(REEXPORTED_SUBCKTS.HC126_SUB).toContain('V(Y,GND)/1e8');
    expect(REEXPORTED_SUBCKTS.HC688_SUB).toContain('(V(P0,GND)>2.0)==(V(Q0,GND)>2.0)');
    expect(REEXPORTED_SUBCKTS.HC132_SUB).toContain('B_SCHMITT');
    expect(REEXPORTED_SUBCKTS.HC132_SUB).toContain('y_state');

    const nl = generateNetlist(
      [
        { id: 'V1', type: 'DCSource', position: { x: 0, y: 0 }, value: '5V', rotation: 90 },
        { id: 'TH1', type: 'thermistor', position: { x: 100, y: 0 }, value: '', rotation: 0 },
        { id: 'G1', type: 'Ground', position: { x: 0, y: 120 }, rotation: 0 },
        { id: 'G2', type: 'Ground', position: { x: 160, y: 0 }, rotation: 0 },
      ],
      [
        { id: 'w1', points: [{ x: 0, y: 0 }, { x: 100, y: 0 }] },
        { id: 'w2', points: [{ x: 0, y: 90 }, { x: 0, y: 120 }] },
      ],
      [],
    );
    expect(nl).toContain('BTH1');
    expect(nl).toContain('exp(3950');
  });

  it('wires InlineQuickEditor on canvas double-click and action ring with valid slider/preset helpers', () => {
    const editorSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SchematicEditor.tsx'), 'utf8');
    const quickSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/InlineQuickEditor.tsx'), 'utf8');

    expect(editorSrc).toContain('import { InlineQuickEditor }');
    expect(editorSrc).toContain('setEditingComponentId(comp.id)');
    expect(editorSrc).toContain('e.cancelBubble = true');
    expect(editorSrc).toContain("id: 'edit'");
    expect(quickSrc).toContain('QUICK_PRESETS');
    expect(quickSrc).toContain('isMultiTokenType');

    expect(validateValue('0', 'Resistor').valid).toBe(false);
    expect(validateValue('4.7k', 'Resistor').valid).toBe(true);
    expect(normalizeValue('4700', 'Resistor')).toBe('4.7k');

    const passiveSlider = getPassiveSliderSpec('Resistor', '1', 'k');
    expect(passiveSlider).not.toBeNull();
    expect(passiveSlider!.formatValueAtPos(50).fullValue).toContain('k');

    const acSlider = getAcFrequencyLogSlider('1kHz');
    expect(acSlider.currentHz).toBe(1000);
    expect(acSlider.hzFromPos(50).spiceStr).toContain('k');
  });

  it('extracts readable SPICE error messages from Emscripten ExitStatus and non-Error objects', () => {
    const workerSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/utils/spiceWorker.ts'), 'utf8');
    const storeSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/store/useSchematicStore.ts'), 'utf8');
    const engineSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/utils/spiceEngine.ts'), 'utf8');

    expect(workerSrc).toContain('extractSpiceErrorMessage');
    expect(storeSrc).toContain('extractSpiceErrorMessage');
    expect(engineSrc).toContain('extractSpiceErrorMessage');

    expect(extractSpiceErrorMessage({ name: 'ExitStatus', status: 1 })).toBe('SPICE solver exited with ExitStatus 1');
    expect(extractSpiceErrorMessage({ name: 'ExitStatus', message: 'Program terminated with exit(1)', status: 1 })).toBe('Program terminated with exit(1)');
    expect(extractSpiceErrorMessage({ error: 'Singular matrix at node n2' })).toBe('Singular matrix at node n2');
    expect(extractSpiceErrorMessage({})).not.toContain('[object Object]');
    expect(extractSpiceErrorMessage(null)).toBe('Simulation failed.');
    expect(extractSpiceErrorMessage(new Error('No Ground found'))).toBe('No Ground found');
  });

  it('allows pending Probe and Component placement directly on wires and component pins', () => {
    const editorSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SchematicEditor.tsx'), 'utf8').replace(/\r\n/g, '\n');
    const groundSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/symbols/Ground.tsx'), 'utf8').replace(/\r\n/g, '\n');
    const symbolSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/symbols/MultisimSymbol.tsx'), 'utf8').replace(/\r\n/g, '\n');
    const wireMouseDownIdx = editorSrc.indexOf('const wireClickPos = resolveSnappedStagePoint(e, false)?.point ?? mousePos;');
    expect(wireMouseDownIdx).toBeGreaterThan(-1);
    const wireBlock = editorSrc.slice(wireMouseDownIdx, wireMouseDownIdx + 480);
    expect(wireBlock).toContain('useSchematicStore.getState().pendingComponent');
    expect(wireBlock).toContain('placePendingComponentAt(wireClickPos)');
    expect(wireBlock).toContain('!wirePoints && isWireMode && wireClickPos');
    expect(editorSrc).toContain('if (useSchematicStore.getState().pendingComponent) {\n      placePendingComponentAt(pos);');
    // Pin clicks must not invoke onNodeClick twice across pointerdown + mousedown or bubble to Stage
    expect(groundSrc).toContain('onMouseDown={(e) => { e.cancelBubble = true; }}');
    expect(groundSrc).not.toContain('onMouseDown={(e) => { e.cancelBubble = true; onNodeClick');
    expect(symbolSrc).toContain('onMouseDown={(e) => { e.cancelBubble = true; }}');
  });

  it('matches spiceWorker safe-normalized AC Bode traces against voltage and current probes without prefix collisions', () => {
    const grapherSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/Grapher.tsx'), 'utf8');
    expect(grapherSrc).toContain('filterAcProbedDbKeys');
    expect(grapherSrc).toContain('resolveProbeDisplayName');

    const probeMap = {
      'v(1)': 'Vin',
      Vin: 'v(1)',
      'v(n1)': 'Vout',
      Vout: 'v(n1)',
      'i(v_probe_i1)': 'Iin',
      Iin: 'i(v_probe_i1)',
    };
    const probeTraceKeys = ['v(1)', 'v(n1)', 'i(v_probe_i1)'];
    const dbKeys = ['v_1__db', 'v_n1__db', 'v_n10__db', 'v_vin__db', 'i_v_probe_i1__db', 'v_unprobed__db'];

    expect(normalizeSpiceTraceKey('v_n1__db')).toBe('v_n1_');
    expect(filterAcProbedDbKeys(dbKeys, probeMap, probeTraceKeys)).toEqual([
      'v_1__db',
      'v_n1__db',
      'i_v_probe_i1__db',
    ]);

    expect(resolveProbeDisplayName('v_1__db', probeMap, false)).toBe('Vin');
    expect(resolveProbeDisplayName('v_n1__phase', probeMap, false)).toBe('Vout');
    expect(resolveProbeDisplayName('v_1__db', probeMap, true)).toBe('Vin (dB)');
    expect(resolveProbeDisplayName('v_n1__phase', probeMap, true)).toBe('Vout Phase (°)');

    const acBuffer = Object.assign(
      [{ frequency: 1000, v_1__db: 0, v_1__phase: 0, v_n1__db: -3.01, v_n1__phase: -45 }],
      { __plotType: 'ac' as const },
    );
    const aliased = formatBufferRows(acBuffer, [{ key: 'v(1)_2', base: 'v(1)' }], Infinity, false);
    expect(aliased[0]['v(1)_2_db']).toBe(0);
    expect(aliased[0]['v(1)_2_phase']).toBe(0);
  });
});
