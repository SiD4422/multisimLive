import createNgspiceFactory from '@o.z/ngspice-wasm';
import { describe, expect, it } from 'vitest';
import type { SchematicComponent, Wire } from '../../store/useSchematicStore';
import { generateNetlist, getSpiceNodeForPoint } from '../netlister';
import { SUBCKT_DEFINITIONS } from '../netlister/getComponentNetlist';
import { getComponentPins } from '../netlister/getComponentPins';
import type { NgspiceModule } from '../spiceTypes';

interface StrictSpiceResult {
  exitCode: number;
  stderr: string;
  rows: Array<Record<string, number>>;
}

async function runStrictSpice(netlist: string): Promise<StrictSpiceResult> {
  const errLines: string[] = [];
  const mod = (await createNgspiceFactory({
    print: () => {},
    printErr: (line: string) => {
      if (line) errLines.push(line);
    },
    noExitRuntime: false,
  })) as unknown as NgspiceModule;

  let fullNetlist = netlist;
  if (!fullNetlist.includes('.control')) {
    fullNetlist = fullNetlist.replace(
      /\.end\s*$/m,
      '.control\nrun\nset filetype=ascii\nwrite /output.raw\n.endc\n.end\n',
    );
  }

  try {
    mod.FS.mkdir('/proc');
  } catch {
    // already exists
  }
  mod.FS.writeFile('/proc/meminfo', 'MemTotal: 16384000 kB\nMemFree: 8192000 kB\n');
  mod.FS.writeFile('/sim.cir', fullNetlist);

  const args = ['ngspice', '-b', '/sim.cir'];
  const sp = mod.__emscripten_stack_get_current?.() ?? mod.stackSave?.() ?? 0;
  let exitCode: number;
  try {
    const ptrs = args.map((a) => {
      const p = mod.__emscripten_stack_alloc(a.length + 1);
      mod.stringToUTF8(a, p, a.length + 1);
      return p;
    });
    const argv = mod.__emscripten_stack_alloc(args.length * 4);
    ptrs.forEach((p, i) => {
      mod.HEAP32[(argv >> 2) + i] = p;
    });
    exitCode = mod._main(args.length, argv);
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'status' in err && typeof err.status === 'number') {
      exitCode = err.status;
    } else {
      throw err;
    }
  } finally {
    if (mod.__emscripten_stack_restore) mod.__emscripten_stack_restore(sp);
    else if (mod.stackRestore) mod.stackRestore(sp);
  }

  let raw: string;
  try {
    raw = mod.FS.readFile('/output.raw', { encoding: 'utf8' });
  } catch {
    return { exitCode, stderr: errLines.join('\n'), rows: [] };
  }

  const lines = raw.split(/\r?\n/);
  const varNames: string[] = [];
  let mode: 'none' | 'vars' | 'vals' = 'none';
  const rows: Array<Record<string, number>> = [];
  let curVals: number[] = [];

  for (const rawLine of lines) {
    const t = rawLine.trim();
    if (!t) continue;
    if (t.startsWith('Variables:')) {
      mode = 'vars';
      continue;
    }
    if (t.startsWith('Values:')) {
      mode = 'vals';
      continue;
    }
    if (mode === 'vars') {
      const parts = t.split(/\s+/);
      if (parts.length >= 2 && !Number.isNaN(Number(parts[0]))) {
        varNames.push(parts[1].toLowerCase());
      }
    } else if (mode === 'vals') {
      const parts = t.split(/\s+/);
      const valStr = curVals.length === 0 ? parts[1] : parts[0];
      if (valStr !== undefined) {
        const num = Number.parseFloat(valStr);
        if (!Number.isNaN(num)) curVals.push(num);
        if (curVals.length === varNames.length) {
          const row: Record<string, number> = {};
          varNames.forEach((v, i) => {
            row[v] = curVals[i];
          });
          rows.push(row);
          curVals = [];
        }
      }
    }
  }

  return { exitCode, stderr: errLines.join('\n'), rows };
}

let labelCounter = 0;
function connectByLabels(
  bindings: Array<{ comp: SchematicComponent; pin: number | string; net: string }>,
): SchematicComponent[] {
  const labels: SchematicComponent[] = [];
  for (const { comp, pin, net } of bindings) {
    const pins = getComponentPins(comp);
    const target = typeof pin === 'number' ? pins[pin] : pins.find((p) => p.id === pin);
    if (!target?.p) {
      throw new Error(`Missing pin ${comp.id}[${pin}] for net ${net}`);
    }
    labelCounter += 1;
    labels.push({
      id: `LBL_${labelCounter}`,
      type: 'NetLabel',
      value: net,
      position: { ...target.p },
    });
  }
  return labels;
}

let wireBusCounter = 0;
function wireBetween(
  id: string,
  compA: SchematicComponent,
  pinA: number | string,
  compB: SchematicComponent,
  pinB: number | string,
  laneY?: number,
): Wire {
  const pinsA = getComponentPins(compA);
  const pinsB = getComponentPins(compB);
  const a = typeof pinA === 'number' ? pinsA[pinA] : pinsA.find((p) => p.id === pinA);
  const b = typeof pinB === 'number' ? pinsB[pinB] : pinsB.find((p) => p.id === pinB);
  if (!a?.p || !b?.p) {
    throw new Error(`Missing pin for wire ${id}: ${compA.id}[${pinA}] -> ${compB.id}[${pinB}]`);
  }
  const escape = (pins: ReturnType<typeof getComponentPins>, pt: { x: number; y: number }) => {
    const pts = pins.filter((p) => p.p).map((p) => p.p!);
    if (pts.length <= 1) return { x: pt.x + 25, y: pt.y + 25 };
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    const dx = pt.x - cx;
    const dy = pt.y - cy;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return { x: pt.x + (dx >= 0 ? 35 : -35), y: pt.y };
    }
    return { x: pt.x, y: pt.y + (dy >= 0 ? 35 : -35) };
  };
  const eA = escape(pinsA, a.p);
  const eB = escape(pinsB, b.p);
  wireBusCounter += 1;
  const yLane = laneY ?? (500 + wireBusCounter * 40);
  return {
    id,
    points: [{ ...a.p }, eA, { x: eA.x, y: yLane }, { x: eB.x, y: yLane }, eB, { ...b.p }],
  };
}

function assertCleanRun(res: StrictSpiceResult, label: string) {
  expect(res.exitCode, `${label} failed with stderr:\n${res.stderr}`).toBe(0);
  expect(res.stderr, `${label} matrix/model warnings:\n${res.stderr}`).not.toMatch(
    /singular matrix|can't find model|Timestep too small|gmin stepping failed|no such function/i,
  );
  expect(res.rows.length, `${label} produced zero rows`).toBeGreaterThan(0);
}

