import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateNetlist, getComponentPins } from '../netlister';
import { GRID_SIZE } from '../netlister/utils';
import { importSpiceNetlist } from '../spiceImporter';
import { buildCoreSymbolGeometry } from '../../components/symbols/geometry/coreSymbols';
import { formatRefDes } from '../../components/symbols/symbolGeometryTypes';
import { PTM_MOSFET_PRESETS, parseMosfet4Spec } from '../../data/ptmModels';
import { runSpiceSimulationNode } from '../../../scripts/nodeSpiceRunner.mjs';
import type { SchematicComponent } from '../../store/useSchematicStore';
import { exportToKiCad } from '../exportKiCad';

function runNgspiceTransient(netlist: string, tranCmd: string, signal: string): Promise<Array<Record<string, number>>> {
  const prepared = netlist
    .replace(/^\.tran .+$/m, tranCmd)
    .replace(/\.end\s*$/, `.control\nrun\nprint ${signal}\n.endc\n.end`);
  return runSpiceSimulationNode(prepared) as Promise<Array<Record<string, number>>>;
}

describe('4-Terminal IC MOSFET (MosfetN4 / MosfetP4) & PTM BSIM3/BSIM4 Support', () => {
  it('aligns 4-terminal pins identically between coreSymbols (1.5x) and getComponentPins on the 10px grid across rotations', () => {
    for (const type of ['MosfetN4', 'MosfetP4'] as const) {
      for (const rotation of [0, 90, 180, 270]) {
        const comp: SchematicComponent = {
          id: 'M1',
          type,
          position: { x: 200, y: 300 },
          rotation,
          value: type === 'MosfetP4' ? 'PTM_45NM_PMOS' : 'PTM_45NM_NMOS',
          props: { w: '2u', l: '45n' },
        };
        const geom = buildCoreSymbolGeometry(comp, '#000000');
        expect(geom).not.toBeNull();
        expect(geom!.pins).toHaveLength(4);
        expect(formatRefDes('MP', 'MosfetP4')).toBe('MP');
        expect(formatRefDes('MN', 'MosfetN4')).toBe('MN');

        const netPins = getComponentPins(comp);
        expect(netPins).toHaveLength(4);

        const rad = (rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        geom!.pins.forEach((localPin, idx) => {
          const sx = localPin.x * 1.5;
          const sy = localPin.y * 1.5;
          const worldX = comp.position.x + sx * cos - sy * sin;
          const worldY = comp.position.y + sx * sin + sy * cos;
          expect(netPins[idx].p!.x).toBeCloseTo(worldX, 3);
          expect(netPins[idx].p!.y).toBeCloseTo(worldY, 3);
          expect(Math.round(worldX) % GRID_SIZE).toBe(0);
          expect(Math.round(worldY) % GRID_SIZE).toBe(0);
        });
      }
    }
  });

  it('emits 4-terminal M lines with W/L/M geometry, explicit Bulk node, and KiCad M mapping', () => {
    const components: SchematicComponent[] = [
      { id: 'M1', type: 'MosfetN4', value: 'PTM_45NM_NMOS', position: { x: 100, y: 100 }, props: { w: '2.5u', l: '45n', m: '4' } },
      { id: 'G1', type: 'Ground', position: { x: 160, y: 130 } }, // Source (160,130) tied to 0
      { id: 'Vb', type: 'DCSource', value: '-0.8V', position: { x: 240, y: 100 }, rotation: 90 },
      { id: 'G2', type: 'Ground', position: { x: 240, y: 190 } },
    ];
    const wires = [
      { id: 'W_BULK', points: [{ x: 160, y: 100 }, { x: 240, y: 100 }] },
    ];
    const nl = generateNetlist(components, wires);
    const mLine = nl.split('\n').find((l) => l.startsWith('M_M1 '))!;
    expect(mLine).toBeDefined();
    expect(nl).not.toMatch(/D_body_M1/);
    const tokens = mLine.split(/\s+/);
    // Format: M_M1 d g s b model W=... L=... M=...
    expect(tokens[3]).toBe('0'); // Source grounded
    expect(tokens[4]).not.toBe('0'); // Bulk tied to Vb node, NOT shorted to Source!
    expect(tokens[5]).toBe('PTM_45NM_NMOS');
    expect(tokens).toContain('W=2.5u');
    expect(tokens).toContain('L=45n');
    expect(tokens).toContain('M=4');
    expect(nl).toContain('LEVEL=54');

    const kicad = exportToKiCad(components, []);
    expect(kicad).toContain('(ref "M1")');
  });

  it('simulates built-in PTM 45nm (BSIM4) CMOS inverter example rail-to-rail in ngspice-wasm', async () => {
    const invJson = JSON.parse(
      readFileSync(resolve(__dirname, '../../examples/ptm_cmos_inverter.json'), 'utf8'),
    ) as { components: SchematicComponent[]; wires: Array<{ id: string; points: Array<{ x: number; y: number }> }> };
    const nl = generateNetlist(invJson.components, invJson.wires);
    expect(nl).not.toContain('NC_');
    expect(nl).toContain('LEVEL=54');
    expect(nl).toMatch(/^M_MP .+ PTM_45NM_PMOS W=2u L=45n/m);
    expect(nl).toMatch(/^M_MN .+ PTM_45NM_NMOS W=1u L=45n/m);

    const mnLine = nl.split('\n').find((l) => l.startsWith('M_MN '))!;
    const outNode = mnLine.split(/\s+/)[1];
    const rows = await runNgspiceTransient(nl, '.tran 5n 2u', `v(${outNode})`);
    expect(rows.length).toBeGreaterThan(20);
    const key = `v(${outNode})`.toLowerCase();
    const vals = rows.map((r) => r[key]);
    expect(Math.max(...vals)).toBeGreaterThan(0.95);
    expect(Math.min(...vals)).toBeLessThan(0.05);
  });

  it('simulates built-in PTM 180nm (BSIM3v3) Current Mirror with 2:1 W scaling in ngspice-wasm', async () => {
    const mirrorJson = JSON.parse(
      readFileSync(resolve(__dirname, '../../examples/ptm_cmos_current_mirror.json'), 'utf8'),
    ) as { components: SchematicComponent[]; wires: Array<{ id: string; points: Array<{ x: number; y: number }> }> };
    const nl = generateNetlist(mirrorJson.components, mirrorJson.wires);
    expect(nl).not.toContain('NC_');
    expect(nl).toContain('LEVEL=49');
    expect(nl).toMatch(/^M_M1 .+ PTM_180NM_NMOS W=2u L=360n/m);
    expect(nl).toMatch(/^M_M2 .+ PTM_180NM_NMOS W=4u L=360n/m);

    const m1Drain = nl.split('\n').find((l) => l.startsWith('M_M1 '))!.split(/\s+/)[1];
    const m2Drain = nl.split('\n').find((l) => l.startsWith('M_M2 '))!.split(/\s+/)[1];
    const rows = await runNgspiceTransient(nl, '.tran 10u 50u', `v(${m1Drain}) v(${m2Drain})`);
    const last = rows[rows.length - 1];
    const vRef = last[`v(${m1Drain})`.toLowerCase()];
    const vOut = last[`v(${m2Drain})`.toLowerCase()];
    const iRef = (1.8 - vRef) / 1500;
    const iOut = (1.8 - vOut) / 500;
    expect(iRef).toBeGreaterThan(0.2e-3);
    expect(iOut / iRef).toBeGreaterThan(1.8);
    expect(iOut / iRef).toBeLessThan(2.5);
  });

  it('demonstrates genuine 4th-pin Bulk body effect and allows custom .model override', async () => {
    const nmosPreset = PTM_MOSFET_PRESETS.find((p) => p.name === 'PTM_45NM_NMOS')!;
    const runBias = async (vb: number, customModels: Record<string, string> = {}) => {
      const cir = [
        '* 4T Body Effect',
        'Vdd d 0 DC 1.0',
        'Vg g 0 DC 0.7',
        `Vb b 0 DC ${vb}`,
        'M1 d g 0 b PTM_45NM_NMOS W=1u L=45n',
        customModels.PTM_45NM_NMOS ?? nmosPreset.spiceModel,
        '.tran 1n 5n',
        '.control',
        'run',
        'print i(Vdd)',
        '.endc',
        '.end',
      ].join('\n');
      const rows = (await runSpiceSimulationNode(cir)) as Array<Record<string, number>>;
      return Math.abs(rows[rows.length - 1]['i(vdd)']);
    };

    const idZeroBulk = await runBias(0);
    const idReverseBulk = await runBias(-0.6);
    expect(idZeroBulk).toBeGreaterThan(idReverseBulk * 5);

    // Custom .model override replaces built-in PTM model case-insensitively
    const spec = parseMosfet4Spec({ type: 'MosfetN4', value: 'ptm_45nm_nmos' });
    expect(spec.modelName).toBe('PTM_45NM_NMOS');

    const nlCustom = generateNetlist(
      [{ id: 'M1', type: 'MosfetN4', value: 'ptm_45nm_nmos', position: { x: 0, y: 0 }, props: { w: '3u', l: '45n' } }],
      [],
      [],
      { PTM_45NM_NMOS: '.model PTM_45NM_NMOS NMOS (LEVEL=1 VTO=0.35 KP=500u)' },
    );
    expect(nlCustom).toContain('VTO=0.35');
    expect(nlCustom).not.toContain('LEVEL=54');
  });

  it('round-trips a 4-terminal PTM CMOS .cir netlist preserving W/L, Bulk pins, and custom .model cards', async () => {
    const cir = `* 45nm PTM CMOS Inverter Deck
Vdd vdd 0 DC 1.0
Vin in 0 PULSE(0 1.0 0 5n 5n 500n 1u)
Mp out in vdd vdd PTM_45NM_PMOS W=2u L=45n
Mn out in 0 0 PTM_45NM_NMOS W=1u L=45n
Cl out 0 15f
${PTM_MOSFET_PRESETS.find((p) => p.name === 'PTM_45NM_NMOS')!.spiceModel}
${PTM_MOSFET_PRESETS.find((p) => p.name === 'PTM_45NM_PMOS')!.spiceModel}
.tran 5n 2u
.end`;
    const imported = importSpiceNetlist(cir);
    expect(imported.models).toBeDefined();
    expect(Object.keys(imported.models!)).toContain('PTM_45NM_NMOS');
    expect(Object.keys(imported.models!)).toContain('PTM_45NM_PMOS');

    const mp = imported.components.find((c) => c.id === 'MP');
    const mn = imported.components.find((c) => c.id === 'MN');
    expect(mp?.type).toBe('MosfetP4');
    expect(mp?.props?.w).toBe('2u');
    expect(mp?.props?.l).toBe('45n');
    expect(mn?.type).toBe('MosfetN4');
    expect(mn?.props?.w).toBe('1u');
    expect(mn?.props?.l).toBe('45n');

    const rebuilt = generateNetlist(imported.components, imported.wires, [], imported.models);
    expect(rebuilt).not.toContain('NC_');
    expect(rebuilt).toMatch(/^M_MP .+ PTM_45NM_PMOS W=2u L=45n/m);
    expect(rebuilt).toMatch(/^M_MN .+ PTM_45NM_NMOS W=1u L=45n/m);

    const outNode = rebuilt.split('\n').find((l) => l.startsWith('M_MN '))!.split(/\s+/)[1];
    const rows = await runNgspiceTransient(rebuilt, '.tran 5n 2u', `v(${outNode})`);
    const vals = rows.map((r) => r[`v(${outNode})`.toLowerCase()]);
    expect(Math.max(...vals)).toBeGreaterThan(0.95);
    expect(Math.min(...vals)).toBeLessThan(0.05);
  });
});
