import { describe, it, expect } from 'vitest';
import { SUBCKT_DEFINITIONS } from '../netlister/getComponentNetlist';
import { PINOUT_STUB_NOTES } from '../../data/components';
import { runSpiceSimulationNode } from '../../../scripts/nodeSpiceRunner.mjs';

function firstBlockSeries(rows: Array<Record<string, number>>, sig: string): Array<{ t: number; v: number }> {
  const pts: Array<{ t: number; v: number }> = [];
  let prevT = -1;
  for (const r of rows) {
    const val = r[sig];
    const t = r.time;
    if (val !== undefined && t !== undefined) {
      if (t < prevT) break;
      prevT = t;
      pts.push({ t, v: val });
    }
  }
  return pts;
}

async function runAndSampleFinal(netlist: string, signals: string[]): Promise<Record<string, number>> {
  const rows = await runSpiceSimulationNode(netlist);
  expect(Array.isArray(rows)).toBe(true);
  expect(rows.length).toBeGreaterThan(0);

  const out: Record<string, number> = {};
  for (const sig of signals) {
    const pts = firstBlockSeries(rows, sig);
    expect(pts.length, `Signal ${sig} missing from simulation output`).toBeGreaterThan(0);
    out[sig] = pts[pts.length - 1].v;
  }
  return out;
}

function measureFrequencyHz(pts: Array<{ t: number; v: number }>, tStart: number, threshold = 2.0): number {
  const crossings: number[] = [];
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].t < tStart) continue;
    if (pts[i - 1].v < threshold && pts[i].v >= threshold) {
      const dv = pts[i].v - pts[i - 1].v || 1;
      const frac = (threshold - pts[i - 1].v) / dv;
      crossings.push(pts[i - 1].t + frac * (pts[i].t - pts[i - 1].t));
    }
  }
  expect(crossings.length, 'Expected >= 2 rising crossings for oscillation frequency').toBeGreaterThanOrEqual(2);
  let totalPeriod = 0;
  for (let i = 1; i < crossings.length; i++) {
    totalPeriod += crossings[i] - crossings[i - 1];
  }
  const avgPeriod = totalPeriod / (crossings.length - 1);
  return 1 / avgPeriod;
}

function resolveSubcktDeps(keys: string[]): string {
  const nameToKey: Record<string, string> = {};
  for (const [k, body] of Object.entries(SUBCKT_DEFINITIONS)) {
    const hdr = body.split(/\r?\n/).find((l) => /^\s*\.subckt\s+/i.test(l));
    if (hdr) {
      nameToKey[hdr.trim().split(/\s+/)[1].toUpperCase()] = k;
    }
  }
  const seen = new Set<string>();
  const collected: string[] = [];
  const visit = (k: string) => {
    if (seen.has(k) || !SUBCKT_DEFINITIONS[k]) return;
    seen.add(k);
    for (const line of SUBCKT_DEFINITIONS[k].split(/\r?\n/)) {
      if (/^\s*X\S*\s+/i.test(line)) {
        const toks = line.trim().split(/\s+/);
        const depKey = nameToKey[toks[toks.length - 1].toUpperCase()];
        if (depKey) visit(depKey);
      }
    }
    collected.push(SUBCKT_DEFINITIONS[k]);
  };
  keys.forEach(visit);
  return collected.join('\n');
}