describe('Equipment Audit Batch 1: Core Netlister, Pins & Toggles', () => {
  it('fixes GateBuffer to drive output pin Y instead of ground 0', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 200 } };
    const vin: SchematicComponent = { id: 'V1', type: 'DCSource', value: '5', position: { x: 0, y: 0 } };
    const buf: SchematicComponent = { id: 'U1', type: 'GateBuffer', position: { x: 200, y: 0 } };
    const rLoad: SchematicComponent = { id: 'R1', type: 'Resistor', value: '1k', position: { x: 400, y: 0 } };

    const wires: Wire[] = [
      wireBetween('w1', vin, 0, buf, 0),
      wireBetween('w2', vin, 1, gnd, 0),
      wireBetween('w3', buf, 1, rLoad, 0),
      wireBetween('w4', rLoad, 1, gnd, 0),
    ];
    const comps = [gnd, vin, buf, rLoad];
    const yNode = getSpiceNodeForPoint(getComponentPins(buf)[1].p!, comps, wires);
    expect(yNode).not.toBe('0');

    const netlist = generateNetlist(comps, wires).replace(/^\.tran .+$/m, '.tran 10u 100u');
    const res = await runStrictSpice(netlist);
    assertCleanRun(res, 'GateBuffer HIGH');
    expect(res.rows[res.rows.length - 1][`v(${yNode})`]).toBeCloseTo(5.0, 2);

    const lowNetlist = generateNetlist([gnd, { ...vin, value: '0' }, buf, rLoad], wires).replace(
      /^\.tran .+$/m,
      '.tran 10u 100u',
    );
    const lowRes = await runStrictSpice(lowNetlist);
    assertCleanRun(lowRes, 'GateBuffer LOW');
    expect(lowRes.rows[lowRes.rows.length - 1][`v(${yNode})`]).toBeCloseTo(0.0, 2);
  });

  it('aliases uppercase Palette IC74HC164 to ic_74hc164 pins and HC164_SUB SPICE netlist', async () => {
    const ic: SchematicComponent = { id: 'U1', type: 'IC74HC164', position: { x: 200, y: 200 } };
    const pins = getComponentPins(ic);
    expect(pins).toHaveLength(14);

    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 500 } };
    const vcc: SchematicComponent = { id: 'VCC', type: 'DCSource', value: '5', position: { x: 600, y: 0 } };
    const clk: SchematicComponent = {
      id: 'VCLK',
      type: 'PulseVoltage',
      value: '0 5 10u 1u 1u 20u 50u',
      position: { x: 900, y: 0 },
    };
    const rLoad: SchematicComponent = { id: 'RQ', type: 'Resistor', value: '10k', position: { x: 1200, y: 0 } };
    const labels = connectByLabels([
      { comp: vcc, pin: 1, net: 'GND' },
      { comp: vcc, pin: 0, net: 'VCC' },
      { comp: clk, pin: 1, net: 'GND' },
      { comp: clk, pin: 0, net: 'CLK' },
      { comp: ic, pin: 'GND', net: 'GND' },
      { comp: ic, pin: 'VCC', net: 'VCC' },
      { comp: ic, pin: 'DSA', net: 'VCC' },
      { comp: ic, pin: 'DSB', net: 'VCC' },
      { comp: ic, pin: 'CLR', net: 'VCC' },
      { comp: ic, pin: 'CP', net: 'CLK' },
      { comp: ic, pin: 'Q0', net: 'Q0' },
      { comp: rLoad, pin: 0, net: 'Q0' },
      { comp: rLoad, pin: 1, net: 'GND' },
    ]);
    const comps = [ic, gnd, vcc, clk, rLoad, ...labels];
    const q0Node = getSpiceNodeForPoint(pins.find((p) => p.id === 'Q0')!.p!, comps, []);
    const netlist = generateNetlist(comps, []).replace(/^\.tran .+$/m, '.tran 2u 120u');
    expect(netlist).toContain('HC164_SUB');
    const res = await runStrictSpice(netlist);
    assertCleanRun(res, 'IC74HC164');
    expect(res.rows[res.rows.length - 1][`v(${q0Node})`]).toBeGreaterThan(4.5);
  });

  it('wires SPDTSwitch 3 pins cleanly and toggles COM between NO and NC', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 500 } };
    const vin: SchematicComponent = { id: 'V1', type: 'DCSource', value: '5', position: { x: 0, y: 0 } };
    const swNO: SchematicComponent = { id: 'SW1', type: 'SPDTSwitch', value: 'NO', position: { x: 300, y: 0 } };
    const rNo: SchematicComponent = { id: 'RNO', type: 'Resistor', value: '1k', position: { x: 600, y: 0 } };
    const rNc: SchematicComponent = { id: 'RNC', type: 'Resistor', value: '1k', position: { x: 900, y: 0 } };

    expect(getComponentPins(swNO).map((p) => p.id)).toEqual(['COM', 'NO', 'NC']);
    const labels = connectByLabels([
      { comp: vin, pin: 0, net: 'VIN' },
      { comp: vin, pin: 1, net: 'GND' },
      { comp: swNO, pin: 'COM', net: 'VIN' },
      { comp: swNO, pin: 'NO', net: 'N_NO' },
      { comp: swNO, pin: 'NC', net: 'N_NC' },
      { comp: rNo, pin: 0, net: 'N_NO' },
      { comp: rNo, pin: 1, net: 'GND' },
      { comp: rNc, pin: 0, net: 'N_NC' },
      { comp: rNc, pin: 1, net: 'GND' },
    ]);

    const compsNO = [gnd, vin, swNO, rNo, rNc, ...labels];
    const noNode = getSpiceNodeForPoint(getComponentPins(swNO)[1].p!, compsNO, []);
    const ncNode = getSpiceNodeForPoint(getComponentPins(swNO)[2].p!, compsNO, []);

    const resNO = await runStrictSpice(generateNetlist(compsNO, []).replace(/^\.tran .+$/m, '.tran 10u 100u'));
    assertCleanRun(resNO, 'SPDTSwitch NO');
    expect(resNO.rows[resNO.rows.length - 1][`v(${noNode})`]).toBeGreaterThan(4.9);
    expect(resNO.rows[resNO.rows.length - 1][`v(${ncNode})`]).toBeLessThan(0.01);

    const swNC: SchematicComponent = { ...swNO, value: 'NC', props: { closed: true } };
    const resNC = await runStrictSpice(
      generateNetlist([gnd, vin, swNC, rNo, rNc, ...labels], []).replace(/^\.tran .+$/m, '.tran 10u 100u'),
    );
    assertCleanRun(resNC, 'SPDTSwitch NC');
    expect(resNC.rows[resNC.rows.length - 1][`v(${noNode})`]).toBeLessThan(0.01);
    expect(resNC.rows[resNC.rows.length - 1][`v(${ncNode})`]).toBeGreaterThan(4.9);
  });

  it('models 4-pin Relay with isolated coil sense and energize-controlled SPST contact', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 500 } };
    const vCoil: SchematicComponent = { id: 'VC', type: 'DCSource', value: '5', position: { x: 0, y: 0 } };
    const vLoad: SchematicComponent = { id: 'VL', type: 'DCSource', value: '12', position: { x: 300, y: 0 } };
    const relay: SchematicComponent = { id: 'K1', type: 'Relay', position: { x: 600, y: 0 } };
    const rLoad: SchematicComponent = { id: 'RL', type: 'Resistor', value: '1k', position: { x: 900, y: 0 } };

    const labels = connectByLabels([
      { comp: vCoil, pin: 0, net: 'COIL_P' },
      { comp: vCoil, pin: 1, net: 'GND' },
      { comp: vLoad, pin: 0, net: 'LOAD_P' },
      { comp: vLoad, pin: 1, net: 'GND' },
      { comp: relay, pin: 'P1+', net: 'COIL_P' },
      { comp: relay, pin: 'P1-', net: 'GND' },
      { comp: relay, pin: 'S1+', net: 'LOAD_P' },
      { comp: relay, pin: 'S1-', net: 'OUT' },
      { comp: rLoad, pin: 0, net: 'OUT' },
      { comp: rLoad, pin: 1, net: 'GND' },
    ]);
    const comps = [gnd, vCoil, vLoad, relay, rLoad, ...labels];
    const loadNode = getSpiceNodeForPoint(getComponentPins(rLoad)[0].p!, comps, []);

    const onRes = await runStrictSpice(generateNetlist(comps, []).replace(/^\.tran .+$/m, '.tran 10u 100u'));
    assertCleanRun(onRes, 'Relay ON');
    expect(onRes.rows[onRes.rows.length - 1][`v(${loadNode})`]).toBeGreaterThan(11.9);

    const offComps = [gnd, { ...vCoil, value: '0' }, vLoad, relay, rLoad, ...labels];
    const offRes = await runStrictSpice(generateNetlist(offComps, []).replace(/^\.tran .+$/m, '.tran 10u 100u'));
    assertCleanRun(offRes, 'Relay OFF');
    expect(offRes.rows[offRes.rows.length - 1][`v(${loadNode})`]).toBeLessThan(0.01);
  });

  it('toggles PushButton between Open (1G) and Closed (0.1) states', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 200 } };
    const vin: SchematicComponent = { id: 'V1', type: 'DCSource', value: '5', position: { x: 0, y: 0 } };
    const pbOpen: SchematicComponent = { id: 'PB1', type: 'PushButton', value: '', position: { x: 200, y: 0 } };
    const rLoad: SchematicComponent = { id: 'R1', type: 'Resistor', value: '1k', position: { x: 400, y: 0 } };

    const wires: Wire[] = [
      wireBetween('w1', vin, 0, pbOpen, 0),
      wireBetween('w2', vin, 1, gnd, 0),
      wireBetween('w3', pbOpen, 1, rLoad, 0),
      wireBetween('w4', rLoad, 1, gnd, 0),
    ];
    const outNode = getSpiceNodeForPoint(getComponentPins(rLoad)[0].p!, [gnd, vin, pbOpen, rLoad], wires);

    const openRes = await runStrictSpice(
      generateNetlist([gnd, vin, pbOpen, rLoad], wires).replace(/^\.tran .+$/m, '.tran 10u 100u'),
    );
    assertCleanRun(openRes, 'PushButton OPEN');
    expect(openRes.rows[openRes.rows.length - 1][`v(${outNode})`]).toBeLessThan(0.01);

    const pbClosed: SchematicComponent = { ...pbOpen, value: 'Closed', props: { closed: true } };
    const closedRes = await runStrictSpice(
      generateNetlist([gnd, vin, pbClosed, rLoad], wires).replace(/^\.tran .+$/m, '.tran 10u 100u'),
    );
    assertCleanRun(closedRes, 'PushButton CLOSED');
    expect(closedRes.rows[closedRes.rows.length - 1][`v(${outNode})`]).toBeGreaterThan(4.99);
  });

  it('connects signal across Connector and merges disjoint wires meeting at Junction pins', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 300 } };
    const vin: SchematicComponent = { id: 'V1', type: 'DCSource', value: '5', position: { x: 0, y: 0 } };
    const junc: SchematicComponent = { id: 'J1', type: 'Junction', position: { x: 200, y: 0 } };
    const conn: SchematicComponent = { id: 'CON1', type: 'Connector', position: { x: 400, y: 0 } };
    const rLoad: SchematicComponent = { id: 'R1', type: 'Resistor', value: '1k', position: { x: 600, y: 0 } };

    // Disjoint wires touching Junction pin 0 and pin 2 separately (must merge via Junction)
    const wires: Wire[] = [
      wireBetween('w1', vin, 0, junc, 0),
      wireBetween('w2', vin, 1, gnd, 0),
      wireBetween('w3', junc, 2, conn, 0),
      wireBetween('w4', conn, 1, rLoad, 0),
      wireBetween('w5', rLoad, 1, gnd, 0),
    ];
    const comps = [gnd, vin, junc, conn, rLoad];
    const outNode = getSpiceNodeForPoint(getComponentPins(rLoad)[0].p!, comps, wires);
    const res = await runStrictSpice(generateNetlist(comps, wires).replace(/^\.tran .+$/m, '.tran 10u 100u'));
    assertCleanRun(res, 'Junction+Connector');
    expect(res.rows[res.rows.length - 1][`v(${outNode})`]).toBeGreaterThan(4.99);
  });

  it('emits valid DIAC breakover subcircuit for Palette DIAC', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 200 } };
    const vin: SchematicComponent = { id: 'V1', type: 'DCSource', value: '45', position: { x: 0, y: 0 } };
    const rLim: SchematicComponent = { id: 'R1', type: 'Resistor', value: '1k', position: { x: 200, y: 0 } };
    const diac: SchematicComponent = { id: 'D1', type: 'DIAC', position: { x: 400, y: 0 } };

    const wires: Wire[] = [
      wireBetween('w1', vin, 0, rLim, 0),
      wireBetween('w2', vin, 1, gnd, 0),
      wireBetween('w3', rLim, 1, diac, 0),
      wireBetween('w4', diac, 1, gnd, 0),
    ];
    const comps = [gnd, vin, rLim, diac];
    const diacNode = getSpiceNodeForPoint(getComponentPins(diac)[0].p!, comps, wires);
    const res = await runStrictSpice(generateNetlist(comps, wires).replace(/^\.tran .+$/m, '.tran 10u 100u'));
    assertCleanRun(res, 'Palette DIAC');
    const vDiac = res.rows[res.rows.length - 1][`v(${diacNode})`];
    expect(vDiac).toBeGreaterThan(30);
    expect(vDiac).toBeLessThan(36);
  });

  it('generates bounded AM envelope on AMVoltage instead of diverging 4-arg AM()', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 200 } };
    const am: SchematicComponent = { id: 'V1', type: 'AMVoltage', value: '2Vpk 1kHz', position: { x: 0, y: 0 } };
    const rLoad: SchematicComponent = { id: 'R1', type: 'Resistor', value: '1k', position: { x: 200, y: 0 } };

    const wires: Wire[] = [
      wireBetween('w1', am, 0, rLoad, 0),
      wireBetween('w2', am, 1, gnd, 0),
      wireBetween('w3', rLoad, 1, gnd, 0),
    ];
    const comps = [gnd, am, rLoad];
    const outNode = getSpiceNodeForPoint(getComponentPins(rLoad)[0].p!, comps, wires);
    const res = await runStrictSpice(generateNetlist(comps, wires).replace(/^\.tran .+$/m, '.tran 5u 2m'));
    assertCleanRun(res, 'AMVoltage');
    const vals = res.rows.map((r) => r[`v(${outNode})`]);
    const maxV = Math.max(...vals);
    const minV = Math.min(...vals);
    expect(maxV).toBeGreaterThan(2.5);
    expect(maxV).toBeLessThan(3.2);
    expect(minV).toBeLessThan(-2.5);
    expect(minV).toBeGreaterThan(-3.2);
  });

  it('models LossyTransmissionLine via LTRA O-element with genuine resistive loss', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 500 } };
    const vin: SchematicComponent = { id: 'V1', type: 'DCSource', value: '5', position: { x: 0, y: 0 } };
    const rSrc: SchematicComponent = { id: 'R1', type: 'Resistor', value: '50', position: { x: 300, y: 0 } };
    const tline: SchematicComponent = { id: 'TL1', type: 'LossyTransmissionLine', position: { x: 600, y: 0 } };
    const rLoad: SchematicComponent = { id: 'R2', type: 'Resistor', value: '50', position: { x: 900, y: 0 } };

    const labels = connectByLabels([
      { comp: vin, pin: 0, net: 'VS' },
      { comp: vin, pin: 1, net: 'GND' },
      { comp: rSrc, pin: 0, net: 'VS' },
      { comp: rSrc, pin: 1, net: 'TX_IN' },
      { comp: tline, pin: 0, net: 'TX_IN' },
      { comp: tline, pin: 1, net: 'GND' },
      { comp: tline, pin: 2, net: 'TX_OUT' },
      { comp: tline, pin: 3, net: 'GND' },
      { comp: rLoad, pin: 0, net: 'TX_OUT' },
      { comp: rLoad, pin: 1, net: 'GND' },
    ]);
    const comps = [gnd, vin, rSrc, tline, rLoad, ...labels];
    const outNode = getSpiceNodeForPoint(getComponentPins(rLoad)[0].p!, comps, []);
    const nl = generateNetlist(comps, []).replace(/^\.tran .+$/m, '.tran 2n 100n');
    expect(nl).toContain('LTRA');
    const res = await runStrictSpice(nl);
    assertCleanRun(res, 'LossyTransmissionLine');
    // Steady-state voltage divider with Rline = 2.5 ohm: 5 * 50 / (50 + 2.5 + 50) ≈ 2.439V
    const vOut = res.rows[res.rows.length - 1][`v(${outNode})`];
    expect(vOut).toBeGreaterThan(2.35);
    expect(vOut).toBeLessThan(2.48);
  });

  it('toggles TFlipFlop Q on rising clock edges when T=5V', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 500 } };
    const vT: SchematicComponent = { id: 'VT', type: 'DCSource', value: '5', position: { x: 0, y: 0 } };
    const vClk: SchematicComponent = {
      id: 'VC',
      type: 'PulseVoltage',
      value: '0 5 50u 1u 1u 48u 100u',
      position: { x: 300, y: 0 },
    };
    const tff: SchematicComponent = { id: 'U1', type: 'TFlipFlop', position: { x: 600, y: 0 } };
    const rQ: SchematicComponent = { id: 'RQ', type: 'Resistor', value: '10k', position: { x: 900, y: 0 } };
    const rQB: SchematicComponent = { id: 'RQB', type: 'Resistor', value: '10k', position: { x: 1200, y: 0 } };

    const labels = connectByLabels([
      { comp: vT, pin: 0, net: 'T_IN' },
      { comp: vT, pin: 1, net: 'GND' },
      { comp: vClk, pin: 0, net: 'CLK_IN' },
      { comp: vClk, pin: 1, net: 'GND' },
      { comp: tff, pin: 0, net: 'T_IN' },
      { comp: tff, pin: 1, net: 'CLK_IN' },
      { comp: tff, pin: 2, net: 'Q_OUT' },
      { comp: tff, pin: 3, net: 'QB_OUT' },
      { comp: rQ, pin: 0, net: 'Q_OUT' },
      { comp: rQ, pin: 1, net: 'GND' },
      { comp: rQB, pin: 0, net: 'QB_OUT' },
      { comp: rQB, pin: 1, net: 'GND' },
    ]);
    const comps = [gnd, vT, vClk, tff, rQ, rQB, ...labels];
    const qNode = getSpiceNodeForPoint(getComponentPins(tff)[2].p!, comps, []);
    const qbNode = getSpiceNodeForPoint(getComponentPins(tff)[3].p!, comps, []);
    const res = await runStrictSpice(generateNetlist(comps, []).replace(/^\.tran .+$/m, '.tran 5u 400u'));
    assertCleanRun(res, 'TFlipFlop');

    const sampleAt = (tSec: number, sig: string) => res.rows.find((r) => r.time >= tSec)?.[sig] ?? -1;
    // Before 1st rising edge (<50u): Q=0, Qbar=5; after 1st (90u): Q=5; after 2nd (190u): Q=0; after 3rd (290u): Q=5
    expect(sampleAt(25e-6, `v(${qNode})`)).toBeLessThan(0.5);
    expect(sampleAt(25e-6, `v(${qbNode})`)).toBeGreaterThan(4.5);
    expect(sampleAt(90e-6, `v(${qNode})`)).toBeGreaterThan(4.5);
    expect(sampleAt(190e-6, `v(${qNode})`)).toBeLessThan(0.5);
    expect(sampleAt(290e-6, `v(${qNode})`)).toBeGreaterThan(4.5);
  });

  it.each([
    { type: 'Transformer1P1S_CT' as const, checkCT: true },
    { type: 'Transformer1P2S' as const, checkCT: false },
    { type: 'Transformer2P1S' as const, checkCT: false },
    { type: 'Transformer2P2S' as const, checkCT: false },
  ])('simulates multi-winding $type without singular matrix errors', async ({ type, checkCT }) => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 800 } };
    const vac: SchematicComponent = { id: 'V1', type: 'ACSource', value: '10Vpk 1kHz', position: { x: 0, y: 0 } };
    const xfmr: SchematicComponent = { id: 'X1', type, value: '1:1', position: { x: 400, y: 0 } };
    const rSec: SchematicComponent = { id: 'RS', type: 'Resistor', value: '1k', position: { x: 800, y: 0 } };

    const wires: Wire[] = [
      wireBetween('w1', vac, 0, xfmr, 'P1+', -300),
      wireBetween('w2', vac, 1, gnd, 0, 300),
      wireBetween('w3', xfmr, 'P1-', gnd, 0, 340),
      wireBetween('w4', xfmr, 'S1+', rSec, 0, -340),
      wireBetween('w5', xfmr, checkCT ? 'CT' : 'S1-', gnd, 0, 380),
      wireBetween('w6', rSec, 1, gnd, 0, 420),
    ];
    if (checkCT) {
      // Tie S1- to ground through a load or leave differential; here test CT=0 so S1+ is ~5Vpk
    }
    const comps = [gnd, vac, xfmr, rSec];
    const secNode = getSpiceNodeForPoint(getComponentPins(rSec)[0].p!, comps, wires);
    const res = await runStrictSpice(generateNetlist(comps, wires).replace(/^\.tran .+$/m, '.tran 20u 2m'));
    assertCleanRun(res, type);
    const maxSec = Math.max(...res.rows.map((r) => r[`v(${secNode})`]));
    expect(maxSec).toBeGreaterThan(checkCT ? 4.5 : 9.0);
  });
});

