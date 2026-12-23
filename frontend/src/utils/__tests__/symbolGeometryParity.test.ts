import { describe, expect, it, vi } from 'vitest';
import { standardICLibrary } from '../../data/components';
import type { SchematicComponent } from '../../store/useSchematicStore';
import { getComponentPins } from '../netlister';
import { buildCoreSymbolGeometry } from '../../components/symbols/geometry/coreSymbols';
import { buildExtendedSymbolGeometry } from '../../components/symbols/geometry/extendedIcSymbols';
import {
  getCachedExtendedSymbolBuilder,
  loadExtendedSymbolBuilder,
  subscribeExtendedSymbols,
} from '../../components/symbols/geometry/extendedSymbolLoader';

function makeComponent(type: string, index = 1): SchematicComponent {
  return {
    id: `${type}_${index}`,
    type,
    position: { x: 0, y: 0 },
    rotation: 0,
    value: '',
  };
}

function resolveEffectivePins(type: string) {
  const comp = makeComponent(type);
  const geom = buildCoreSymbolGeometry(comp, '#000000') ?? buildExtendedSymbolGeometry(comp, '#000000');
  const libDef = standardICLibrary.find((c) => c.id === type);
  if (libDef?.pins && libDef.pins.length > 0) {
    if (!geom || geom.pins.length === 0 || geom.pins.length !== libDef.pins.length) {
      return libDef.pins;
    }
  }
  return geom?.pins ?? [];
}

describe('MultisimSymbol core/extended geometry parity', () => {
  it('resolves either explicit geometry or valid standardICLibrary pinout for every IC in standardICLibrary', () => {
    const unsupported: string[] = [];
    let explicitGeometryCount = 0;

    for (const def of standardICLibrary) {
      const comp = makeComponent(def.id);
      const geom = buildCoreSymbolGeometry(comp, '#000000') ?? buildExtendedSymbolGeometry(comp, '#000000');
      if (geom) {
        const hasPrimitive =
          geom.paths.length > 0 ||
          geom.circles.length > 0 ||
          geom.rects.length > 0 ||
          geom.lines.length > 0 ||
          geom.texts.length > 0;
        expect(hasPrimitive, `${def.id} geometry should contain render primitives`).toBe(true);
        explicitGeometryCount++;
      } else if (!def.pins || def.pins.length === 0) {
        unsupported.push(def.id);
      }
    }

    expect(explicitGeometryCount).toBeGreaterThan(50);
    expect(unsupported).toEqual([]);
  });

  it('keeps pin counts consistent between resolved geometry and getComponentPins for core symbols', () => {
    const coreTypes = [
      'Resistor',
      'Capacitor',
      'Inductor',
      'Diode',
      'LED',
      'DiodeZener',
      'DiodeSchottky',
      'ACSource',
      'DCSource',
      'Ground',
      'TransistorNPN',
      'TransistorPNP',
      'MosfetN',
      'MosfetP',
      'MosfetN4',
      'MosfetP4',
      'SwitchSPST',
      'Opamp',
    ];

    for (const type of coreTypes) {
      const comp = makeComponent(type);
      const coreGeom = buildCoreSymbolGeometry(comp, '#000000');
      expect(coreGeom, `${type} should belong to synchronous core symbols`).not.toBeNull();
      const effectivePins = resolveEffectivePins(type);
      const netPins = getComponentPins(comp);
      expect(effectivePins.length, `Pin count mismatch on ${type}`).toBe(netPins.length);
    }
  });

  it('loads extended IC geometry lazily, caches it, and maintains pin parity with getComponentPins', async () => {
    const extendedLibTypes = standardICLibrary
      .map((def) => def.id)
      .filter((id) => buildCoreSymbolGeometry(makeComponent(id), '#000000') === null);

    expect(extendedLibTypes.length).toBeGreaterThan(20);

    const subscriber = vi.fn();
    const unsubscribe = subscribeExtendedSymbols(subscriber);
    const builder = await loadExtendedSymbolBuilder();
    unsubscribe();

    expect(builder).toBe(buildExtendedSymbolGeometry);
    expect(getCachedExtendedSymbolBuilder()).toBe(buildExtendedSymbolGeometry);

    for (const type of extendedLibTypes) {
      const comp = makeComponent(type);
      const effectivePins = resolveEffectivePins(type);
      const netPins = getComponentPins(comp);
      expect(effectivePins.length, `Extended IC pin mismatch on ${type}`).toBe(netPins.length);
    }
  });
});
