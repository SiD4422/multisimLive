import { describe, expect, it, vi } from 'vitest';
import { standardICLibrary } from '../../data/components';
import { ALL_COMPONENTS } from '../../components/ComponentPalette';
import type { SchematicComponent } from '../../store/useSchematicStore';
import { getComponentPins } from '../netlister';
import { PIN_TOLERANCE } from '../netlister/utils';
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

    expect(explicitGeometryCount).toBe(standardICLibrary.length);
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

  it('maintains 0px UI-to-netlister pin coordinate parity across all static palette and IC library parts', () => {
    const allTypes = Array.from(
      new Set([
        ...ALL_COMPONENTS.map((c) => c.type),
        ...standardICLibrary.map((c) => c.id),
      ]),
    );
    const mismatches: string[] = [];

    for (const type of allTypes) {
      const comp = makeComponent(type);
      const geom = buildCoreSymbolGeometry(comp, '#000000') ?? buildExtendedSymbolGeometry(comp, '#000000');
      const libDef = standardICLibrary.find((c) => c.id === type);
      const effectivePins = resolveEffectivePins(type);
      const netPins = getComponentPins(comp);

      if (effectivePins.length !== netPins.length) {
        mismatches.push(`${type}: count mismatch ui=${effectivePins.length} net=${netPins.length}`);
        continue;
      }

      if (geom && libDef?.pins && geom.pins.length > 0 && geom.pins.length !== libDef.pins.length) {
        mismatches.push(`${type}: geom count (${geom.pins.length}) !== libDef.pins (${libDef.pins.length})`);
      }

      for (const rot of [0, 90, 180, 270]) {
        const rotComp = { ...comp, rotation: rot };
        const rotNetPins = getComponentPins(rotComp);
        const rad = (rot * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        for (let i = 0; i < rotNetPins.length; i++) {
          const netPt = rotNetPins[i].p;
          if (!netPt) {
            mismatches.push(`${type}@${rot} pin[${i}]: netPt is undefined`);
            continue;
          }
          const sx = effectivePins[i].x * 1.5;
          const sy = effectivePins[i].y * 1.5;
          const uiX = sx * cos - sy * sin;
          const uiY = sx * sin + sy * cos;
          const dx = Math.abs(uiX - netPt.x);
          const dy = Math.abs(uiY - netPt.y);
          if (dx > 0.5 || dy > 0.5) {
            mismatches.push(
              `${type}@${rot} pin[${i}]: ui=(${uiX.toFixed(1)},${uiY.toFixed(1)}) net=(${netPt.x.toFixed(1)},${netPt.y.toFixed(1)}) delta=(${dx.toFixed(1)},${dy.toFixed(1)})`,
            );
          }
        }
      }
    }

    expect(mismatches).toEqual([]);
  });

  it('keeps all distinct component pins separated by more than PIN_TOLERANCE (15px) to prevent self-shorts', () => {
    const allTypes = Array.from(
      new Set([
        ...ALL_COMPONENTS.map((c) => c.type),
        ...standardICLibrary.map((c) => c.id),
      ]),
    );
    const shorts: string[] = [];

    for (const type of allTypes) {
      const netPins = getComponentPins(makeComponent(type));
      for (let i = 0; i < netPins.length; i++) {
        for (let j = i + 1; j < netPins.length; j++) {
          const pi = netPins[i].p;
          const pj = netPins[j].p;
          if (!pi || !pj) continue;
          const dist = Math.hypot(pi.x - pj.x, pi.y - pj.y);
          if (dist <= PIN_TOLERANCE + 0.01) {
            shorts.push(`${type} net pins[${i},${j}]: dist=${dist.toFixed(2)}px <= ${PIN_TOLERANCE}px`);
          }
        }
      }
      const effectivePins = resolveEffectivePins(type);
      for (let i = 0; i < effectivePins.length; i++) {
        for (let j = i + 1; j < effectivePins.length; j++) {
          const dist = Math.hypot(
            (effectivePins[i].x - effectivePins[j].x) * 1.5,
            (effectivePins[i].y - effectivePins[j].y) * 1.5,
          );
          if (dist <= PIN_TOLERANCE + 0.01) {
            shorts.push(`${type} ui pins[${i},${j}]: dist=${dist.toFixed(2)}px <= ${PIN_TOLERANCE}px`);
          }
        }
      }
    }

    expect(shorts).toEqual([]);
  });
});