describe('Equipment Audit Batch 2: Subcircuit Convergence & Functional Behavior', () => {
  it('fixes BUF_74HC245 bidirectional 3-state driving without fighting external sources', async () => {
    // A->B when DIR=5V, OE=0V (V(A1)=5V -> V(B1)≈5V, V(A2)=0V -> V(B2)≈0V)
    const nlAB = `* BUF_74HC245 A->B
Vcc vcc 0 DC 5
Vdir dir 0 DC 5
Voe oe 0 DC 0
Va1 a1 0 DC 5
Va2 a2 0 DC 0
R1 b1 0 10k
R2 b2 0 10k
X1 dir oe a1 a2 b1 b2 vcc 0 BUF_74HC245
${SUBCKT_DEFINITIONS.BUF_74HC245}
.tran 1u 10u
.end`;
    const rAB = await runStrictSpice(nlAB);
    assertCleanRun(rAB, 'BUF_74HC245 A->B');
    const lastAB = rAB.rows[rAB.rows.length - 1];
    expect(lastAB['v(b1)']).toBeGreaterThan(4.9);
    expect(lastAB['v(b2)']).toBeLessThan(0.05);

    // B->A when DIR=0V, OE=0V (V(B1)=5V -> V(A1)≈5V)
    const nlBA = `* BUF_74HC245 B->A
Vcc vcc 0 DC 5
Vdir dir 0 DC 0
Voe oe 0 DC 0
Vb1 b1 0 DC 5
Vb2 b2 0 DC 0
R1 a1 0 10k
R2 a2 0 10k
X1 dir oe a1 a2 b1 b2 vcc 0 BUF_74HC245
${SUBCKT_DEFINITIONS.BUF_74HC245}
.tran 1u 10u
.end`;
    const rBA = await runStrictSpice(nlBA);
    assertCleanRun(rBA, 'BUF_74HC245 B->A');
    const lastBA = rBA.rows[rBA.rows.length - 1];
    expect(lastBA['v(a1)']).toBeGreaterThan(4.9);
    expect(lastBA['v(a2)']).toBeLessThan(0.05);
  });

  it('converges HC14_SUB and HC132_SUB Schmitt triggers smoothly across hysteresis ramp', async () => {
    const nl14 = `* HC14_SUB ramp
Vcc vcc 0 DC 5
Va a 0 PWL(0 0 100u 5)
X1 a y vcc 0 HC14_SUB
${SUBCKT_DEFINITIONS.HC14_SUB}
.tran 2u 100u
.end`;
    const r14 = await runStrictSpice(nl14);
    assertCleanRun(r14, 'HC14_SUB');
    expect(r14.rows[0]['v(y)']).toBeGreaterThan(4.8);
    expect(r14.rows[r14.rows.length - 1]['v(y)']).toBeLessThan(0.2);

    const nl132 = `* HC132_SUB ramp
Vcc vcc 0 DC 5
Va a 0 DC 5
Vb b 0 PWL(0 0 100u 5)
X1 a b y vcc 0 HC132_SUB
${SUBCKT_DEFINITIONS.HC132_SUB}
.tran 2u 100u
.end`;
    const r132 = await runStrictSpice(nl132);
    assertCleanRun(r132, 'HC132_SUB');
    expect(r132.rows[0]['v(y)']).toBeGreaterThan(4.8);
    expect(r132.rows[r132.rows.length - 1]['v(y)']).toBeLessThan(0.2);
  });

  it('verifies HC181_SUB AEQB equality comparator and strict zero-warning HC193_SUB', async () => {
    const mk181 = (b0: number) => `* HC181 AEQB
Vcc vcc 0 DC 5
X1 vcc 0 0 0 ${b0 > 2.5 ? 'vcc' : '0'} 0 0 0 vcc f0 f1 f2 f3 aeqb vcc 0 HC181_SUB
${SUBCKT_DEFINITIONS.HC181_SUB}
.tran 1u 5u
.end`;
    const rEq = await runStrictSpice(mk181(5));
    assertCleanRun(rEq, 'HC181 A==B');
    expect(rEq.rows[rEq.rows.length - 1]['v(aeqb)']).toBeGreaterThan(4.8);

    const rNeq = await runStrictSpice(mk181(0));
    assertCleanRun(rNeq, 'HC181 A!=B');
    expect(rNeq.rows[rNeq.rows.length - 1]['v(aeqb)']).toBeLessThan(0.2);

    const r193 = await runStrictSpice(
      `* HC193 strict check
${SUBCKT_DEFINITIONS.DFF_7474}
${SUBCKT_DEFINITIONS.HC193_SUB}
Vcc vcc 0 DC 5
X1 vcc vcc 0 vcc 0 0 0 0 q0 q1 q2 q3 tcu tcd vcc 0 HC193_SUB
.tran 1u 10u
.end`,
    );
    assertCleanRun(r193, 'HC193_SUB strict');
  });

  it('switches IGBT_N, NPN_DARL, PNP_DARL, VARISTOR (+-500V), OPTO_6N137_SUB, and OPTO_4N25_SUB accurately', async () => {
    const nlIgbt = (vg: number) => `* IGBT_N Vg=${vg}
Vcc vcc 0 DC 24
Rc vcc c 100
Vg g 0 DC ${vg}
X1 g c 0 IGBT_N
${SUBCKT_DEFINITIONS.IGBT_N}
.tran 1u 10u
.end`;
    const rIgbtOff = await runStrictSpice(nlIgbt(0));
    assertCleanRun(rIgbtOff, 'IGBT_N OFF');
    expect(rIgbtOff.rows[rIgbtOff.rows.length - 1]['v(c)']).toBeGreaterThan(23.5);

    const rIgbtOn = await runStrictSpice(nlIgbt(12));
    assertCleanRun(rIgbtOn, 'IGBT_N ON');
    expect(rIgbtOn.rows[rIgbtOn.rows.length - 1]['v(c)']).toBeLessThan(2.5);

    const nlVar = (vp: number) => `* VARISTOR V=${vp}
Vs s 0 DC ${vp}
Rs s p1 100
X1 p1 0 VARISTOR
${SUBCKT_DEFINITIONS.VARISTOR}
.tran 1u 10u
.end`;
    const rVarPos = await runStrictSpice(nlVar(500));
    assertCleanRun(rVarPos, 'VARISTOR +500V');
    expect(rVarPos.rows[rVarPos.rows.length - 1]['v(p1)']).toBeLessThan(410);
    expect(rVarPos.rows[rVarPos.rows.length - 1]['v(p1)']).toBeGreaterThan(390);

    const rVarNeg = await runStrictSpice(nlVar(-500));
    assertCleanRun(rVarNeg, 'VARISTOR -500V');
    expect(rVarNeg.rows[rVarNeg.rows.length - 1]['v(p1)']).toBeGreaterThan(-410);
    expect(rVarNeg.rows[rVarNeg.rows.length - 1]['v(p1)']).toBeLessThan(-390);

    const nlNpnDarl = `* NPN_DARL
Vcc vcc 0 DC 10
Rc vcc c 100
Vbb bb 0 DC 5
Rb bb b 1k
X1 b c 0 NPN_DARL
${SUBCKT_DEFINITIONS.NPN_DARL}
.tran 1u 10u
.end`;
    const rNpn = await runStrictSpice(nlNpnDarl);
    assertCleanRun(rNpn, 'NPN_DARL');
    expect(rNpn.rows[rNpn.rows.length - 1]['v(c)']).toBeLessThan(1.8);

    const nlPnpDarl = `* PNP_DARL
Ve e 0 DC 10
Rc c 0 100
Rb b 0 1k
X1 b c e PNP_DARL
${SUBCKT_DEFINITIONS.PNP_DARL}
.tran 1u 10u
.end`;
    const rPnp = await runStrictSpice(nlPnpDarl);
    assertCleanRun(rPnp, 'PNP_DARL');
    expect(rPnp.rows[rPnp.rows.length - 1]['v(c)']).toBeGreaterThan(8.2);

    const nl6n137 = (vled: number) => `* OPTO_6N137 Vled=${vled}
Vled in 0 DC ${vled}
Rled in a 220
Vcc vcc 0 DC 5
Rpu vcc vo 1k
X1 nc1 a 0 nc4 0 vo vcc vcc OPTO_6N137_SUB
${SUBCKT_DEFINITIONS.OPTO_6N137_SUB}
.tran 1u 10u
.end`;
    const r6On = await runStrictSpice(nl6n137(5));
    assertCleanRun(r6On, 'OPTO_6N137 ON');
    expect(r6On.rows[r6On.rows.length - 1]['v(vo)']).toBeLessThan(0.3);
    const r6Off = await runStrictSpice(nl6n137(0));
    assertCleanRun(r6Off, 'OPTO_6N137 OFF');
    expect(r6Off.rows[r6Off.rows.length - 1]['v(vo)']).toBeGreaterThan(4.8);

    const nl4n25 = (vled: number) => `* OPTO_4N25 Vled=${vled}
Vled in 0 DC ${vled}
Rled in a 220
Vcc vcc 0 DC 5
Rc vcc c 1k
X1 a 0 nc 0 c b OPTO_4N25_SUB
${SUBCKT_DEFINITIONS.OPTO_4N25_SUB}
.tran 1u 10u
.end`;
    const r4On = await runStrictSpice(nl4n25(5));
    assertCleanRun(r4On, 'OPTO_4N25 ON');
    expect(r4On.rows[r4On.rows.length - 1]['v(c)']).toBeLessThan(0.4);
    const r4Off = await runStrictSpice(nl4n25(0));
    assertCleanRun(r4Off, 'OPTO_4N25 OFF');
    expect(r4Off.rows[r4Off.rows.length - 1]['v(c)']).toBeGreaterThan(4.8);
  });

  it('eliminates singular matrix warnings on AD620, INA128_SUB, and AD623_SUB with open RG/NC pins', async () => {
    const runInAmp = async (key: 'AD620' | 'INA128_SUB' | 'AD623_SUB', inst: string) => {
      const nl = `* ${key}
Vp vp 0 DC 12
Vm vm 0 DC -12
Vin inp 0 DC 0.5
${inst}
${SUBCKT_DEFINITIONS[key]}
.tran 1u 10u
.end`;
      const res = await runStrictSpice(nl);
      assertCleanRun(res, key);
      expect(res.rows[res.rows.length - 1]['v(out)']).toBeCloseTo(5.0, 1);
    };
    await runInAmp('AD620', 'X1 inp 0 rg1 rg2 0 out vp vm AD620');
    await runInAmp('INA128_SUB', 'X1 rg1 0 inp rg2 vm 0 out vp INA128_SUB');
    await runInAmp('AD623_SUB', 'X1 rg1 0 inp rg2 vm 0 out vp AD623_SUB');
  });

  it.each([
    { key: 'OPA2134_SUB', inst: 'X1 inm 0 out inp2 inm2 o2 vp vm OPA2134_SUB' },
    { key: 'TL082_SUB', inst: 'X1 inm 0 out inp2 inm2 o2 vp vm TL082_SUB' },
    { key: 'LM833_SUB', inst: 'X1 inm 0 out inp2 inm2 o2 vp vm LM833_SUB' },
    { key: 'LF353_SUB', inst: 'X1 inm 0 out inp2 inm2 o2 vp vm LF353_SUB' },
    { key: 'TL084_SUB', inst: 'X1 out inm 0 vp p2 m2 o2 o3 m3 p3 vm p4 m4 o4 TL084_SUB' },
    { key: 'OPAMP_TL064_SUB', inst: 'X1 out inm 0 vp p2 m2 o2 o3 m3 p3 vm p4 m4 o4 OPAMP_TL064_SUB' },
    { key: 'OP07_SUB', inst: 'X1 inm 0 out vp vm OP07_SUB' },
    { key: 'TDA2030_SUB', inst: 'X1 0 inm out vp vm TDA2030_SUB' },
    { key: 'OPAMP_NE5534A_SUB', inst: 'X1 b1 inm 0 vm b2 out vp comp OPAMP_NE5534A_SUB' },
    { key: 'OPAMP_OPA134_SUB', inst: 'X1 n1 inm 0 vm n5 out vp n8 OPAMP_OPA134_SUB' },
    { key: 'OPAMP_OPA627_SUB', inst: 'X1 t1 inm 0 vm t2 out vp nc OPAMP_OPA627_SUB' },
    { key: 'OPAMP_LT1028_SUB', inst: 'X1 t1 inm 0 vm t2 out vp dec OPAMP_LT1028_SUB' },
    { key: 'OPAMP_LM301A_SUB', inst: 'X1 b1 inm 0 vm b2 out vp comp OPAMP_LM301A_SUB' },
    { key: 'OPAMP_LF411_SUB', inst: 'X1 o1 inm 0 vm o2 out vp nc OPAMP_LF411_SUB' },
    { key: 'OPAMP_AD823_SUB', inst: 'X1 out inm 0 vm p2 m2 o2 vp OPAMP_AD823_SUB' },
    { key: 'OPAMP_TL062_SUB', inst: 'X1 out inm 0 vm p2 m2 o2 vp OPAMP_TL062_SUB' },
  ])('simulates textbook inverting G=-10 circuit with open auxiliary pins for $key', async ({ key, inst }) => {
    const nl = `* ${key} G=-10
Vp vp 0 DC 12
Vm vm 0 DC -12
Vin in 0 DC 0.25
R1 in inm 1k
Rf inm out 10k
Rl out 0 10k
${inst}
${SUBCKT_DEFINITIONS[key]}
.tran 1u 50u
.end`;
    const res = await runStrictSpice(nl);
    assertCleanRun(res, key);
    expect(res.rows[res.rows.length - 1]['v(out)']).toBeCloseTo(-2.5, 1);
  });
});

