import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateNetlist } from '../netlister';
import { SUBCKT_DEFINITIONS as REEXPORTED_SUBCKTS } from '../netlister/getComponentNetlist';
import { SUBCKT_DEFINITIONS as DIRECT_SUBCKTS } from '../netlister/subcktDefinitions';
import { getPassiveSliderSpec, getAcFrequencyLogSlider } from '../liveSimulation';
import { validateValue, normalizeValue } from '../valueFormatter';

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
    expect(REEXPORTED_SUBCKTS.HC132_SUB).toContain('Y_INT');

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
});