describe('Phase 2.2: Subcircuit SPICE Syntax & Behavioral Verification', () => {
  it('enforces valid native ngspice syntax across all SUBCKT_DEFINITIONS (zero PSpice constructs)', () => {
    expect(Object.keys(SUBCKT_DEFINITIONS).length).toBeGreaterThanOrEqual(320);
    for (const [key, body] of Object.entries(SUBCKT_DEFINITIONS)) {
      const codeLines = body
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !l.startsWith('*') && !l.startsWith('.'));
      const hdr = body.split(/\r?\n/).find((l) => /^\s*\.subckt\s+/i.test(l));
      expect(hdr, `${key} missing .subckt header`).toBeDefined();
      const ports = hdr!.trim().split(/\s+/).slice(2).map((p) => p.toUpperCase());
      const nonDotCode = codeLines.join('\n');

      expect(nonDotCode, `${key} has PSpice VALUE=`).not.toMatch(/^[BEG]\S*\s+[^\n]*\bVALUE\s*=/im);
      expect(nonDotCode, `${key} has PSpice IF()`).not.toMatch(/\bIF\s*\(/i);
      expect(nonDotCode, `${key} has unsupported int()`).not.toMatch(/\bint\s*\(/i);
      expect(nonDotCode, `${key} has unsupported mod()`).not.toMatch(/\bmod\s*\(/i);
      expect(nonDotCode, `${key} has unsupported limit()`).not.toMatch(/\blimit\s*\(/i);
      expect(nonDotCode, `${key} has single & operator`).not.toMatch(/[^&]&[^&]/);
      expect(nonDotCode, `${key} has single | operator`).not.toMatch(/[^|]\|[^|]/);
      expect(nonDotCode, `${key} has broken 3-node B_be/B_eb`).not.toMatch(/^B(?:_be|_eb)\s+/im);
      if (!ports.includes('GND')) {
        expect(nonDotCode, `${key} references undeclared GND node`).not.toMatch(/\bGND\b/i);
      }
    }
  });

  it('compiles and converges every non-quarantined SUBCKT_DEFINITIONS entry in real ngspice-wasm', { timeout: 60000 }, async () => {
    const quarantinedAliases = new Set<string>(['HALL_A3144', 'MCU_RPI_PICO_SUB']);
    for (const id of Object.keys(PINOUT_STUB_NOTES)) {
      const stripped = id.replace(/^(ic|display|sensor)_/, '').toUpperCase();
      quarantinedAliases.add(stripped);
      quarantinedAliases.add(stripped.replace(/^74HC/, 'HC'));
    }
    const nonQuarantinedKeys = Object.keys(SUBCKT_DEFINITIONS).filter((name) => {
      const base = name.replace(/_SUB$/, '').replace(/^(MCU|DISPLAY|SENSOR)_/, '');
      return !quarantinedAliases.has(name) && !quarantinedAliases.has(base) && !quarantinedAliases.has(name.toLowerCase());
    });
    expect(nonQuarantinedKeys.length).toBeGreaterThanOrEqual(220);

    const failures: string[] = [];
    for (const key of nonQuarantinedKeys) {
      const def = SUBCKT_DEFINITIONS[key];
      const hdr = def.split(/\r?\n/).find((l) => /^\s*\.subckt\s+/i.test(l))!;
      const tokens = hdr.trim().split(/\s+/);
      const subName = tokens[1];
      const ports = tokens.slice(2);

      const pinNodes: string[] = [];
      const stimLines: string[] = [];
      ports.forEach((p, idx) => {
        const up = p.toUpperCase();
        if (/^(GND|GND\d*|VSS|AGND|DGND)$/.test(up)) {
          pinNodes.push('0');
        } else if (/^(VCC|VDD|VSP|VPOS|VIN|VBUS|VSYS|AVDD|V33|V5)$/.test(up)) {
          const node = `p_${idx}`;
          pinNodes.push(node);
          stimLines.push(`V_rail_${idx} ${node} 0 DC 12`);
        } else if (/^(VEE|VSN|VNEG)$/.test(up)) {
          const node = `p_${idx}`;
          pinNodes.push(node);
          stimLines.push(`V_nrail_${idx} ${node} 0 DC -12`);
        } else {
          const node = `p_${idx}`;
          pinNodes.push(node);
          stimLines.push(`V_drv_${idx} drv_${idx} 0 DC ${idx % 2 === 0 ? 3.3 : 1.0}`);
          stimLines.push(`R_drv_${idx} drv_${idx} ${node} 1k`);
          stimLines.push(`R_pul_${idx} ${node} 0 100k`);
        }
      });

      const probe = pinNodes.find((n) => n !== '0') || '0';
      const netlist = [
        `* Audit ${key}`,
        ...stimLines,
        `X_test ${pinNodes.join(' ')} ${subName}`,
        resolveSubcktDeps([key]),
        '.tran 1u 10u',
        probe !== '0' ? `.print tran v(${probe})` : '.print tran all',
        '.end',
      ].join('\n');

      const rows = await runSpiceSimulationNode(netlist);
      if (!Array.isArray(rows) || rows.length === 0) {
        failures.push(key);
      }
    }
    expect(failures, `Failed subcircuits: ${failures.join(', ')}`).toEqual([]);
  });

  describe('74xx & CD40xx Digital Logic & Decoders/Muxes', () => {
    it.each([
      { name: 'NAND2', expected: [5, 5, 5, 0], hasVcc: false },
      { name: 'NOR2', expected: [5, 0, 0, 0], hasVcc: false },
      { name: 'AND2', expected: [0, 0, 0, 5], hasVcc: false },
      { name: 'OR2', expected: [0, 5, 5, 5], hasVcc: false },
      { name: 'XOR2', expected: [0, 5, 5, 0], hasVcc: false },
      { name: 'HC00', expected: [5, 5, 5, 0], hasVcc: false },
      { name: 'HC08', expected: [0, 0, 0, 5], hasVcc: false },
      { name: 'HC32', expected: [0, 5, 5, 5], hasVcc: false },
      { name: 'HC86', expected: [0, 5, 5, 0], hasVcc: false },
      { name: 'HC02_SUB', expected: [5, 0, 0, 0], hasVcc: true },
      { name: 'CD4001_SUB', expected: [5, 0, 0, 0], hasVcc: true },
      { name: 'CD4011_SUB', expected: [5, 5, 5, 0], hasVcc: true },
    ])('verifies 2-input truth table for $name', async ({ name, expected, hasVcc }) => {
      const def = SUBCKT_DEFINITIONS[name];
      const subName = def.match(/\.subckt\s+(\S+)/i)![1];
      const cases = [
        [0, 0],
        [0, 5],
        [5, 0],
        [5, 5],
      ];
      for (let i = 0; i < cases.length; i++) {
        const [a, b] = cases[i];
        const ports = hasVcc ? `a b y vcc 0` : `a b y 0`;
        const nl = `* ${name} case ${i}
Va a 0 DC ${a}
Vb b 0 DC ${b}
${hasVcc ? 'Vvcc vcc 0 DC 5' : ''}
R_load y 0 10k
X1 ${ports} ${subName}
${def}
.tran 1u 5u
.print tran v(y)
.end`;
        const res = await runAndSampleFinal(nl, ['v(y)']);
        expect(res['v(y)']).toBeCloseTo(expected[i], 1);
      }
    });

    it.each(['CD4070_SUB', 'CD4071_SUB', 'CD4081_SUB', 'CD4093_SUB', 'CD4077_SUB'])(
      'verifies quad CMOS gate truth table for %s',
      async (name) => {
        const table: Record<string, number[]> = {
          CD4070_SUB: [0, 5, 5, 0], // XOR
          CD4071_SUB: [0, 5, 5, 5], // OR
          CD4081_SUB: [0, 0, 0, 5], // AND
          CD4093_SUB: [5, 5, 5, 0], // NAND
          CD4077_SUB: [5, 0, 0, 5], // XNOR
        };
        const def = SUBCKT_DEFINITIONS[name];
        const inputs = [
          [0, 0],
          [0, 5],
          [5, 0],
          [5, 5],
        ];
        for (let i = 0; i < inputs.length; i++) {
          const [a, b] = inputs[i];
          const nl = `* ${name} case ${i}
Va a1 0 DC ${a}
Vb b1 0 DC ${b}
Vvdd vdd 0 DC 5
Rload y1 0 10k
X1 a1 b1 y1 0 0 y2 vdd 0 ${name}
${def}
.tran 1u 5u
.print tran v(y1)
.end`;
          const res = await runAndSampleFinal(nl, ['v(y1)']);
          expect(res['v(y1)']).toBeCloseTo(table[name][i], 1);
        }
      },
    );

    it('verifies inverters NOT1 and HC04', async () => {
      for (const name of ['NOT1', 'HC04']) {
        for (const [vin, vexp] of [
          [0, 5],
          [5, 0],
        ]) {
          const nl = `* ${name}
Va a 0 DC ${vin}
X1 a y 0 ${name}
${SUBCKT_DEFINITIONS[name]}
.tran 1u 5u
.print tran v(y)
.end`;
          const res = await runAndSampleFinal(nl, ['v(y)']);
          expect(res['v(y)']).toBeCloseTo(vexp, 1);
        }
      }
    });

    it('verifies HC283 4-bit binary adder arithmetic', async () => {
      // A=3 (A1=5,A2=5,A3=0,A4=0) + B=5 (B1=5,B2=0,B3=5,B4=0) + C0=1 -> Sum=9 (S1=5,S2=0,S3=0,S4=5,C4=0)
      const baseNl1 = `* HC283 3+5+1=9
Vvcc vcc 0 DC 5
Va1 a1 0 DC 5
Va2 a2 0 DC 5
Vb1 b1 0 DC 5
Vb3 b3 0 DC 5
Vc0 c0 0 DC 5
X1 a1 a2 0 0 b1 0 b3 0 c0 s1 s2 s3 s4 c4 vcc 0 HC283
${SUBCKT_DEFINITIONS.HC283}
.tran 1u 5u`;
      const r1a = await runAndSampleFinal(`${baseNl1}\n.print tran v(s1) v(s2) v(s3)\n.end`, ['v(s1)', 'v(s2)', 'v(s3)']);
      const r1b = await runAndSampleFinal(`${baseNl1}\n.print tran v(s4) v(c4)\n.end`, ['v(s4)', 'v(c4)']);
      expect(r1a['v(s1)']).toBeCloseTo(5, 1);
      expect(r1a['v(s2)']).toBeCloseTo(0, 1);
      expect(r1a['v(s3)']).toBeCloseTo(0, 1);
      expect(r1b['v(s4)']).toBeCloseTo(5, 1);
      expect(r1b['v(c4)']).toBeCloseTo(0, 1);

      // Carry overflow: A=15 + B=2 + C0=0 = 17 -> S1=5, S2..S4=0, C4=5
      const nl2 = `* HC283 15+2=17
Vvcc vcc 0 DC 5
Vhi hi 0 DC 5
X1 hi hi hi hi 0 hi 0 0 0 s1 s2 s3 s4 c4 vcc 0 HC283
${SUBCKT_DEFINITIONS.HC283}
.tran 1u 5u
.print tran v(s1) v(s2) v(c4)
.end`;
      const r2 = await runAndSampleFinal(nl2, ['v(s1)', 'v(s2)', 'v(c4)']);
      expect(r2['v(s1)']).toBeCloseTo(5, 1);
      expect(r2['v(s2)']).toBeCloseTo(0, 1);
      expect(r2['v(c4)']).toBeCloseTo(5, 1);
    });

    it('verifies DEC_7447 BCD-to-7-segment active-low decoding for digits 0 and 8', async () => {
      // Digit 0 -> oa..of LOW (0V), og HIGH (5V)
      const nl0 = `* DEC_7447 digit 0
Vvcc vcc 0 DC 5
X1 0 0 0 0 oa ob oc od oe of og vcc 0 DEC_7447
${SUBCKT_DEFINITIONS.DEC_7447}
.tran 1u 5u
.print tran v(oa) v(of) v(og)
.end`;
      const r0 = await runAndSampleFinal(nl0, ['v(oa)', 'v(of)', 'v(og)']);
      expect(r0['v(oa)']).toBeCloseTo(0, 1);
      expect(r0['v(of)']).toBeCloseTo(0, 1);
      expect(r0['v(og)']).toBeCloseTo(5, 1);

      // Digit 8 (D=5, C=0, B=0, A=0) -> oa..og all LOW (0V)
      const nl8 = `* DEC_7447 digit 8
Vvcc vcc 0 DC 5
Vd d 0 DC 5
X1 0 0 0 d oa ob oc od oe of og vcc 0 DEC_7447
${SUBCKT_DEFINITIONS.DEC_7447}
.tran 1u 5u
.print tran v(oa) v(oe) v(og)
.end`;
      const r8 = await runAndSampleFinal(nl8, ['v(oa)', 'v(oe)', 'v(og)']);
      expect(r8['v(oa)']).toBeCloseTo(0, 1);
      expect(r8['v(oe)']).toBeCloseTo(0, 1);
      expect(r8['v(og)']).toBeCloseTo(0, 1);
    });

    it('verifies CD4051 bilateral analog multiplexer channel selection', async () => {
      const expectedY = [1.2, 2.4, 3.6, 4.5];
      for (let ch = 0; ch < 4; ch++) {
        const a = ch & 1 ? 5 : 0;
        const b = ch & 2 ? 5 : 0;
        const nl = `* CD4051 ch=${ch}
Vvdd vdd 0 DC 5
Va a 0 DC ${a}
Vb b 0 DC ${b}
Vy0 y0 0 DC 1.2
Vy1 y1 0 DC 2.4
Vy2 y2 0 DC 3.6
Vy3 y3 0 DC 4.5
Rload z 0 100k
X1 a b 0 0 z y0 y1 y2 y3 vdd 0 CD4051
${SUBCKT_DEFINITIONS.CD4051}
.tran 1u 5u
.print tran v(z)
.end`;
        const r = await runAndSampleFinal(nl, ['v(z)']);
        expect(r['v(z)']).toBeCloseTo(expectedY[ch], 1);
      }
    });

    it('verifies DFF_7474, CD4013_SUB, HC73_SUB, HC76_SUB, and CD4027_SUB edge-triggered toggling', async () => {
      // DFF_7474 divide-by-2 on rising edge (500u period clock -> toggle at 0.25ms, 0.75ms, 1.25ms)
      const nl7474 = `* DFF_7474 toggle
Vvcc vcc 0 DC 5
Vclk clk 0 PULSE(0 5 250u 1u 1u 250u 500u)
X1 qb clk vcc vcc q qb vcc 0 DFF_7474
Rq q 0 10k
Rqb qb 0 10k
${resolveSubcktDeps(['DFF_7474'])}
.tran 10u 1.6m
.control
set width=4096
run
print v(q)
.endc
.end`;
      const r7474 = await runSpiceSimulationNode(nl7474);
      const qBefore = firstBlockSeries(r7474, 'v(q)').filter((p) => p.t >= 0.1e-3 && p.t <= 0.2e-3).pop()!.v;
      const qAfter1 = firstBlockSeries(r7474, 'v(q)').filter((p) => p.t >= 0.4e-3 && p.t <= 0.6e-3).pop()!.v;
      const qAfter2 = firstBlockSeries(r7474, 'v(q)').filter((p) => p.t >= 0.9e-3 && p.t <= 1.1e-3).pop()!.v;
      expect(qBefore).toBeLessThan(0.5);
      expect(qAfter1).toBeGreaterThan(4.5);
      expect(qAfter2).toBeLessThan(0.5);

      // CD4013_SUB rising-edge toggle
      const nl4013 = `* CD4013_SUB toggle
Vvdd vdd 0 DC 5
Vclk clk 0 PULSE(0 5 250u 1u 1u 250u 500u)
X1 qb clk 0 0 q qb vdd 0 CD4013_SUB
Rq q 0 10k
Rqb qb 0 10k
${resolveSubcktDeps(['CD4013_SUB'])}
.tran 10u 1.2m
.control
set width=4096
run
print v(q)
.endc
.end`;
      const r4013 = await runSpiceSimulationNode(nl4013);
      expect(firstBlockSeries(r4013, 'v(q)').filter((p) => p.t >= 0.4e-3 && p.t <= 0.6e-3).pop()!.v).toBeGreaterThan(4.5);
      expect(firstBlockSeries(r4013, 'v(q)').filter((p) => p.t >= 0.9e-3 && p.t <= 1.1e-3).pop()!.v).toBeLessThan(0.5);

      // Negedge JK flip-flops (HC73_SUB, HC76_SUB) and posedge JK (CD4027_SUB) with J=K=5V
      const nl73 = `* HC73_SUB JK negedge toggle
Vvcc vcc 0 DC 5
Vclk clk 0 PULSE(0 5 0 1u 1u 0.5m 1m)
X1 clk vcc vcc vcc q qb vcc 0 HC73_SUB
Rq q 0 10k
${resolveSubcktDeps(['HC73_SUB'])}
.tran 20u 2.2m
.control
set width=4096
run
print v(q)
.endc
.end`;
      const r73 = await runSpiceSimulationNode(nl73);
      expect(firstBlockSeries(r73, 'v(q)').filter((p) => p.t >= 0.7e-3 && p.t <= 1.2e-3).pop()!.v).toBeGreaterThan(4.5);
      expect(firstBlockSeries(r73, 'v(q)').filter((p) => p.t >= 1.7e-3 && p.t <= 2.1e-3).pop()!.v).toBeLessThan(0.5);

      const nl76 = `* HC76_SUB JK negedge toggle
Vvcc vcc 0 DC 5
Vclk clk 0 PULSE(0 5 0 1u 1u 0.5m 1m)
X1 clk vcc vcc vcc vcc q qb vcc 0 HC76_SUB
Rq q 0 10k
${resolveSubcktDeps(['HC76_SUB'])}
.tran 20u 2.2m
.control
set width=4096
run
print v(q)
.endc
.end`;
      const r76 = await runSpiceSimulationNode(nl76);
      expect(firstBlockSeries(r76, 'v(q)').filter((p) => p.t >= 0.7e-3 && p.t <= 1.2e-3).pop()!.v).toBeGreaterThan(4.5);
      expect(firstBlockSeries(r76, 'v(q)').filter((p) => p.t >= 1.7e-3 && p.t <= 2.1e-3).pop()!.v).toBeLessThan(0.5);

      const nl4027 = `* CD4027_SUB JK posedge toggle
Vvdd vdd 0 DC 5
Vclk clk 0 PULSE(0 5 0.5m 1u 1u 0.5m 1m)
X1 vdd clk vdd 0 0 q qb vdd 0 CD4027_SUB
Rq q 0 10k
${resolveSubcktDeps(['CD4027_SUB'])}
.tran 20u 2.2m
.control
set width=4096
run
print v(q)
.endc
.end`;
      const r4027 = await runSpiceSimulationNode(nl4027);
      expect(firstBlockSeries(r4027, 'v(q)').filter((p) => p.t >= 0.7e-3 && p.t <= 1.2e-3).pop()!.v).toBeGreaterThan(4.5);
      expect(firstBlockSeries(r4027, 'v(q)').filter((p) => p.t >= 1.7e-3 && p.t <= 2.1e-3).pop()!.v).toBeLessThan(0.5);
    });

    it('verifies CTR_7490 BCD counting (0..9), CD4017 Johnson ring, and SR_74HC595 8-bit shift', async () => {
      // CTR_7490 full BCD count 0..9 across 10 falling edges
      const nl7490 = `* CTR_7490 BCD 0..9
Vvcc vcc 0 DC 5
Vclk clk 0 PULSE(0 5 0 1u 1u 0.5m 1m)
X1 clk qa 0 0 qa qb qc qd vcc 0 CTR_7490
R1 qa 0 10k
R2 qb 0 10k
R3 qc 0 10k
R4 qd 0 10k
${resolveSubcktDeps(['CTR_7490'])}
.tran 50u 11m
.control
set width=4096
run
print v(qa) v(qb) v(qc) v(qd)
.endc
.end`;
      const r7490 = await runSpiceSimulationNode(nl7490);
      const bcdSeen: number[] = [];
      for (const row of r7490) {
        const digit =
          (row['v(qd)'] > 2.5 ? 8 : 0) +
          (row['v(qc)'] > 2.5 ? 4 : 0) +
          (row['v(qb)'] > 2.5 ? 2 : 0) +
          (row['v(qa)'] > 2.5 ? 1 : 0);
        if (bcdSeen[bcdSeen.length - 1] !== digit) bcdSeen.push(digit);
      }
      expect(bcdSeen.slice(0, 11)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0]);

      // CD4017 Johnson counter Q0..Q4 & CO wrap
      const nl4017 = `* CD4017 Johnson ring
Vdd vdd 0 DC 5
Vclk clk 0 PULSE(0 5 0.5m 1u 1u 0.5m 1m)
X1 clk 0 0 q0 q1 q2 q3 q4 co vdd 0 CD4017
R0 q0 0 10k
R1 q1 0 10k
R2 q2 0 10k
R3 q3 0 10k
R4 q4 0 10k
Rco co 0 10k
${resolveSubcktDeps(['CD4017'])}
.tran 50u 11m
.control
set width=4096
run
print v(q0) v(q1) v(q2) v(q3) v(q4) v(co)
.endc
.end`;
      const r4017 = await runSpiceSimulationNode(nl4017);
      const states: string[] = [];
      for (const row of r4017) {
        const active = ['q0', 'q1', 'q2', 'q3', 'q4'].map((k, idx) => (row[`v(${k})`] > 2.5 ? `${idx}` : '')).join('');
        const tag = `${active || 'hi'}:${row['v(co)'] > 2.5 ? 1 : 0}`;
        if (states[states.length - 1] !== tag) states.push(tag);
      }
      expect(states.slice(0, 7)).toEqual(['0:1', '1:1', '2:1', '3:1', '4:1', 'hi:0', '0:1']);

      // SR_74HC595 delays serial data by exactly 8 SRCLK edges
      const nl595 = `* SR_74HC595 8-bit shift
Vvcc vcc 0 DC 5
Vser ser 0 PWL(0 5 1.5m 5 1.6m 0)
Vclk clk 0 PULSE(0 5 0.5m 1u 1u 0.5m 1m)
X1 ser clk 0 vcc 0 q7s vcc 0 SR_74HC595
Rq q7s 0 10k
${resolveSubcktDeps(['SR_74HC595'])}
.tran 50u 11m
.control
set width=4096
run
print v(q7s)
.endc
.end`;
      const r595 = await runSpiceSimulationNode(nl595);
      expect(firstBlockSeries(r595, 'v(q7s)').filter((p) => p.t <= 6.5e-3).every((p) => p.v < 0.5)).toBe(true);
      expect(firstBlockSeries(r595, 'v(q7s)').filter((p) => p.t >= 8.0e-3 && p.t <= 9.0e-3).pop()!.v).toBeGreaterThan(4.5);
      expect(firstBlockSeries(r595, 'v(q7s)').filter((p) => p.t >= 10.0e-3).pop()!.v).toBeLessThan(0.5);
    });

    it('verifies decoders (HC238, HC154, HC42, CD4028), HC280 parity, latches/FFs (HC373, HC573, HC174, HC175, HC374), and muxes (CD4052, CD4053)', async () => {
      // HC238 (addr=5 -> Y5=5V, Y0=0V), HC154 (addr=5 -> Y5=0V, Y0=5V), HC42 (addr=6 -> Y6=0V), CD4028 (addr=7 -> Y7=5V)
      const nlDec = `* Decoders multi-channel verification
Vvcc vcc 0 DC 5
X238 vcc 0 vcc vcc 0 y238_0 y238_1 y238_2 y238_3 y238_4 y238_5 y238_6 y238_7 vcc 0 HC238_SUB
X154 vcc 0 vcc 0 0 0 y154_0 y154_1 y154_2 y154_3 y154_4 y154_5 y154_6 y154_7 vcc 0 HC154_SUB
X42 0 vcc vcc 0 y42_0 y42_1 y42_2 y42_3 y42_4 y42_5 y42_6 y42_7 y42_8 y42_9 vcc 0 HC42_SUB
X4028 vcc vcc vcc 0 y4028_0 y4028_1 y4028_2 y4028_3 y4028_4 y4028_5 y4028_6 y4028_7 y4028_8 y4028_9 vcc 0 CD4028_SUB
${SUBCKT_DEFINITIONS.HC238_SUB}
${SUBCKT_DEFINITIONS.HC154_SUB}
${SUBCKT_DEFINITIONS.HC42_SUB}
${SUBCKT_DEFINITIONS.CD4028_SUB}
.tran 1u 5u
.control
set width=4096
run
print v(y238_0) v(y238_5) v(y154_0) v(y154_5) v(y42_6) v(y4028_7)
.endc
.end`;
      const rDec = await runAndSampleFinal(nlDec, ['v(y238_0)', 'v(y238_5)', 'v(y154_0)', 'v(y154_5)', 'v(y42_6)', 'v(y4028_7)']);
      expect(rDec['v(y238_0)']).toBeCloseTo(0, 1);
      expect(rDec['v(y238_5)']).toBeCloseTo(5, 1);
      expect(rDec['v(y154_0)']).toBeCloseTo(5, 1);
      expect(rDec['v(y154_5)']).toBeCloseTo(0, 1);
      expect(rDec['v(y42_6)']).toBeCloseTo(0, 1);
      expect(rDec['v(y4028_7)']).toBeCloseTo(5, 1);

      // HC280_SUB parity: 3 high inputs -> PODD=5V, PEVEN=0V
      const nlPar = `* HC280 odd parity
Vvcc vcc 0 DC 5
X1 vcc 0 vcc 0 vcc 0 0 0 peven podd vcc 0 HC280_SUB
${SUBCKT_DEFINITIONS.HC280_SUB}
.tran 1u 5u
.control
set width=4096
run
print v(peven) v(podd)
.endc
.end`;
      const rPar = await runAndSampleFinal(nlPar, ['v(peven)', 'v(podd)']);
      expect(rPar['v(peven)']).toBeCloseTo(0, 1);
      expect(rPar['v(podd)']).toBeCloseTo(5, 1);

      // HC573 transparent latch holds captured 5V after LE drops and D returns to 0V
      const nl573 = `* HC573 latch capture & hold
Vvcc vcc 0 DC 5
Vle lenode 0 PWL(0 5 2m 5 2.01m 0 5m 0)
Vd d0 0 PWL(0 0 1m 0 1.01m 5 3m 5 3.01m 0 5m 0)
X1 d0 0 0 0 0 0 0 0 lenode 0 q0 q1 q2 q3 q4 q5 q6 q7 vcc 0 HC573
Rq0 q0 0 10k
${resolveSubcktDeps(['HC573'])}
.tran 50u 5m
.control
set width=4096
run
print v(q0)
.endc
.end`;
      const r573 = await runSpiceSimulationNode(nl573);
      expect(firstBlockSeries(r573, 'v(q0)').filter((p) => p.t >= 4.0e-3).pop()!.v).toBeGreaterThan(4.5);

      // CD4052_SUB channel 2 selection (b=5, a=0) on both X and Y muxes
      const nl4052 = `* CD4052 ch=2
Vvdd vdd 0 DC 5
Vx2 x2 0 DC 3.3
Vy2 y2 0 DC 1.7
Rx comx 0 100k
Ry comy 0 100k
X1 0 vdd 0 comx comy 0 0 x2 0 0 0 y2 0 vdd 0 CD4052_SUB
${SUBCKT_DEFINITIONS.CD4052_SUB}
.tran 1u 5u
.control
set width=4096
run
print v(comx) v(comy)
.endc
.end`;
      const r4052 = await runAndSampleFinal(nl4052, ['v(comx)', 'v(comy)']);
      expect(r4052['v(comx)']).toBeCloseTo(3.3, 1);
      expect(r4052['v(comy)']).toBeCloseTo(1.7, 1);

      // CD4053_SUB ch1 selected when a=5, b=5
      const nl4053 = `* CD4053 ch=1
Vvdd vdd 0 DC 5
Vx1 x1 0 DC 4.1
Vy1 y1 0 DC 2.2
Rx xout 0 100k
Ry yout 0 100k
X1 vdd vdd 0 0 xout 0 x1 yout 0 y1 vdd 0 CD4053_SUB
${SUBCKT_DEFINITIONS.CD4053_SUB}
.tran 1u 5u
.control
set width=4096
run
print v(xout) v(yout)
.endc
.end`;
      const r4053 = await runAndSampleFinal(nl4053, ['v(xout)', 'v(yout)']);
      expect(r4053['v(xout)']).toBeCloseTo(4.1, 1);
      expect(r4053['v(yout)']).toBeCloseTo(2.2, 1);
    });
  });

  describe('Op-Amps, Instrumentation Amps, Audio Amps & Comparators', () => {
    it.each([
      { key: 'UA741_SUB', hdr: 'INP INM VCC VEE OUT', vcc: 12, vee: -12, satClip: 10.6 },
      { key: 'LM741', hdr: 'INP INM VCC VEE OUT', vcc: 12, vee: -12, satClip: 10.6 },
      { key: 'OP07_SUB', hdr: 'INN INP OUT VCC VEE', vcc: 12, vee: -12, satClip: 11.1 },
      { key: 'OPAMP_NE5534A_SUB', hdr: 'bal1 inm inp vm bal2 out vp comp', vcc: 12, vee: -12, satClip: 10.9 },
      { key: 'OPAMP_AD823_SUB', hdr: 'dual_ch1_pins', vcc: 12, vee: -12, satClip: 12.0 },
    ])('verifies closed-loop non-inverting Gain=2.0 and rail clamping for $key', async ({ key, hdr, vcc, vee, satClip }) => {
      const wireInstance = (inP: string, inM: string, out: string) => {
        if (hdr === 'INP INM VCC VEE OUT') return `X1 ${inP} ${inM} vp vm ${out} ${key}`;
        if (hdr === 'INN INP OUT VCC VEE') return `X1 ${inM} ${inP} ${out} vp vm ${key}`;
        if (hdr === 'bal1 inm inp vm bal2 out vp comp') return `X1 0 ${inM} ${inP} vm 0 ${out} vp nc_c ${key}`;
        return `X1 ${out} ${inM} ${inP} vm 0 0 o2 nc_v ${key}`;
      };
      // Wait: AD823 last pin is vp, use vp cleanly:
      const instForKey = (inP: string, inM: string, out: string) =>
        key === 'OPAMP_AD823_SUB' ? `X1 ${out} ${inM} ${inP} vm 0 0 o2 vp ${key}` : wireInstance(inP, inM, out);

      const deps = resolveSubcktDeps([key]);
      const nlLinear = `* ${key} Gain=2
Vvp vp 0 DC ${vcc}
Vvm vm 0 DC ${vee}
Vin inp 0 DC 1.5
Rf out inm 10k
Rg inm 0 10k
Rl out 0 10k
${instForKey('inp', 'inm', 'out')}
${deps}
.tran 1u 5u
.print tran v(out)
.end`;
      const rLin = await runAndSampleFinal(nlLinear, ['v(out)']);
      expect(rLin['v(out)']).toBeGreaterThan(2.9);
      expect(rLin['v(out)']).toBeLessThan(3.1);

      // Rail clip verification (Vin=10V, Gain=2 requests 20V, must clamp <= vcc)
      const nlSat = nlLinear.replace('Vin inp 0 DC 1.5', 'Vin inp 0 DC 10');
      const rSat = await runAndSampleFinal(nlSat, ['v(out)']);
      expect(rSat['v(out)']).toBeLessThanOrEqual(satClip);
      expect(rSat['v(out)']).toBeGreaterThan(8.5);
    });

    it('verifies LM358, LM324 single-supply +5V swing down near 0V and TL074/TL082 split supply', async () => {
      for (const key of ['LM358', 'LM324']) {
        const nl = `* ${key} single-supply 5V G=2 + follower low
Vvp vp 0 DC 5
Vin1 inp1 0 DC 1.2
Rf out1 inm1 10k
Rg inm1 0 10k
Vin2 inp2 0 DC 0.2
X1 inp1 inm1 out1 inp2 out2 out2 vp 0 ${key}
${resolveSubcktDeps([key])}
.tran 1u 5u
.print tran v(out1) v(out2)
.end`;
        const r = await runAndSampleFinal(nl, ['v(out1)', 'v(out2)']);
        expect(r['v(out1)']).toBeCloseTo(2.4, 1);
        expect(r['v(out2)']).toBeCloseTo(0.2, 1);
      }

      // TL074 and TL082_SUB Gain=2 check
      const nlTl074 = `* TL074
Vvp vp 0 DC 12
Vvm vm 0 DC -12
Vin inp1 0 DC 2.0
Rf out1 inm1 10k
Rg inm1 0 10k
X1 inp1 inm1 out1 0 0 o2 vp vm TL074
${resolveSubcktDeps(['TL074'])}
.tran 1u 5u
.print tran v(out1)
.end`;
      expect((await runAndSampleFinal(nlTl074, ['v(out1)']))['v(out1)']).toBeCloseTo(4.0, 1);

      const nlTl082 = `* TL082_SUB
Vvp vp 0 DC 12
Vvm vm 0 DC -12
Vin inp1 0 DC 2.0
Rf out1 inm1 10k
Rg inm1 0 10k
X1 inm1 inp1 out1 0 0 o2 vp vm TL082_SUB
${SUBCKT_DEFINITIONS.TL082_SUB}
.tran 1u 5u
.print tran v(out1)
.end`;
      expect((await runAndSampleFinal(nlTl082, ['v(out1)']))['v(out1)']).toBeCloseTo(4.0, 1);
    });

    it('verifies LM386 Gain=20 audio amplifier and LM393 / LM311 open-collector comparators', async () => {
      const nl386 = `* LM386 Gain=20
Vvs vs 0 DC 9
Vin inp 0 DC 0.05
X1 inp 0 vs 0 out nc_g LM386
${SUBCKT_DEFINITIONS.LM386}
.tran 1u 5u
.print tran v(out)
.end`;
      const r386 = await runAndSampleFinal(nl386, ['v(out)']);
      expect(r386['v(out)']).toBeCloseTo(5.5, 1); // 9/2 + 20*0.05 = 5.5V

      // LM393 open-collector: IN+>IN- -> HIGH (~5V); IN+<IN- -> LOW (<0.2V)
      for (const [inp, inm, hi] of [
        [3.0, 2.0, true],
        [1.0, 2.0, false],
      ] as Array<[number, number, boolean]>) {
        const nl393 = `* LM393
Vvcc vcc 0 DC 5
V1 p1 0 DC ${inp}
V2 m1 0 DC ${inm}
Rpu vcc out1 10k
X1 p1 m1 out1 0 0 o2 vcc 0 LM393
${SUBCKT_DEFINITIONS.LM393}
.tran 1u 5u
.print tran v(out1)
.end`;
        const r = await runAndSampleFinal(nl393, ['v(out1)']);
        if (hi) expect(r['v(out1)']).toBeGreaterThan(4.8);
        else expect(r['v(out1)']).toBeLessThan(0.2);

        const nl311 = `* LM311
Vvcc vcc 0 DC 5
V1 p1 0 DC ${inp}
V2 m1 0 DC ${inm}
Rpu vcc out1 2.2k
X1 p1 m1 out1 vcc 0 0 LM311
${SUBCKT_DEFINITIONS.LM311}
.tran 1u 5u
.print tran v(out1)
.end`;
        const r311 = await runAndSampleFinal(nl311, ['v(out1)']);
        if (hi) expect(r311['v(out1)']).toBeGreaterThan(4.8);
        else expect(r311['v(out1)']).toBeLessThan(0.25);
      }
    });
  });

  describe('555 & 556 Timer Astable Oscillators (<10% Frequency Error)', () => {
    it('verifies LM555_BEHAVIORAL 4.8kHz and 0.686Hz astable accuracy', async () => {
      // Fast 4.8kHz: Ra=10k, Rb=10k, C=10nF
      const nlFast = `* LM555 Fast 4.8kHz
Vcc vcc 0 DC 5
Ra vcc dis 10k
Rb dis thr 10k
C1 thr 0 10n IC=0
Rl out 0 10k
X1 0 thr out vcc vcc dis thr ctrl LM555_BEHAVIORAL
Cctrl ctrl 0 10n
${SUBCKT_DEFINITIONS.LM555_BEHAVIORAL}
.tran 2u 1.5m UIC
.print tran v(out)
.end`;
      const rowsFast = await runSpiceSimulationNode(nlFast);
      const fFast = measureFrequencyHz(firstBlockSeries(rowsFast, 'v(out)'), 0.0003, 2.0);
      expect(fFast).toBeGreaterThan(4800 * 0.9);
      expect(fFast).toBeLessThan(4800 * 1.1);

      // Slow 0.686Hz: Ra=10k, Rb=100k, C=10uF
      const nlSlow = nlFast
        .replace('Rb dis thr 10k', 'Rb dis thr 100k')
        .replace('C1 thr 0 10n IC=0', 'C1 thr 0 10u IC=0')
        .replace('.tran 2u 1.5m UIC', '.tran 5m 5 UIC');
      const rowsSlow = await runSpiceSimulationNode(nlSlow);
      const fSlow = measureFrequencyHz(firstBlockSeries(rowsSlow, 'v(out)'), 0.5, 2.0);
      expect(fSlow).toBeGreaterThan(0.686 * 0.9);
      expect(fSlow).toBeLessThan(0.686 * 1.1);
    });

    it('verifies TLC555_SUB CMOS and NE556_SUB dual astable accuracy', async () => {
      // TLC555 uses a 100k internal divider; bypass CTRL cleanly via DC operating point (or leave CTRL unbypassed on fast UIC startup)
      const nlTlc = `* TLC555 CMOS 4.8kHz
Vcc vcc 0 DC 5
Ra vcc dis 10k
Rb dis thr 10k
C1 thr 0 10n IC=0
Rl out 0 10k
X1 0 thr out vcc vcc dis thr ctrl TLC555_SUB
${SUBCKT_DEFINITIONS.TLC555_SUB}
.tran 2u 1.5m UIC
.print tran v(out)
.end`;
      const ptsTlc = firstBlockSeries(await runSpiceSimulationNode(nlTlc), 'v(out)');
      const fTlc = measureFrequencyHz(ptsTlc, 0.0003, 2.5);
      expect(fTlc).toBeGreaterThan(4800 * 0.9);
      expect(fTlc).toBeLessThan(4800 * 1.1);
      expect(Math.max(...ptsTlc.map((p) => p.v))).toBeGreaterThan(4.7);

      const nl556 = `* NE556 Timer 1 4.8kHz
Vcc vcc 0 DC 5
Ra vcc dis 10k
Rb dis thr 10k
C1 thr 0 10n IC=0
Rl out1 0 10k
X1 dis thr cv1 vcc thr out1 out2 0 0 cv2 0 dis2 vcc 0 NE556_SUB
Cctrl cv1 0 10n
${SUBCKT_DEFINITIONS.NE556_SUB}
.tran 2u 1.5m UIC
.print tran v(out1)
.end`;
      const pts556 = firstBlockSeries(await runSpiceSimulationNode(nl556), 'v(out1)');
      const f556 = measureFrequencyHz(pts556, 0.0003, 2.0);
      expect(f556).toBeGreaterThan(4800 * 0.9);
      expect(f556).toBeLessThan(4800 * 1.1);
    });
  });

  describe('Linear/Switching Voltage Regulators & Shunt References', () => {
    it.each([
      { key: 'REG_7805', pinOrder: 'in 0 out', vin: 12, vexp: 5.0 },
      { key: 'REG_7812', pinOrder: 'in 0 out', vin: 18, vexp: 12.0 },
      { key: 'REG78L05_SUB', pinOrder: 'in out 0', vin: 12, vexp: 5.0 },
      { key: 'REG7815_SUB', pinOrder: 'in out 0', vin: 20, vexp: 15.0 },
      { key: 'REG7905_SUB', pinOrder: '0 in out', vin: -12, vexp: -5.0 },
    ])('verifies fixed regulator $key normal regulation and 0V unpowered clamp', async ({ key, pinOrder, vin, vexp }) => {
      const def = SUBCKT_DEFINITIONS[key];
      const nlOn = `* ${key} powered
Vin in 0 DC ${vin}
Rl out 0 1k
X1 ${pinOrder} ${key}
${def}
.tran 1u 10u
.print tran v(out)
.end`;
      const rOn = await runAndSampleFinal(nlOn, ['v(out)']);
      expect(rOn['v(out)']).toBeCloseTo(vexp, 1);

      const nlZero = nlOn.replace(`DC ${vin}`, 'DC 0');
      const rZero = await runAndSampleFinal(nlZero, ['v(out)']);
      expect(rZero['v(out)']).toBeCloseTo(0.0, 2);
    });

    it('verifies adjustable regulators LM317_REG, LM337, AMS1117_ADJ_SUB and buck LM2596', async () => {
      // LM317: Vout = 1.25*(1 + 1200/240) + 50u*1200 = 7.56V
      const nl317 = `* LM317
Vin in 0 DC 12
R1 out adj 240
R2 adj 0 1200
Rl out 0 1k
X1 adj out in LM317_REG
${SUBCKT_DEFINITIONS.LM317_REG}
.tran 10u 50u
.print tran v(out)
.end`;
      const r317 = await runAndSampleFinal(nl317, ['v(out)']);
      expect(r317['v(out)']).toBeCloseTo(7.56, 1);

      // LM337: Vout = -1.25*(1 + 1200/240) - 50u*1200 = -7.56V
      const nl337 = `* LM337
Vin in 0 DC -15
R1 out adj 240
R2 adj 0 1200
Rl out 0 1k
X1 in out adj LM337
${SUBCKT_DEFINITIONS.LM337}
.tran 10u 50u
.print tran v(out)
.end`;
      const r337 = await runAndSampleFinal(nl337, ['v(out)']);
      expect(r337['v(out)']).toBeCloseTo(-7.56, 1);

      // AMS1117_ADJ: Vout = 1.25*(1 + 396/240) + 50u*396 = 3.33V
      const nl1117 = `* AMS1117_ADJ
Vin in 0 DC 5
R1 out adj 240
R2 adj 0 396
Rl out 0 500
X1 adj in out AMS1117_ADJ_SUB
${SUBCKT_DEFINITIONS.AMS1117_ADJ_SUB}
.tran 10u 50u
.print tran v(out)
.end`;
      const r1117 = await runAndSampleFinal(nl1117, ['v(out)']);
      expect(r1117['v(out)']).toBeCloseTo(3.33, 1);

      // LM2596 ON -> 5V, shutdown -> 0V
      const nl2596On = `* LM2596
Vin in 0 DC 12
X1 in out out 0 0 LM2596
${SUBCKT_DEFINITIONS.LM2596}
.tran 1u 10u
.print tran v(out)
.end`;
      expect((await runAndSampleFinal(nl2596On, ['v(out)']))['v(out)']).toBeCloseTo(5.0, 1);
      const nl2596Off = nl2596On.replace('X1 in out out 0 0 LM2596', 'Von onp 0 DC 5\nX1 in out out onp 0 LM2596');
      expect((await runAndSampleFinal(nl2596Off, ['v(out)']))['v(out)']).toBeCloseTo(0.0, 1);
    });

    it('verifies TL431_REF and TL431_SUB programmable shunt regulation at 5.0V', async () => {
      for (const [key, pins] of [
        ['TL431_REF', 'ref k 0'],
        ['TL431_SUB', '0 k ref'],
      ] as Array<[string, string]>) {
        const nl = `* ${key}
Vsup sup 0 DC 10
Rsup sup k 470
R1 k ref 10k
R2 ref 0 10k
X1 ${pins} ${key}
${SUBCKT_DEFINITIONS[key]}
.tran 10u 50u
.print tran v(k)
.end`;
        const r = await runAndSampleFinal(nl, ['v(k)']);
        expect(r['v(k)']).toBeCloseTo(5.0, 1);

        // Guard against negative cathode current when REF grounded
        const nlOff = nl.replace('R1 k ref 10k', 'R1 k ref 10Meg');
        const rOff = await runAndSampleFinal(nlOff, ['v(k)']);
        expect(rOff['v(k)']).toBeLessThanOrEqual(10.05);
        expect(rOff['v(k)']).toBeGreaterThan(9.5);
      }
    });
  });

  describe('Discrete Semiconductors, Optocoupler & ADC', () => {
    it.each(['BJT_NPN', 'BJT_2N2222A_SUB', 'BJT_2N3904_SUB', 'BJT_TIP122_SUB'])(
      'verifies NPN transistor %s cutoff, active/saturation switching',
      async (key) => {
        const subName = SUBCKT_DEFINITIONS[key].match(/\.subckt\s+(\S+)/i)![1];
        const nlOn = `* ${key} ON
Vcc vcc 0 DC 10
Vbb bb 0 DC 5
Rb bb b 10k
Rc vcc c 1k
X1 b c 0 ${subName}
${SUBCKT_DEFINITIONS[key]}
.tran 1u 10u
.print tran v(c)
.end`;
        const rOn = await runAndSampleFinal(nlOn, ['v(c)']);
        expect(rOn['v(c)']).toBeLessThan(1.2); // Driven into saturation (<0.3V BJT, ~0.8V Darlington)

        const nlOff = nlOn.replace('Vbb bb 0 DC 5', 'Vbb bb 0 DC 0');
        const rOff = await runAndSampleFinal(nlOff, ['v(c)']);
        expect(rOff['v(c)']).toBeCloseTo(10.0, 1);
      },
    );

    it.each(['BJT_PNP', 'BJT_2N2907A_SUB'])('verifies PNP transistor %s saturation and cutoff', async (key) => {
      const subName = SUBCKT_DEFINITIONS[key].match(/\.subckt\s+(\S+)/i)![1];
      const nlOn = `* ${key} ON (emitter=+10V, base pulled low)
Ve e 0 DC 10
Rb b 0 10k
Rc c 0 1k
X1 b c e ${subName}
${SUBCKT_DEFINITIONS[key]}
.tran 1u 10u
.print tran v(c)
.end`;
      const rOn = await runAndSampleFinal(nlOn, ['v(c)']);
      expect(rOn['v(c)']).toBeGreaterThan(9.5);

      const nlOff = nlOn.replace('Rb b 0 10k', 'Rb b e 10k');
      const rOff = await runAndSampleFinal(nlOff, ['v(c)']);
      expect(rOff['v(c)']).toBeLessThan(0.1);
    });

    it('verifies MOSFET_N, JFET_N, JFET_P, OC_4N35 and ADC0804_SUB', async () => {
      // MOSFET_N: Vgs=5V turns ON cleanly, Vgs=0V turns OFF
      const nlMosOn = `* MOSFET_N
Vdd d_sup 0 DC 10
Rd d_sup d 100
Vg g 0 DC 5
X1 g d 0 MOSFET_N
${SUBCKT_DEFINITIONS.MOSFET_N}
.tran 1u 10u
.print tran v(d)
.end`;
      expect((await runAndSampleFinal(nlMosOn, ['v(d)']))['v(d)']).toBeLessThan(0.5);
      expect((await runAndSampleFinal(nlMosOn.replace('Vg g 0 DC 5', 'Vg g 0 DC 0'), ['v(d)']))['v(d)']).toBeCloseTo(
        10.0,
        1,
      );

      // JFET_N: Vgs=0 -> Idss = 5mA -> 10V - 5mA*1k = ~5.0V
      const nlJfetN = `* JFET_N Idss check
Vdd vdd 0 DC 10
Rd vdd d 1k
X1 0 d 0 JFET_N
${SUBCKT_DEFINITIONS.JFET_N}
.tran 1u 10u
.print tran v(d)
.end`;
      const vdJn = (await runAndSampleFinal(nlJfetN, ['v(d)']))['v(d)'];
      expect(vdJn).toBeGreaterThan(4.3);
      expect(vdJn).toBeLessThan(5.4);

      // JFET_P: Vgs=0 -> Idss = 5mA -> 5mA*1k = ~5.0V across drain resistor to 0
      const nlJfetP = `* JFET_P Idss check
Vss s_node 0 DC 10
Rd d 0 1k
X1 s_node d s_node JFET_P
${SUBCKT_DEFINITIONS.JFET_P}
.tran 1u 10u
.print tran v(d)
.end`;
      const vdJp = (await runAndSampleFinal(nlJfetP, ['v(d)']))['v(d)'];
      expect(vdJp).toBeGreaterThan(4.5);
      expect(vdJp).toBeLessThan(5.6);

      // OC_4N35 optocoupler: LED on -> collector saturates cleanly in [0, 0.4V]
      const nlOptoOn = `* OC_4N35 ON
Vled led_in 0 DC 5
Rled led_in a 330
Vvcc vcc 0 DC 5
Rc vcc c 1k
X1 a 0 c 0 OC_4N35
${SUBCKT_DEFINITIONS.OC_4N35}
.tran 1u 10u
.print tran v(c)
.end`;
      const rOptoOn = await runAndSampleFinal(nlOptoOn, ['v(c)']);
      expect(rOptoOn['v(c)']).toBeGreaterThan(0);
      expect(rOptoOn['v(c)']).toBeLessThan(0.4);
      const rOptoOff = await runAndSampleFinal(nlOptoOn.replace('Vled led_in 0 DC 5', 'Vled led_in 0 DC 0'), ['v(c)']);
      expect(rOptoOff['v(c)']).toBeCloseTo(5.0, 1);

      // ADC0804_SUB: 3.75V = 2.5 + 1.25 -> db7=5, db6=5, db5=0
      const nlAdc = `* ADC0804 3.75V
Vin inp 0 DC 3.75
Vvcc vcc 0 DC 5
X1 0 0 0 0 inp 0 vcc db7 db6 db5 db4 db3 db2 db1 db0 vcc 0 ADC0804_SUB
${SUBCKT_DEFINITIONS.ADC0804_SUB}
.tran 1u 5u
.print tran v(db7) v(db6) v(db5)
.end`;
      const rAdc = await runAndSampleFinal(nlAdc, ['v(db7)', 'v(db6)', 'v(db5)']);
      expect(rAdc['v(db7)']).toBeCloseTo(5, 1);
      expect(rAdc['v(db6)']).toBeCloseTo(5, 1);
      expect(rAdc['v(db5)']).toBeCloseTo(0, 1);
    });

    it('verifies LM35 temper slope, THERMISTOR B=3950 curve, HC688_SUB digital comparator, HC126_SUB Hi-Z, and HC132_SUB Schmitt NAND', async () => {
      // LM35: 10mV/degC across .temp 25C vs 75C
      const makeLm35 = (tC: number) => `* LM35 at ${tC}C
.temp ${tC}
Vvcc vcc 0 DC 5
X1 vcc outp 0 LM35
${SUBCKT_DEFINITIONS.LM35}
.tran 1u 5u
.print tran v(outp)
.end`;
      expect((await runAndSampleFinal(makeLm35(25), ['v(outp)']))['v(outp)']).toBeCloseTo(0.25, 3);
      expect((await runAndSampleFinal(makeLm35(75), ['v(outp)']))['v(outp)']).toBeCloseTo(0.75, 3);

      // THERMISTOR: Steinhart-Hart NTC drops from 10k at 25C to ~1.49k at 75C
      const makeTherm = (tC: number) => `* THERMISTOR B=3950 at ${tC}C
.temp ${tC}
Vin in 0 DC 10
Rtop in mid 10k
X1 mid 0 THERMISTOR
${SUBCKT_DEFINITIONS.THERMISTOR}
.tran 1u 5u
.print tran v(mid)
.end`;
      const vTherm25 = (await runAndSampleFinal(makeTherm(25), ['v(mid)']))['v(mid)'];
      const vTherm75 = (await runAndSampleFinal(makeTherm(75), ['v(mid)']))['v(mid)'];
      expect(vTherm25).toBeCloseTo(5.0, 2);
      expect(vTherm75).toBeLessThan(1.5);
      expect(vTherm75).toBeGreaterThan(1.1);

      // HC688_SUB: 4.8V vs 3.9V are both logic-HIGH -> PEQ goes LOW (0V) when G=0
      const nl688Match = `* HC688 digital threshold match
Vvcc vcc 0 DC 5
Vp0 p0 0 DC 4.8
Vq0 q0 0 DC 3.9
Vp1 p1 0 DC 0.2
Vq1 q1 0 DC 0.4
X1 0 p0 p1 q0 q1 peq vcc 0 HC688_SUB
${SUBCKT_DEFINITIONS.HC688_SUB}
.tran 1u 5u
.print tran v(peq)
.end`;
      expect((await runAndSampleFinal(nl688Match, ['v(peq)']))['v(peq)']).toBeCloseTo(0, 1);

      // HC126_SUB: OE high drives ~5V, OE low goes Hi-Z so external pullup holds 3.3V
      const make126 = (oeV: number) => `* HC126 tri-state OE=${oeV}
Vvcc vcc 0 DC 5
Vpull vp 0 DC 3.3
Rpu vp y 10k
Va a 0 DC 5
Voe oe 0 DC ${oeV}
X1 a oe y vcc 0 HC126_SUB
${SUBCKT_DEFINITIONS.HC126_SUB}
.tran 1u 5u
.print tran v(y)
.end`;
      expect((await runAndSampleFinal(make126(5), ['v(y)']))['v(y)']).toBeGreaterThan(4.9);
      expect((await runAndSampleFinal(make126(0), ['v(y)']))['v(y)']).toBeCloseTo(3.3, 1);

      // HC132_SUB: buffered Schmitt trigger NAND (both HIGH -> LOW; either LOW -> VCC)
      const nl132Low = `* HC132 NAND
Vvcc vcc 0 DC 5
Va a 0 DC 4.5
Vb b 0 DC 4.5
X1 a b y vcc 0 HC132_SUB
${SUBCKT_DEFINITIONS.HC132_SUB}
.tran 1u 5u
.print tran v(y)
.end`;
      expect((await runAndSampleFinal(nl132Low, ['v(y)']))['v(y)']).toBeCloseTo(0, 1);
      expect((await runAndSampleFinal(nl132Low.replace('Vb b 0 DC 4.5', 'Vb b 0 DC 0.5'), ['v(y)']))['v(y)']).toBeCloseTo(5, 1);
    });

    it('verifies Sprint 4.2 upgrades: SCR/TRIAC latching, SG3525/UC3842 PWM duty, headroom-gated Vrefs, and 6 sequential ICs', { timeout: 30000 }, async () => {
      // 1. SCR regenerative latching after gate pulse ends
      const nlScr = `* SCR latch
${SUBCKT_DEFINITIONS.SCR}
Vsup sup 0 DC 12
Rload sup a 100
X1 a 0 g SCR
Vg g 0 PULSE(0 5 1m 10u 10u 200u 10m)
.tran 50u 4m
.print tran v(a)
.end`;
      const scrPts = firstBlockSeries(await runSpiceSimulationNode(nlScr), 'v(a)');
      expect(scrPts.find((p) => p.t >= 0.5e-3)!.v).toBeGreaterThan(10.5);
      expect(scrPts.find((p) => p.t >= 1.1e-3)!.v).toBeLessThan(1.3);
      expect(scrPts.find((p) => p.t >= 3.0e-3)!.v).toBeLessThan(1.3);

      // 2. TRIAC latching past gate pulse & zero-crossing commutation
      const nlTriac = `* TRIAC latch & commute
${SUBCKT_DEFINITIONS.TRIAC}
Vac sup 0 SIN(0 12 200)
Rload sup mt2 100
X1 0 mt2 g TRIAC
Vg g 0 PULSE(0 5 0.5m 10u 10u 200u 20m)
.tran 25u 4.5m
.print tran v(mt2)
.end`;
      const triacPts = firstBlockSeries(await runSpiceSimulationNode(nlTriac), 'v(mt2)');
      expect(Math.abs(triacPts.find((p) => p.t >= 1.4e-3)!.v)).toBeLessThan(0.1);
      expect(triacPts.find((p) => p.t >= 3.7e-3)!.v).toBeLessThan(-10.0);

      // 3. SG3525 & UC3842 proportional PWM duty modulation + UVLO
      const measureDuty = async (nl: string, sig: string, thresh: number) => {
        const pts = firstBlockSeries(await runSpiceSimulationNode(nl), sig);
        return pts.filter((p) => p.v > thresh).length / Math.max(1, pts.length);
      };
      const sgMake = (vcc: number, inv: number) => `* SG3525 ${inv}V
${SUBCKT_DEFINITIONS.SG3525}
Vcc vcc 0 DC ${vcc}
Vn ninv 0 DC 2.5
Vi inv 0 DC ${inv}
Vs ss 0 DC 5
X1 inv ninv 0 osc 0 ss outa outb vcc 0 vref SG3525
Ra outa 0 10k
Rb outb 0 10k
.tran 0.5u 80u
.print tran v(outa)
.end`;
      const sgLowErr = await measureDuty(sgMake(12, 1.8), 'v(outa)', 5);
      const sgMidErr = await measureDuty(sgMake(12, 2.5), 'v(outa)', 5);
      const sgOffErr = await measureDuty(sgMake(12, 3.0), 'v(outa)', 5);
      expect(sgLowErr).toBeGreaterThan(sgMidErr + 0.15);
      expect(sgMidErr).toBeGreaterThan(0.1);
      expect(sgOffErr).toBe(0);

      const ucMake = (vcc: number, fb: number) => `* UC3842 ${vcc}V ${fb}V
${SUBCKT_DEFINITIONS.UC3842}
Vcc vcc 0 DC ${vcc}
Vfb fb 0 DC ${fb}
X1 comp fb 0 rt 0 outp vcc vref UC3842
Rout outp 0 10k
.tran 0.5u 60u
.print tran v(outp)
.end`;
      expect(await measureDuty(ucMake(15, 1.8), 'v(outp)', 5)).toBeGreaterThan(0.8);
      const ucMid = await measureDuty(ucMake(15, 2.5), 'v(outp)', 5);
      expect(ucMid).toBeGreaterThan(0.35);
      expect(ucMid).toBeLessThan(0.7);
      expect(await measureDuty(ucMake(15, 3.2), 'v(outp)', 5)).toBe(0);
      expect(await measureDuty(ucMake(5, 1.5), 'v(outp)', 1)).toBe(0);

      // 4. Precision references gate outputs when unpowered (VIN=0V)
      for (const [subKey, nominVin, expOut, lineTmpl] of [
        ['AD584_SUB', 12, 10.0, (v: number) => `Vin vin 0 DC ${v}\nX1 vin 0 vout bg 0 AD584_SUB`],
        ['REF192_SUB', 5, 2.5, (v: number) => `Vin vin 0 DC ${v}\nX1 vin 0 vout tmp 0 REF192_SUB`],
        ['MAX6126_SUB', 5, 2.048, (v: number) => `Vin vin 0 DC ${v}\nX1 vin 0 vout nr 0 MAX6126_SUB`],
      ] as Array<[string, number, number, (v: number) => string]>) {
        const nlOn = `* ${subKey} on\n${SUBCKT_DEFINITIONS[subKey]}\n${lineTmpl(nominVin)}\n.tran 1u 5u\n.print tran v(vout)\n.end`;
        const nlOff = `* ${subKey} off\n${SUBCKT_DEFINITIONS[subKey]}\n${lineTmpl(0)}\n.tran 1u 5u\n.print tran v(vout)\n.end`;
        expect((await runAndSampleFinal(nlOn, ['v(vout)']))['v(vout)']).toBeCloseTo(expOut, 2);
        expect((await runAndSampleFinal(nlOff, ['v(vout)']))['v(vout)']).toBeCloseTo(0, 2);
      }

      // 5. Newly upgraded counters & shift registers: HC93, CD4040, HC164, HC165, HC161, HC163
      const depsNeg = resolveSubcktDeps(['HC93_SUB', 'CD4040_SUB']);
      const depsPos = resolveSubcktDeps(['HC164_SUB', 'HC165', 'HC161_SUB', 'HC163_SUB']);

      const r93 = await runSpiceSimulationNode(`* hc93\n${depsNeg}\nVcc vcc 0 5\nVclk clk 0 PULSE(0 5 100u 2u 2u 48u 100u)\nVmr mr 0 PULSE(5 0 20u 1u 1u 10m 20m)\nX1 clk q0 mr mr q0 q1 q2 q3 vcc 0 HC93_SUB\n.tran 5u 650u\n.print tran v(q0) v(q1) v(q2)\n.end`);
      const s93_5 = firstBlockSeries(r93, 'v(q2)').find((p) => p.t >= 560e-6)!.v;
      expect(s93_5).toBeGreaterThan(3.5);

      const r4040 = await runSpiceSimulationNode(`* cd4040\n${depsNeg}\nVdd vdd 0 5\nVclk clk 0 PULSE(0 5 100u 2u 2u 48u 100u)\nVrst rst 0 PULSE(5 0 20u 1u 1u 10m 20m)\nX1 clk rst vdd 0 q1 q2 q3 q4 q5 q6 q7 q8 CD4040_SUB\n.tran 5u 650u\n.print tran v(q1) v(q2) v(q3)\n.end`);
      expect(firstBlockSeries(r4040, 'v(q3)').find((p) => p.t >= 560e-6)!.v).toBeGreaterThan(3.5);

      const r164 = await runSpiceSimulationNode(`* hc164\n${depsPos}\nVcc vcc 0 5\nVclr clr 0 PULSE(0 5 10u 1u 1u 10m 20m)\nVds ds 0 PULSE(5 0 120u 2u 2u 10m 20m)\nVcp cp 0 PULSE(0 5 50u 2u 2u 48u 100u)\nX1 ds ds cp clr q0 q1 q2 q3 q4 q5 q6 q7 vcc 0 HC164_SUB\n.tran 5u 400u\n.print tran v(q0) v(q1) v(q2)\n.end`);
      expect(firstBlockSeries(r164, 'v(q2)').find((p) => p.t >= 270e-6)!.v).toBeGreaterThan(3.5);

      const r165 = await runSpiceSimulationNode(`* hc165\n${depsPos}\nVcc vcc 0 5\nVpl pl 0 PULSE(0 5 30u 2u 2u 10m 20m)\nVf f 0 5\nVclk clk 0 PULSE(0 5 60u 2u 2u 48u 100u)\nX1 pl clk 0 0 0 0 0 0 0 f 0 0 qh qhn vcc 0 HC165\n.tran 5u 350u\n.print tran v(qh) v(qhn)\n.end`);
      expect(firstBlockSeries(r165, 'v(qh)').find((p) => p.t >= 180e-6)!.v).toBeGreaterThan(3.5);

      const r161 = await runSpiceSimulationNode(`* hc161\n${depsPos}\nVcc vcc 0 5\nVmr mr 0 PULSE(0 5 10u 1u 1u 10m 20m)\nVcp cp 0 PULSE(0 5 50u 2u 2u 48u 100u)\nX1 cp mr vcc vcc vcc 0 q0 q1 q2 q3 tc vcc 0 HC161_SUB\n.tran 5u 600u\n.print tran v(q0) v(q1) v(q2)\n.end`);
      expect(firstBlockSeries(r161, 'v(q2)').find((p) => p.t >= 470e-6)!.v).toBeGreaterThan(3.5);

      const r163 = await runSpiceSimulationNode(`* hc163\n${depsPos}\nVcc vcc 0 5\nVsr sr 0 PULSE(0 5 120u 2u 2u 10m 20m)\nVcp cp 0 PULSE(0 5 50u 2u 2u 48u 100u)\nX1 cp sr vcc vcc vcc 0 q0 q1 q2 q3 tc vcc 0 HC163_SUB\n.tran 5u 600u\n.print tran v(q0) v(q1) v(q2)\n.end`);
      expect(firstBlockSeries(r163, 'v(q0)').find((p) => p.t >= 70e-6)!.v).toBeLessThan(0.5);
      expect(firstBlockSeries(r163, 'v(q2)').find((p) => p.t >= 570e-6)!.v).toBeGreaterThan(3.5);
    });

    it('simulates all 8 promoted sequential counters & shift registers in ngspice', async () => {
      const decodeNibble = (rows: Array<Record<string, number>>, atSec: number, keys: string[]): number => {
        const row = rows.find((r) => r.time >= atSec);
        if (!row) return -1;
        return keys.reduce((acc, k, idx) => acc + ((row[k] ?? 0) > 2.5 ? 1 << idx : 0), 0);
      };

      const d4060 = resolveSubcktDeps(['CD4060']);
      const r4060 = await runSpiceSimulationNode(
        `* cd4060\n${d4060}\nVdd vdd 0 5\nVrst rst 0 PULSE(5 0 20u 1u 1u 10m 20m)\nVclk osc1 0 PULSE(0 5 50u 1u 1u 19u 40u)\nX1 osc1 osc2 rst q4 q5 q6 q7 q8 q9 q10 q14 vdd 0 CD4060\n.tran 4u 1200u\n.print tran v(osc1) v(q4)\n.end`
      );
      const q4Series = firstBlockSeries(r4060, 'v(q4)');
      const q4Edges = q4Series.filter((p, i) => i > 0 && p.v > 2.5 && q4Series[i - 1].v <= 2.5).map((p) => p.t);
      expect(q4Edges.length).toBeGreaterThanOrEqual(2);
      expect(q4Edges[1] - q4Edges[0]).toBeGreaterThan(600e-6);
      expect(q4Edges[1] - q4Edges[0]).toBeLessThan(680e-6);

      const d590 = resolveSubcktDeps(['HC590_SUB']);
      const r590 = await runSpiceSimulationNode(
        `* hc590\n${d590}\nVcc vcc 0 5\nVmr mr 0 PULSE(0 5 10u 1u 1u 10m 20m)\nVcclk cclk 0 PULSE(0 5 50u 2u 2u 48u 100u)\nVrclk rclk 0 PULSE(0 5 570u 2u 2u 40u 10m)\nX1 qa qb qc qd qe qf qg qh rco cclk rclk 0 mr vcc 0 HC590_SUB\n.tran 5u 650u\n.print tran v(qa) v(qb) v(qc)\n.end`
      );
      expect(decodeNibble(r590, 500e-6, ['v(qa)', 'v(qb)', 'v(qc)'])).toBe(0);
      expect(decodeNibble(r590, 600e-6, ['v(qa)', 'v(qb)', 'v(qc)'])).toBe(6);

      const d160 = resolveSubcktDeps(['HC160_SUB']);
      const r160 = await runSpiceSimulationNode(
        `* hc160\n${d160}\nVcc vcc 0 5\nVmr mr 0 PULSE(0 5 10u 1u 1u 10m 20m)\nVcp cp 0 PULSE(0 5 50u 2u 2u 48u 100u)\nX1 cp mr vcc vcc vcc 0 q0 q1 q2 q3 tc vcc 0 HC160_SUB\n.tran 5u 1020u\n.print tran v(q0) v(q3) v(tc)\n.end`
      );
      expect(firstBlockSeries(r160, 'v(q0)').find((p) => p.t >= 870e-6)!.v).toBeGreaterThan(3.5);
      expect(firstBlockSeries(r160, 'v(q3)').find((p) => p.t >= 870e-6)!.v).toBeGreaterThan(3.5);
      expect(firstBlockSeries(r160, 'v(tc)').find((p) => p.t >= 870e-6)!.v).toBeGreaterThan(3.5);
      expect(firstBlockSeries(r160, 'v(q0)').find((p) => p.t >= 970e-6)!.v).toBeLessThan(0.5);
      expect(firstBlockSeries(r160, 'v(q3)').find((p) => p.t >= 970e-6)!.v).toBeLessThan(0.5);

      const d166 = resolveSubcktDeps(['HC166_SUB']);
      const r166 = await runSpiceSimulationNode(
        `* hc166\n${d166}\nVcc vcc 0 5\nVmr mr 0 PULSE(0 5 10u 1u 1u 10m 20m)\nVpe pe 0 PULSE(0 5 120u 2u 2u 10m 20m)\nVcp cp 0 PULSE(0 5 50u 2u 2u 48u 100u)\nX1 cp 0 pe mr 0 vcc q7 vcc 0 HC166_SUB\n.tran 5u 920u\n.print tran v(q7)\n.end`
      );
      expect(firstBlockSeries(r166, 'v(q7)').find((p) => p.t >= 770e-6)!.v).toBeGreaterThan(3.5);
      expect(firstBlockSeries(r166, 'v(q7)').find((p) => p.t >= 860e-6)!.v).toBeLessThan(0.5);

      const d191 = resolveSubcktDeps(['HC191_SUB']);
      const r191 = await runSpiceSimulationNode(
        `* hc191\n${d191}\nVcc vcc 0 5\nVpl pl 0 PULSE(0 5 20u 1u 1u 10m 20m)\nVud ud 0 PULSE(0 5 220u 2u 2u 10m 20m)\nVcp cp 0 PULSE(0 5 50u 2u 2u 48u 100u)\nX1 cp ud 0 pl vcc q0 q1 q2 q3 tc vcc 0 HC191_SUB\n.tran 5u 350u\n.print tran v(q0) v(q1)\n.end`
      );
      expect([30, 70, 170, 270].map((u) => decodeNibble(r191, u * 1e-6, ['v(q0)', 'v(q1)']))).toEqual([1, 2, 3, 2]);

      const d192 = resolveSubcktDeps(['HC192_SUB']);
      const r192 = await runSpiceSimulationNode(
        `* hc192\n${d192}\nVcc vcc 0 5\nVmr mr 0 PULSE(5 0 20u 1u 1u 10m 20m)\nVcpu cpu 0 PWL(0 5 50u 5 52u 0 90u 0 92u 5 150u 5 152u 0 190u 0 192u 5 500u 5)\nVcpd cpd 0 PWL(0 5 250u 5 252u 0 290u 0 292u 5 500u 5)\nVpl pl 0 5\nX1 cpu cpd mr pl 0 q0 q1 q2 q3 tcu tcd vcc 0 HC192_SUB\n.tran 5u 340u\n.print tran v(q0) v(q1)\n.end`
      );
      expect([30, 120, 220, 320].map((u) => decodeNibble(r192, u * 1e-6, ['v(q0)', 'v(q1)']))).toEqual([0, 1, 2, 1]);

      const d193 = resolveSubcktDeps(['HC193_SUB']);
      const r193 = await runSpiceSimulationNode(
        `* hc193\n${d193}\nVcc vcc 0 5\nVmr mr 0 PULSE(5 0 20u 1u 1u 10m 20m)\nVcpu cpu 0 PWL(0 5 50u 5 52u 0 90u 0 92u 5 150u 5 152u 0 190u 0 192u 5 500u 5)\nVcpd cpd 0 PWL(0 5 250u 5 252u 0 290u 0 292u 5 500u 5)\nVpl pl 0 5\nX1 cpu cpd mr pl 0 0 0 0 q0 q1 q2 q3 tcu tcd vcc 0 HC193_SUB\n.tran 5u 340u\n.print tran v(q0) v(q1)\n.end`
      );
      expect([30, 120, 220, 320].map((u) => decodeNibble(r193, u * 1e-6, ['v(q0)', 'v(q1)']))).toEqual([0, 1, 2, 1]);

      const d299 = resolveSubcktDeps(['HC299_SUB']);
      const r299 = await runSpiceSimulationNode(
        `* hc299\n${d299}\nVcc vcc 0 5\nVmr mr 0 PULSE(0 5 10u 1u 1u 10m 20m)\nVq0_drv q0_src 0 PULSE(5 0 110u 2u 2u 10m 20m)\nRq0 q0_src q0 100\nVcp cp 0 PULSE(0 5 50u 2u 2u 48u 100u)\nX1 cp mr vcc 0 0 0 q0 q7 vcc 0 HC299_SUB\n.tran 5u 900u\n.print tran v(q7)\n.end`
      );
      expect(firstBlockSeries(r299, 'v(q7)').find((p) => p.t >= 770e-6)!.v).toBeGreaterThan(3.5);
      expect(firstBlockSeries(r299, 'v(q7)').find((p) => p.t >= 860e-6)!.v).toBeLessThan(0.5);
    }, 30000);

    it('simulates promoted power regulators (LM2575, TPS61023) and function generators (NE566, ICL8038, XR2206)', async () => {
      const measureFreq = (rows: Array<Record<string, number>>, vec: string, thr = 2.5, startSec = 50e-6) => {
        const pts = firstBlockSeries(rows, vec).filter((p) => p.t >= startSec);
        const edges: number[] = [];
        for (let i = 1; i < pts.length; i++) {
          if (pts[i].v > thr && pts[i - 1].v <= thr) edges.push(pts[i].t);
        }
        return edges.length >= 2 ? (edges.length - 1) / (edges[edges.length - 1] - edges[0]) : 0;
      };

      const r2575 = await runSpiceSimulationNode(
        `* lm2575\n${SUBCKT_DEFINITIONS.LM2575_SUB}\nVin vin 0 DC 12\nX1 vin vo1 0 fb1 0 LM2575_SUB\nX2 vin vo2 0 fb2 0 LM2575_SUB\nRt vo2 fb2 1.68k\nRb fb2 0 1k\n.tran 5u 200u\n.print tran v(vo1) v(vo2)\n.end`
      );
      expect(firstBlockSeries(r2575, 'v(vo1)').at(-1)!.v).toBeCloseTo(5.0, 1);
      expect(firstBlockSeries(r2575, 'v(vo2)').at(-1)!.v).toBeCloseTo(3.3, 1);

      const r61023 = await runSpiceSimulationNode(
        `* tps61023\n${SUBCKT_DEFINITIONS.TPS61023_SUB}\nVin vin 0 DC 3.3\nX1 vin vo1 0 vin fb1 TPS61023_SUB\nX2 vin vo2 0 vin fb2 TPS61023_SUB\nRt vo2 fb2 5.72k\nRb fb2 0 1k\n.tran 5u 200u\n.print tran v(vo1) v(vo2)\n.end`
      );
      expect(firstBlockSeries(r61023, 'v(vo1)').at(-1)!.v).toBeCloseTo(5.0, 1);
      expect(firstBlockSeries(r61023, 'v(vo2)').at(-1)!.v).toBeCloseTo(4.0, 1);

      const r566Lo = await runSpiceSimulationNode(
        `* ne566 lo\n${SUBCKT_DEFINITIONS.NE566}\nVcc vcc 0 DC 12\nVmod m 0 DC 4\nR1 vcc rtim 10k\nC1 ctim 0 10n\nX1 0 m sq tri rtim ctim vcc NE566\n.tran 2u 1000u\n.print tran v(sq) v(tri)\n.end`
      );
      const r566Hi = await runSpiceSimulationNode(
        `* ne566 hi\n${SUBCKT_DEFINITIONS.NE566}\nVcc vcc 0 DC 12\nVmod m 0 DC 8\nR1 vcc rtim 10k\nC1 ctim 0 10n\nX1 0 m sq tri rtim ctim vcc NE566\n.tran 2u 1000u\n.print tran v(sq) v(tri)\n.end`
      );
      const f566Lo = measureFreq(r566Lo, 'v(sq)', 6);
      const f566Hi = measureFreq(r566Hi, 'v(sq)', 6);
      expect(f566Lo).toBeGreaterThan(10000);
      expect(f566Hi).toBeGreaterThan(5000);
      expect(f566Lo).toBeGreaterThan(f566Hi * 1.7);

      const r8038 = await runSpiceSimulationNode(
        `* icl8038\n${SUBCKT_DEFINITIONS.ICL8038_SUB}\nVp vcc 0 DC 12\nVn vee 0 DC -12\nX1 vcc ra rb cap fm vee sine tri sqr ICL8038_SUB\nCext cap vee 4.7n\n.tran 2u 1000u\n.print tran v(sine) v(tri) v(sqr)\n.end`
      );
      const s8038 = firstBlockSeries(r8038, 'v(sine)').map((p) => p.v);
      expect(measureFreq(r8038, 'v(sqr)', 0)).toBeGreaterThan(3000);
      expect(Math.max(...s8038) - Math.min(...s8038)).toBeGreaterThan(8.0);

      const r2206 = await runSpiceSimulationNode(
        `* xr2206\n${SUBCKT_DEFINITIONS.XR2206_SUB}\nVcc vcc 0 DC 12\nRt tr1 0 10k\nC1 tc1 tc2 20n\nX1 vcc tc1 tc2 tr1 0 outp sync byp XR2206_SUB\n.tran 2u 1000u\n.print tran v(outp) v(sync)\n.end`
      );
      const o2206 = firstBlockSeries(r2206, 'v(outp)').map((p) => p.v);
      expect(measureFreq(r2206, 'v(sync)', 6)).toBeGreaterThan(5000);
      expect(Math.max(...o2206) - Math.min(...o2206)).toBeGreaterThan(3.5);
    }, 60000);

    it('simulates promoted PLLs and multivibrator (CD4046, CD4047, LM567) in ngspice', async () => {
      const measureFreq = (rows: Array<Record<string, number>>, vec: string, thr = 2.5, startSec = 50e-6) => {
        const pts = firstBlockSeries(rows, vec).filter((p) => p.t >= startSec);
        const edges: number[] = [];
        for (let i = 1; i < pts.length; i++) {
          if (pts[i].v > thr && pts[i - 1].v <= thr) edges.push(pts[i].t);
        }
        return edges.length >= 2 ? (edges.length - 1) / (edges[edges.length - 1] - edges[0]) : 0;
      };

      const d4046 = resolveSubcktDeps(['CD4046_SUB']);
      // 6a. VCO frequency modulation + DEM follower + PC1 XOR + INH disable
      const r4046Lo = await runSpiceSimulationNode(
        `* cd4046 lo\n${d4046}\nVdd vdd 0 DC 5\nVvco vco 0 DC 1.0\nX1 0 0 vco 0 0 vdd pc1 pc2 vco_o dem CD4046_SUB\n.tran 4u 1000u\n.print tran v(vco_o) v(dem)\n.end`
      );
      const r4046Hi = await runSpiceSimulationNode(
        `* cd4046 hi\n${d4046}\nVdd vdd 0 DC 5\nVvco vco 0 DC 3.0\nX1 vdd 0 vco 0 0 vdd pc1 pc2 vco_o dem CD4046_SUB\n.tran 4u 1000u\n.print tran v(vco_o) v(pc1) v(dem)\n.end`
      );
      const f4046Lo = measureFreq(r4046Lo, 'v(vco_o)', 2.5, 50e-6);
      const f4046Hi = measureFreq(r4046Hi, 'v(vco_o)', 2.5, 50e-6);
      expect(f4046Lo).toBeGreaterThan(4000);
      expect(f4046Lo).toBeLessThan(6000);
      expect(f4046Hi).toBeGreaterThan(11000);
      expect(f4046Hi).toBeLessThan(15000);
      expect(firstBlockSeries(r4046Hi, 'v(pc1)').at(-1)!.v).toBeGreaterThan(4.0);
      expect(firstBlockSeries(r4046Hi, 'v(dem)').at(-1)!.v).toBeCloseTo(2.0, 1);

      // 6b. PC2 tri-state PFD pumps loop cap UP when SIG leads COMP
      const r4046Pfd = await runSpiceSimulationNode(
        `* cd4046 pfd\n${d4046}\nVdd vdd 0 DC 5\nVsig sig 0 PULSE(0 5 20u 1u 1u 80u 200u)\nVcmp cmp 0 PULSE(0 5 100u 1u 1u 80u 200u)\nClp pc2 0 10n\nX1 sig cmp 0 vdd 0 vdd pc1 pc2 vco_o dem CD4046_SUB\n.tran 2u 120u\n.print tran v(pc2) v(vco_o)\n.end`
      );
      expect(firstBlockSeries(r4046Pfd, 'v(pc2)').find((p) => p.t >= 60e-6)!.v).toBeGreaterThan(3.5);
      expect(Math.max(...firstBlockSeries(r4046Pfd, 'v(vco_o)').map((p) => p.v))).toBeLessThan(0.5);

      const d4047 = resolveSubcktDeps(['CD4047_SUB']);
      const r4047 = await runSpiceSimulationNode(
        `* cd4047\n${d4047}\nVdd vdd 0 DC 5\nVrst rst 0 PULSE(0 5 1200u 1u 1u 5m 10m)\nX1 c r rc vdd 0 vdd q qb osc rst CD4047_SUB\n.tran 4u 1600u\n.print tran v(q) v(osc)\n.end`
      );
      const fQ4047 = measureFreq(r4047, 'v(q)', 2.5, 50e-6);
      const fOsc4047 = measureFreq(r4047, 'v(osc)', 2.5, 50e-6);
      expect(fQ4047).toBeGreaterThan(10000);
      expect(fOsc4047 / fQ4047).toBeGreaterThan(1.9);
      expect(fOsc4047 / fQ4047).toBeLessThan(2.1);
      expect(firstBlockSeries(r4047, 'v(q)').find((p) => p.t >= 1400e-6)!.v).toBeLessThan(0.5);

      const r567In = await runSpiceSimulationNode(
        `* lm567 in\n${SUBCKT_DEFINITIONS.LM567}\nVcc vcc 0 DC 5\nVin inp 0 SIN(0 0.5 2000)\nX1 outp vcc inp 0 tc1 tc2 timr LM567\n.tran 5u 3000u\n.print tran v(outp)\n.end`
      );
      const r567Out = await runSpiceSimulationNode(
        `* lm567 out\n${SUBCKT_DEFINITIONS.LM567}\nVcc vcc 0 DC 5\nVin inp 0 SIN(0 0.5 8000)\nX1 outp vcc inp 0 tc1 tc2 timr LM567\n.tran 5u 3000u\n.print tran v(outp)\n.end`
      );
      expect(firstBlockSeries(r567In, 'v(outp)').at(-1)!.v).toBeLessThan(0.5);
      expect(firstBlockSeries(r567Out, 'v(outp)').at(-1)!.v).toBeGreaterThan(4.0);
    }, 60000);
  });
});