describe('Equipment Audit Batch 3: Pin-Routed Schematic Parity & Un-Shorted ICs', () => {
  it.each(['OpampLM358', 'OpampTL071'] as const)(
    'simulates %s G=-10 inverting amplifier via wire-routed getComponentPins order [IN+, IN-, VCC, VEE, OUT]',
    async (type) => {
      const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 700 } };
      const vp: SchematicComponent = { id: 'VP', type: 'DCSource', value: '12', position: { x: 0, y: 0 } };
      const vm: SchematicComponent = { id: 'VM', type: 'DCSource', value: '12', position: { x: 0, y: 200 } };
      const vin: SchematicComponent = { id: 'VIN', type: 'DCSource', value: '0.25', position: { x: 0, y: 400 } };
      const r1: SchematicComponent = { id: 'R1', type: 'Resistor', value: '1k', position: { x: 300, y: 400 } };
      const rf: SchematicComponent = { id: 'RF', type: 'Resistor', value: '10k', position: { x: 600, y: 200 } };
      const rLoad: SchematicComponent = { id: 'RL', type: 'Resistor', value: '10k', position: { x: 1000, y: 200 } };
      const opamp: SchematicComponent = { id: 'U1', type, value: type.replace('Opamp', ''), position: { x: 600, y: 400 } };

      const labels = connectByLabels([
        { comp: vp, pin: 0, net: 'VCC' },
        { comp: vp, pin: 1, net: 'GND' },
        { comp: vm, pin: 0, net: 'GND' },
        { comp: vm, pin: 1, net: 'VEE' },
        { comp: vin, pin: 0, net: 'IN' },
        { comp: vin, pin: 1, net: 'GND' },
        { comp: r1, pin: 0, net: 'IN' },
        { comp: r1, pin: 1, net: 'INM' },
        { comp: opamp, pin: 'IN+', net: 'GND' },
        { comp: opamp, pin: 'IN-', net: 'INM' },
        { comp: opamp, pin: 'VCC', net: 'VCC' },
        { comp: opamp, pin: 'VEE', net: 'VEE' },
        { comp: opamp, pin: 'OUT', net: 'OUT' },
        { comp: rf, pin: 0, net: 'INM' },
        { comp: rf, pin: 1, net: 'OUT' },
        { comp: rLoad, pin: 0, net: 'OUT' },
        { comp: rLoad, pin: 1, net: 'GND' },
      ]);

      const comps = [gnd, vp, vm, vin, r1, rf, rLoad, opamp, ...labels];
      const outNode = getSpiceNodeForPoint(getComponentPins(opamp).find((p) => p.id === 'OUT')!.p!, comps, []);
      const res = await runStrictSpice(generateNetlist(comps, []).replace(/^\.tran .+$/m, '.tran 1u 50u'));
      assertCleanRun(res, `${type} wire-routed G=-10`);
      expect(res.rows[res.rows.length - 1][`v(${outNode})`]).toBeCloseTo(-2.5, 1);
    },
  );

  it('routes 3-pin Potentiometer and latching ThyristorSCR cleanly via getComponentPins', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 600 } };
    const vcc: SchematicComponent = { id: 'V1', type: 'DCSource', value: '10', position: { x: 0, y: 0 } };
    const pot: SchematicComponent = { id: 'POT1', type: 'Potentiometer', value: '10k', position: { x: 300, y: 0 } };
    const rLoad: SchematicComponent = { id: 'RL1', type: 'Resistor', value: '1Meg', position: { x: 600, y: 0 } };

    const potLabels = connectByLabels([
      { comp: vcc, pin: 0, net: 'VIN' },
      { comp: vcc, pin: 1, net: 'GND' },
      { comp: pot, pin: 0, net: 'VIN' },
      { comp: pot, pin: 1, net: 'GND' },
      { comp: pot, pin: 2, net: 'WIPER' },
      { comp: rLoad, pin: 0, net: 'WIPER' },
      { comp: rLoad, pin: 1, net: 'GND' },
    ]);
    const potComps = [gnd, vcc, pot, rLoad, ...potLabels];
    const wiperNode = getSpiceNodeForPoint(getComponentPins(pot)[2].p!, potComps, []);
    const potRes = await runStrictSpice(generateNetlist(potComps, []).replace(/^\.tran .+$/m, '.tran 10u 50u'));
    assertCleanRun(potRes, 'Potentiometer');
    // 5k || 1Meg loaded 50% divider = 10 * 4975.124 / (5000 + 4975.124) ≈ 4.98753V
    expect(potRes.rows[potRes.rows.length - 1][`v(${wiperNode})`]).toBeCloseTo(4.9875, 3);

    const vAnode: SchematicComponent = { id: 'VA', type: 'DCSource', value: '12', position: { x: 0, y: 200 } };
    const rAnode: SchematicComponent = { id: 'RA', type: 'Resistor', value: '100', position: { x: 300, y: 200 } };
    const vGate: SchematicComponent = { id: 'VG', type: 'PulseVoltage', value: '0 5 20u 1u 1u 20u 200u', position: { x: 0, y: 400 } };
    const rGate: SchematicComponent = { id: 'RG', type: 'Resistor', value: '1k', position: { x: 300, y: 400 } };
    const scr: SchematicComponent = { id: 'SCR1', type: 'ThyristorSCR', position: { x: 600, y: 200 } };

    const scrLabels = connectByLabels([
      { comp: vAnode, pin: 0, net: 'V12' },
      { comp: vAnode, pin: 1, net: 'GND' },
      { comp: rAnode, pin: 0, net: 'V12' },
      { comp: rAnode, pin: 1, net: 'ANODE' },
      { comp: vGate, pin: 0, net: 'GPULSE' },
      { comp: vGate, pin: 1, net: 'GND' },
      { comp: rGate, pin: 0, net: 'GPULSE' },
      { comp: rGate, pin: 1, net: 'GATE' },
      { comp: scr, pin: 'A', net: 'ANODE' },
      { comp: scr, pin: 'K', net: 'GND' },
      { comp: scr, pin: 'G', net: 'GATE' },
    ]);
    const scrComps = [gnd, vAnode, rAnode, vGate, rGate, scr, ...scrLabels];
    const anodeNode = getSpiceNodeForPoint(getComponentPins(scr).find((p) => p.id === 'A')!.p!, scrComps, []);
    const scrRes = await runStrictSpice(generateNetlist(scrComps, []).replace(/^\.tran .+$/m, '.tran 2u 100u'));
    assertCleanRun(scrRes, 'ThyristorSCR latch');
    const sampleScr = (t: number) => scrRes.rows.find((r) => r.time >= t)?.[`v(${anodeNode})`] ?? -1;
    // Initially blocking (~12V), latches ON during gate pulse and holds ON (<2V) at 80us after gate returns to 0V
    expect(sampleScr(10e-6)).toBeGreaterThan(11.0);
    expect(sampleScr(80e-6)).toBeLessThan(2.0);
  });

  it('keeps ic_7474 /CLR separated from GND and ic_l293d VCC1 separated from VCC2 via schematic pins', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 700 } };
    const v5: SchematicComponent = { id: 'V5', type: 'DCSource', value: '5', position: { x: 0, y: 0 } };
    const vClk: SchematicComponent = { id: 'VC', type: 'PulseVoltage', value: '0 5 20u 1u 1u 30u 100u', position: { x: 0, y: 200 } };
    const ff: SchematicComponent = { id: 'U74', type: 'ic_7474', position: { x: 400, y: 200 } };
    const rQ: SchematicComponent = { id: 'RQ', type: 'Resistor', value: '10k', position: { x: 800, y: 200 } };
    const rQB: SchematicComponent = { id: 'RQB', type: 'Resistor', value: '10k', position: { x: 800, y: 400 } };

    const ffLabels = connectByLabels([
      { comp: v5, pin: 0, net: 'VCC' },
      { comp: v5, pin: 1, net: 'GND' },
      { comp: vClk, pin: 0, net: 'CLK' },
      { comp: vClk, pin: 1, net: 'GND' },
      { comp: ff, pin: 'D', net: 'VCC' },
      { comp: ff, pin: 'CLK', net: 'CLK' },
      { comp: ff, pin: 'PRE', net: 'VCC' },
      { comp: ff, pin: 'CLR', net: 'VCC' },
      { comp: ff, pin: 'VCC', net: 'VCC' },
      { comp: ff, pin: 'GND', net: 'GND' },
      { comp: ff, pin: 'Q', net: 'Q' },
      { comp: ff, pin: 'QB', net: 'QB' },
      { comp: rQ, pin: 0, net: 'Q' },
      { comp: rQ, pin: 1, net: 'GND' },
      { comp: rQB, pin: 0, net: 'QB' },
      { comp: rQB, pin: 1, net: 'GND' },
    ]);
    const ffComps = [gnd, v5, vClk, ff, rQ, rQB, ...ffLabels];
    const clrNode = getSpiceNodeForPoint(getComponentPins(ff).find((p) => p.id === 'CLR')!.p!, ffComps, []);
    const gndNode = getSpiceNodeForPoint(getComponentPins(ff).find((p) => p.id === 'GND')!.p!, ffComps, []);
    const qNode = getSpiceNodeForPoint(getComponentPins(ff).find((p) => p.id === 'Q')!.p!, ffComps, []);
    expect(clrNode).not.toBe(gndNode);
    const ffRes = await runStrictSpice(generateNetlist(ffComps, []).replace(/^\.tran .+$/m, '.tran 2u 80u'));
    assertCleanRun(ffRes, 'ic_7474 un-shorted /CLR vs GND');
    expect(ffRes.rows[ffRes.rows.length - 1][`v(${qNode})`]).toBeGreaterThan(4.5);

    // ic_l293d: VCC1=5V, VCC2=12V must remain isolated nets and drive OUT1 > 10V, OUT2 < 1.5V
    const v12: SchematicComponent = { id: 'V12', type: 'DCSource', value: '12', position: { x: 0, y: 400 } };
    const drv: SchematicComponent = { id: 'U293', type: 'ic_l293d', position: { x: 500, y: 300 } };
    const rOut1: SchematicComponent = { id: 'RO1', type: 'Resistor', value: '1k', position: { x: 900, y: 100 } };
    const rOut2: SchematicComponent = { id: 'RO2', type: 'Resistor', value: '1k', position: { x: 900, y: 300 } };
    const drvLabels = connectByLabels([
      { comp: v5, pin: 0, net: 'VCC1' },
      { comp: v5, pin: 1, net: 'GND' },
      { comp: v12, pin: 0, net: 'VCC2' },
      { comp: v12, pin: 1, net: 'GND' },
      { comp: drv, pin: 'EN1', net: 'VCC1' },
      { comp: drv, pin: 'IN1', net: 'VCC1' },
      { comp: drv, pin: 'IN2', net: 'GND' },
      { comp: drv, pin: 'VCC1', net: 'VCC1' },
      { comp: drv, pin: 'VCC2', net: 'VCC2' },
      { comp: drv, pin: 'GND', net: 'GND' },
      { comp: drv, pin: 'OUT1', net: 'OUT1' },
      { comp: drv, pin: 'OUT2', net: 'OUT2' },
      { comp: rOut1, pin: 0, net: 'OUT1' },
      { comp: rOut1, pin: 1, net: 'GND' },
      { comp: rOut2, pin: 0, net: 'OUT2' },
      { comp: rOut2, pin: 1, net: 'GND' },
    ]);
    const drvComps = [gnd, v5, v12, drv, rOut1, rOut2, ...drvLabels];
    const vcc1Node = getSpiceNodeForPoint(getComponentPins(drv).find((p) => p.id === 'VCC1')!.p!, drvComps, []);
    const vcc2Node = getSpiceNodeForPoint(getComponentPins(drv).find((p) => p.id === 'VCC2')!.p!, drvComps, []);
    const o1Node = getSpiceNodeForPoint(getComponentPins(drv).find((p) => p.id === 'OUT1')!.p!, drvComps, []);
    const o2Node = getSpiceNodeForPoint(getComponentPins(drv).find((p) => p.id === 'OUT2')!.p!, drvComps, []);
    expect(vcc1Node).not.toBe(vcc2Node);
    const drvRes = await runStrictSpice(generateNetlist(drvComps, []).replace(/^\.tran .+$/m, '.tran 5u 50u'));
    assertCleanRun(drvRes, 'ic_l293d un-shorted VCC1/VCC2');
    const lastDrv = drvRes.rows[drvRes.rows.length - 1];
    expect(lastDrv[`v(${o1Node})`]).toBeGreaterThan(10.0);
    expect(lastDrv[`v(${o2Node})`]).toBeLessThan(1.5);
  });

  it('routes ic_cd4051 mux channels Y0..Y3 and Z without pin shorts and selects active channel', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 700 } };
    const vcc: SchematicComponent = { id: 'VCC', type: 'DCSource', value: '5', position: { x: 0, y: 0 } };
    const vy0: SchematicComponent = { id: 'VY0', type: 'DCSource', value: '1', position: { x: 0, y: 200 } };
    const vy3: SchematicComponent = { id: 'VY3', type: 'DCSource', value: '4', position: { x: 0, y: 400 } };
    const mux: SchematicComponent = { id: 'U4051', type: 'ic_cd4051', position: { x: 400, y: 200 } };
    const rZ: SchematicComponent = { id: 'RZ', type: 'Resistor', value: '100k', position: { x: 800, y: 200 } };

    // Select channel 3 (A=5V, B=5V, C=0V, INH=0V) -> Z should track Y3 = 4V without shorting to Y0/Y2
    const labels = connectByLabels([
      { comp: vcc, pin: 0, net: 'VCC' },
      { comp: vcc, pin: 1, net: 'GND' },
      { comp: vy0, pin: 0, net: 'CH0' },
      { comp: vy0, pin: 1, net: 'GND' },
      { comp: vy3, pin: 0, net: 'CH3' },
      { comp: vy3, pin: 1, net: 'GND' },
      { comp: mux, pin: 'A', net: 'VCC' },
      { comp: mux, pin: 'B', net: 'VCC' },
      { comp: mux, pin: 'C', net: 'GND' },
      { comp: mux, pin: 'INH', net: 'GND' },
      { comp: mux, pin: 'VDD', net: 'VCC' },
      { comp: mux, pin: 'VSS', net: 'GND' },
      { comp: mux, pin: 'Y0', net: 'CH0' },
      { comp: mux, pin: 'Y3', net: 'CH3' },
      { comp: mux, pin: 'Z', net: 'ZOUT' },
      { comp: rZ, pin: 0, net: 'ZOUT' },
      { comp: rZ, pin: 1, net: 'GND' },
    ]);
    const comps = [gnd, vcc, vy0, vy3, mux, rZ, ...labels];
    const zNode = getSpiceNodeForPoint(getComponentPins(mux).find((p) => p.id === 'Z')!.p!, comps, []);
    const y2Node = getSpiceNodeForPoint(getComponentPins(mux).find((p) => p.id === 'Y2')!.p!, comps, []);
    const y3Node = getSpiceNodeForPoint(getComponentPins(mux).find((p) => p.id === 'Y3')!.p!, comps, []);
    expect(new Set([zNode, y2Node, y3Node]).size).toBe(3);

    const res = await runStrictSpice(generateNetlist(comps, []).replace(/^\.tran .+$/m, '.tran 2u 40u'));
    assertCleanRun(res, 'ic_cd4051 Y3 select');
    expect(res.rows[res.rows.length - 1][`v(${zNode})`]).toBeCloseTo(4.0, 1);
  });

  it('keeps all 10 adjacent outputs isolated on ic_74hc42, ic_cd4028, and ic_lm3914 and verifies ic_74hc192, ic_ad620, ic_lm311, ic_lm386, ic_l298n', async () => {
    const gnd: SchematicComponent = { id: 'G1', type: 'Ground', position: { x: 0, y: 1200 } };
    const v5: SchematicComponent = { id: 'V5', type: 'DCSource', value: '5', position: { x: 0, y: 0 } };

    // 1. ic_74hc42 (active-low decimal decoder, input=1 -> /Y1=0V, all others ~5V)
    const dec42: SchematicComponent = { id: 'U42', type: 'ic_74hc42', position: { x: 400, y: 200 } };
    const dec42Bindings = [
      { comp: v5, pin: 0, net: 'VCC' },
      { comp: v5, pin: 1, net: 'GND' },
      { comp: dec42, pin: 'A', net: 'VCC' },
      { comp: dec42, pin: 'B', net: 'GND' },
      { comp: dec42, pin: 'C', net: 'GND' },
      { comp: dec42, pin: 'D', net: 'GND' },
      { comp: dec42, pin: 'VCC', net: 'VCC' },
      { comp: dec42, pin: 'GND', net: 'GND' },
    ];
    for (let i = 0; i < 10; i++) dec42Bindings.push({ comp: dec42, pin: `Y${i}`, net: `OUT42_${i}` });
    const dec42Comps = [gnd, v5, dec42, ...connectByLabels(dec42Bindings)];
    const dec42Nodes = Array.from({ length: 10 }, (_, i) =>
      getSpiceNodeForPoint(getComponentPins(dec42).find((p) => p.id === `Y${i}`)!.p!, dec42Comps, []),
    );
    expect(new Set(dec42Nodes).size).toBe(10);
    const r42 = await runStrictSpice(generateNetlist(dec42Comps, []).replace(/^\.tran .+$/m, '.tran 2u 20u'));
    assertCleanRun(r42, 'ic_74hc42 10 outputs');
    expect(r42.rows[r42.rows.length - 1][`v(${dec42Nodes[1]})`]).toBeLessThan(0.2);
    expect(r42.rows[r42.rows.length - 1][`v(${dec42Nodes[0]})`]).toBeGreaterThan(4.8);
    expect(r42.rows[r42.rows.length - 1][`v(${dec42Nodes[2]})`]).toBeGreaterThan(4.8);

    // 2. ic_cd4028 (active-high decimal decoder, input=1 -> Y1=5V, others 0V)
    const dec28: SchematicComponent = { id: 'U4028', type: 'ic_cd4028', position: { x: 400, y: 600 } };
    const dec28Bindings = [
      { comp: v5, pin: 0, net: 'VCC' },
      { comp: v5, pin: 1, net: 'GND' },
      { comp: dec28, pin: 'A', net: 'VCC' },
      { comp: dec28, pin: 'B', net: 'GND' },
      { comp: dec28, pin: 'C', net: 'GND' },
      { comp: dec28, pin: 'D', net: 'GND' },
      { comp: dec28, pin: 'VDD', net: 'VCC' },
      { comp: dec28, pin: 'VSS', net: 'GND' },
    ];
    for (let i = 0; i < 10; i++) dec28Bindings.push({ comp: dec28, pin: `Y${i}`, net: `OUT28_${i}` });
    const dec28Comps = [gnd, v5, dec28, ...connectByLabels(dec28Bindings)];
    const dec28Nodes = Array.from({ length: 10 }, (_, i) =>
      getSpiceNodeForPoint(getComponentPins(dec28).find((p) => p.id === `Y${i}`)!.p!, dec28Comps, []),
    );
    expect(new Set(dec28Nodes).size).toBe(10);
    const r28 = await runStrictSpice(generateNetlist(dec28Comps, []).replace(/^\.tran .+$/m, '.tran 2u 20u'));
    assertCleanRun(r28, 'ic_cd4028 10 outputs');
    expect(r28.rows[r28.rows.length - 1][`v(${dec28Nodes[1]})`]).toBeGreaterThan(4.8);
    expect(r28.rows[r28.rows.length - 1][`v(${dec28Nodes[2]})`]).toBeLessThan(0.2);

    // 3. ic_lm3914 (SIG=1.1V, RHI=2V, RLO=0V -> L1..L5 active ~0.2V, L6..L10 off ~5V)
    const vRhi: SchematicComponent = { id: 'VRHI', type: 'DCSource', value: '2', position: { x: 0, y: 200 } };
    const vSig: SchematicComponent = { id: 'VSIG', type: 'DCSource', value: '1.1', position: { x: 0, y: 400 } };
    const lm3914: SchematicComponent = { id: 'U3914', type: 'ic_lm3914', position: { x: 400, y: 900 } };
    const lm39Bindings = [
      { comp: v5, pin: 0, net: 'VCC' },
      { comp: v5, pin: 1, net: 'GND' },
      { comp: vRhi, pin: 0, net: 'RHI' },
      { comp: vRhi, pin: 1, net: 'GND' },
      { comp: vSig, pin: 0, net: 'SIG' },
      { comp: vSig, pin: 1, net: 'GND' },
      { comp: lm3914, pin: 'SIG', net: 'SIG' },
      { comp: lm3914, pin: 'RLO', net: 'GND' },
      { comp: lm3914, pin: 'RHI', net: 'RHI' },
      { comp: lm3914, pin: 'MODE', net: 'VCC' },
      { comp: lm3914, pin: 'VCC', net: 'VCC' },
      { comp: lm3914, pin: 'GND', net: 'GND' },
    ];
    for (let i = 1; i <= 10; i++) lm39Bindings.push({ comp: lm3914, pin: `LED${i}`, net: `L${i}` });
    const lm39Comps = [gnd, v5, vRhi, vSig, lm3914, ...connectByLabels(lm39Bindings)];
    const ledNodes = Array.from({ length: 10 }, (_, i) =>
      getSpiceNodeForPoint(getComponentPins(lm3914).find((p) => p.id === `LED${i + 1}`)!.p!, lm39Comps, []),
    );
    expect(new Set(ledNodes).size).toBe(10);
    const r3914 = await runStrictSpice(generateNetlist(lm39Comps, []).replace(/^\.tran .+$/m, '.tran 2u 20u'));
    assertCleanRun(r3914, 'ic_lm3914 10 LEDs');
    expect(r3914.rows[r3914.rows.length - 1][`v(${ledNodes[4]})`]).toBeLessThan(0.5);
    expect(r3914.rows[r3914.rows.length - 1][`v(${ledNodes[5]})`]).toBeGreaterThan(4.5);

    // 4. ic_74hc192 (TCU and TCD isolated) + ic_lm311 + ic_ad620 + ic_lm386 + ic_l298n
    const vClk: SchematicComponent = { id: 'VCLK', type: 'PulseVoltage', value: '0 5 10u 1u 1u 15u 40u', position: { x: 0, y: 600 } };
    const cnt192: SchematicComponent = { id: 'U192', type: 'ic_74hc192', position: { x: 800, y: 200 } };
    const c192Comps = [
      gnd,
      v5,
      vClk,
      cnt192,
      ...connectByLabels([
        { comp: v5, pin: 0, net: 'VCC' },
        { comp: v5, pin: 1, net: 'GND' },
        { comp: vClk, pin: 0, net: 'CLK' },
        { comp: vClk, pin: 1, net: 'GND' },
        { comp: cnt192, pin: 'CPU', net: 'CLK' },
        { comp: cnt192, pin: 'CPD', net: 'VCC' },
        { comp: cnt192, pin: 'MR', net: 'GND' },
        { comp: cnt192, pin: 'PL', net: 'VCC' },
        { comp: cnt192, pin: 'D0', net: 'GND' },
        { comp: cnt192, pin: 'Q0', net: 'Q0' },
        { comp: cnt192, pin: 'TCU', net: 'TCU' },
        { comp: cnt192, pin: 'TCD', net: 'TCD' },
        { comp: cnt192, pin: 'VCC', net: 'VCC' },
        { comp: cnt192, pin: 'GND', net: 'GND' },
      ]),
    ];
    const tcuNode = getSpiceNodeForPoint(getComponentPins(cnt192).find((p) => p.id === 'TCU')!.p!, c192Comps, []);
    const tcdNode = getSpiceNodeForPoint(getComponentPins(cnt192).find((p) => p.id === 'TCD')!.p!, c192Comps, []);
    expect(tcuNode).not.toBe(tcdNode);
    const r192 = await runStrictSpice(generateNetlist(c192Comps, []).replace(/^\.tran .+$/m, '.tran 2u 100u'));
    assertCleanRun(r192, 'ic_74hc192 TCU/TCD');

    // ic_lm311 open-collector comparator with pull-up on OUT and VEE/GND cleanly separated
    const lm311: SchematicComponent = { id: 'U311', type: 'ic_lm311', position: { x: 800, y: 600 } };
    const rPull: SchematicComponent = { id: 'RP', type: 'Resistor', value: '1k', position: { x: 1000, y: 600 } };
    const c311Comps = [
      gnd,
      v5,
      vRhi,
      vSig,
      lm311,
      rPull,
      ...connectByLabels([
        { comp: v5, pin: 0, net: 'VCC' },
        { comp: v5, pin: 1, net: 'GND' },
        { comp: vRhi, pin: 0, net: 'V2' },
        { comp: vRhi, pin: 1, net: 'GND' },
        { comp: vSig, pin: 0, net: 'V11' },
        { comp: vSig, pin: 1, net: 'GND' },
        { comp: lm311, pin: 'INP', net: 'V2' },
        { comp: lm311, pin: 'INN', net: 'V11' },
        { comp: lm311, pin: 'VCC', net: 'VCC' },
        { comp: lm311, pin: 'VEE', net: 'GND' },
        { comp: lm311, pin: 'GND', net: 'GND' },
        { comp: lm311, pin: 'OUT', net: 'OUT311' },
        { comp: rPull, pin: 0, net: 'VCC' },
        { comp: rPull, pin: 1, net: 'OUT311' },
      ]),
    ];
    const out311 = getSpiceNodeForPoint(getComponentPins(lm311).find((p) => p.id === 'OUT')!.p!, c311Comps, []);
    const r311 = await runStrictSpice(generateNetlist(c311Comps, []).replace(/^\.tran .+$/m, '.tran 2u 20u'));
    assertCleanRun(r311, 'ic_lm311');
    expect(r311.rows[r311.rows.length - 1][`v(${out311})`]).toBeGreaterThan(4.8);

    // ic_ad620 with un-shorted RG1/RG2 vs VCC/VEE
    const vp12: SchematicComponent = { id: 'VP12', type: 'DCSource', value: '12', position: { x: 0, y: 800 } };
    const vm12: SchematicComponent = { id: 'VM12', type: 'DCSource', value: '12', position: { x: 0, y: 1000 } };
    const vin05: SchematicComponent = { id: 'V05', type: 'DCSource', value: '0.5', position: { x: 200, y: 800 } };
    const ad620: SchematicComponent = { id: 'U620', type: 'ic_ad620', position: { x: 1200, y: 400 } };
    const adComps = [
      gnd,
      vp12,
      vm12,
      vin05,
      ad620,
      ...connectByLabels([
        { comp: vp12, pin: 0, net: 'VP12' },
        { comp: vp12, pin: 1, net: 'GND' },
        { comp: vm12, pin: 0, net: 'GND' },
        { comp: vm12, pin: 1, net: 'VM12' },
        { comp: vin05, pin: 0, net: 'VINP' },
        { comp: vin05, pin: 1, net: 'GND' },
        { comp: ad620, pin: 'INP', net: 'VINP' },
        { comp: ad620, pin: 'INM', net: 'GND' },
        { comp: ad620, pin: 'REF', net: 'GND' },
        { comp: ad620, pin: 'VCC', net: 'VP12' },
        { comp: ad620, pin: 'VEE', net: 'VM12' },
        { comp: ad620, pin: 'OUT', net: 'OUT620' },
      ]),
    ];
    const rg1Node = getSpiceNodeForPoint(getComponentPins(ad620).find((p) => p.id === 'RG1')!.p!, adComps, []);
    const vcc620Node = getSpiceNodeForPoint(getComponentPins(ad620).find((p) => p.id === 'VCC')!.p!, adComps, []);
    const out620Node = getSpiceNodeForPoint(getComponentPins(ad620).find((p) => p.id === 'OUT')!.p!, adComps, []);
    expect(rg1Node).not.toBe(vcc620Node);
    const r620 = await runStrictSpice(generateNetlist(adComps, []).replace(/^\.tran .+$/m, '.tran 1u 20u'));
    assertCleanRun(r620, 'ic_ad620 schematic');
    expect(r620.rows[r620.rows.length - 1][`v(${out620Node})`]).toBeCloseTo(5.0, 1);

    // ic_lm386 & ic_l298n sanity via schematic pins
    const lm386: SchematicComponent = { id: 'U386', type: 'ic_lm386', position: { x: 1200, y: 800 } };
    const rSpk: SchematicComponent = { id: 'RSPK', type: 'Resistor', value: '100', position: { x: 1500, y: 800 } };
    const u386Comps = [
      gnd,
      vp12,
      lm386,
      rSpk,
      ...connectByLabels([
        { comp: vp12, pin: 0, net: 'VS' },
        { comp: vp12, pin: 1, net: 'GND' },
        { comp: lm386, pin: 'INP', net: 'GND' },
        { comp: lm386, pin: 'INM', net: 'GND' },
        { comp: lm386, pin: 'VS', net: 'VS' },
        { comp: lm386, pin: 'GND', net: 'GND' },
        { comp: lm386, pin: 'OUT', net: 'OUT386' },
        { comp: rSpk, pin: 0, net: 'OUT386' },
        { comp: rSpk, pin: 1, net: 'GND' },
      ]),
    ];
    const gain386Node = getSpiceNodeForPoint(getComponentPins(lm386).find((p) => p.id === 'GAIN')!.p!, u386Comps, []);
    const gnd386Node = getSpiceNodeForPoint(getComponentPins(lm386).find((p) => p.id === 'GND')!.p!, u386Comps, []);
    const out386Node = getSpiceNodeForPoint(getComponentPins(lm386).find((p) => p.id === 'OUT')!.p!, u386Comps, []);
    expect(gain386Node).not.toBe(gnd386Node);
    const r386 = await runStrictSpice(generateNetlist(u386Comps, []).replace(/^\.tran .+$/m, '.tran 2u 20u'));
    assertCleanRun(r386, 'ic_lm386 schematic');
    expect(r386.rows[r386.rows.length - 1][`v(${out386Node})`]).toBeCloseTo(6.0, 1);

    const l298: SchematicComponent = { id: 'U298', type: 'ic_l298n', position: { x: 1200, y: 1200 } };
    const u298Comps = [
      gnd,
      v5,
      vp12,
      l298,
      ...connectByLabels([
        { comp: v5, pin: 0, net: 'VCC5' },
        { comp: v5, pin: 1, net: 'GND' },
        { comp: vp12, pin: 0, net: 'VS12' },
        { comp: vp12, pin: 1, net: 'GND' },
        { comp: l298, pin: 'IN1', net: 'VCC5' },
        { comp: l298, pin: 'IN2', net: 'GND' },
        { comp: l298, pin: 'ENA', net: 'VCC5' },
        { comp: l298, pin: 'VCC', net: 'VS12' },
        { comp: l298, pin: 'VSS', net: 'VCC5' },
        { comp: l298, pin: 'GND', net: 'GND' },
        { comp: l298, pin: 'OUT1', net: 'O1' },
      ]),
    ];
    const o1Node298 = getSpiceNodeForPoint(getComponentPins(l298).find((p) => p.id === 'OUT1')!.p!, u298Comps, []);
    const r298 = await runStrictSpice(generateNetlist(u298Comps, []).replace(/^\.tran .+$/m, '.tran 2u 20u'));
    assertCleanRun(r298, 'ic_l298n schematic');
    expect(r298.rows[r298.rows.length - 1][`v(${o1Node298})`]).toBeGreaterThan(10.5);
  });
});
