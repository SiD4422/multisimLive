import type { SchematicComponent } from '../../store/useSchematicStore';
import { parseSpiceToFloat } from './parseSpiceToFloat';

export interface ComponentNetlistResult {
  line: string;
  subckts: string[];
}

import { SUBCKT_DEFINITIONS } from './subcktDefinitions';

export { SUBCKT_DEFINITIONS };

export function getSubcktDefinitions(): Record<string, string> {
  return SUBCKT_DEFINITIONS;
}

export function getComponentNetlist(comp: SchematicComponent, nodes: string[]): ComponentNetlistResult | null {
  switch (comp.type) {
    case 'switch_spst': {
      const isClosed = comp.props?.closed === true;
      const resistance = isClosed ? (comp.props?.r_on ?? 0.001) : (comp.props?.r_off ?? 1e8);
      const safeId = comp.id.replace(/[^a-zA-Z0-9]/g, '');
      const [nA = '0', nB = '0'] = nodes;
      return {
        line: `R${safeId} ${nA} ${nB} ${resistance}`,
        subckts: []
      };
    }
    case 'potentiometer': {
      const total = comp.props?.total_resistance ?? 10000;
      const pct = Math.max(0.1, Math.min(99.9, comp.props?.wiper_position ?? 50));
      const rTop = Math.max(0.001, total * pct / 100);
      const rBot = Math.max(0.001, total * (100 - pct) / 100);
      const safeId = comp.id.replace(/[^a-zA-Z0-9]/g, '');
      const n0 = nodes[0] || '0';
      const n1 = nodes[1] || '0';
      const n2 = nodes[2] || '0';
      return {
        line: [
          `RA${safeId} ${n0} ${n2} ${rTop}`,
          `RB${safeId} ${n2} ${n1} ${rBot}`,
        ].join('\n'),
        subckts: []
      };
    }
    case 'logic_nand2': {
      const [a = '0', b = '0', y = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${y} ${gnd} NAND2`,
        subckts: [SUBCKT_DEFINITIONS.NAND2]
      };
    }
    case 'logic_nor2': {
      const [a = '0', b = '0', y = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${y} ${gnd} NOR2`,
        subckts: [SUBCKT_DEFINITIONS.NOR2]
      };
    }
    case 'logic_not': {
      const [a = '0', y = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${y} ${gnd} NOT1`,
        subckts: [SUBCKT_DEFINITIONS.NOT1]
      };
    }
    case 'logic_and2': {
      const [a = '0', b = '0', y = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${y} ${gnd} AND2`,
        subckts: [SUBCKT_DEFINITIONS.AND2]
      };
    }
    case 'logic_or2': {
      const [a = '0', b = '0', y = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${y} ${gnd} OR2`,
        subckts: [SUBCKT_DEFINITIONS.OR2]
      };
    }
    case 'logic_xor2': {
      const [a = '0', b = '0', y = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${y} ${gnd} XOR2`,
        subckts: [SUBCKT_DEFINITIONS.XOR2]
      };
    }
    case 'ic_lm358': {
      const [
        in1p = '0', in1m = '0', out1 = '0',
        in2p = '0', in2m = '0', out2 = '0',
        vcc = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${in1p} ${in1m} ${out1} ${in2p} ${in2m} ${out2} ${vcc} ${gnd} LM358`,
        subckts: [SUBCKT_DEFINITIONS.UA741_SUB, SUBCKT_DEFINITIONS.LM358]
      };
    }
    case 'ic_lm555': {
      const [
        gnd = '0', trig = '0', out = '0', reset = '0',
        vcc = '0', dis = '0', thr = '0', ctrl = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${gnd} ${trig} ${out} ${reset} ${vcc} ${dis} ${thr} ${ctrl} LM555_BEHAVIORAL`,
        subckts: [SUBCKT_DEFINITIONS.LM555_BEHAVIORAL]
      };
    }
    case 'ic_lm317': {
      const [adj = '0', out = '0', inNode = '0'] = nodes;
      return {
        line: `X_${comp.id} ${adj} ${out} ${inNode} LM317_REG`,
        subckts: [SUBCKT_DEFINITIONS.LM317_REG]
      };
    }
    case 'ic_zener_ref': {
      const [ref = '0', cathode = '0', anode = '0'] = nodes;
      return {
        line: `X_${comp.id} ${ref} ${cathode} ${anode} TL431_REF`,
        subckts: [SUBCKT_DEFINITIONS.TL431_REF]
      };
    }

    // â”€â”€ Discrete Semiconductors â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    case 'bjt_npn': {
      const [b = '0', c = '0', e = '0'] = nodes;
      return {
        line: `X_${comp.id} ${b} ${c} ${e} BJT_NPN`,
        subckts: [SUBCKT_DEFINITIONS.BJT_NPN]
      };
    }
    case 'bjt_pnp': {
      const [b = '0', c = '0', e = '0'] = nodes;
      return {
        line: `X_${comp.id} ${b} ${c} ${e} BJT_PNP`,
        subckts: [SUBCKT_DEFINITIONS.BJT_PNP]
      };
    }
    case 'mosfet_n': {
      const [g = '0', d = '0', s = '0'] = nodes;
      const partVal = String(comp.props?.value || comp.value || '').toUpperCase();
      if (partVal.includes('IRF540')) {
        return {
          line: `X_${comp.id} ${g} ${d} ${s} NMOS_IRF540_SUB`,
          subckts: [SUBCKT_DEFINITIONS.NMOS_IRF540_SUB]
        };
      }
      return {
        line: `X_${comp.id} ${g} ${d} ${s} NMOS_2N7000_SUB`,
        subckts: [SUBCKT_DEFINITIONS.NMOS_2N7000_SUB]
      };
    }
    case 'mosfet_p': {
      const [g = '0', d = '0', s = '0'] = nodes;
      return {
        line: `X_${comp.id} ${g} ${d} ${s} PMOS_IRF9540_SUB`,
        subckts: [SUBCKT_DEFINITIONS.PMOS_IRF9540_SUB]
      };
    }
    case 'mosfet_2n7000': {
      const [g = '0', d = '0', s = '0'] = nodes;
      return { line: `X_${comp.id} ${g} ${d} ${s} NMOS_2N7000_SUB`, subckts: [SUBCKT_DEFINITIONS.NMOS_2N7000_SUB] };
    }
    case 'mosfet_irf540': {
      const [g = '0', d = '0', s = '0'] = nodes;
      return { line: `X_${comp.id} ${g} ${d} ${s} NMOS_IRF540_SUB`, subckts: [SUBCKT_DEFINITIONS.NMOS_IRF540_SUB] };
    }
    case 'mosfet_irf9540': {
      const [g = '0', d = '0', s = '0'] = nodes;
      return { line: `X_${comp.id} ${g} ${d} ${s} PMOS_IRF9540_SUB`, subckts: [SUBCKT_DEFINITIONS.PMOS_IRF9540_SUB] };
    }
    case 'ic_tl072': {
      const [in1n='0', in1p='0', out1='0', in2p='0', in2n='0', out2='0', vcc='0', vee='0'] = nodes;
      return { line: `X_${comp.id} ${in1n} ${in1p} ${out1} ${in2p} ${in2n} ${out2} ${vcc} ${vee} OPAMP_TL072_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_TL072_SUB] };
    }
    case 'diode_bzx55c3v3': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} DBZX55C3V3_SUB`, subckts: [SUBCKT_DEFINITIONS.DBZX55C3V3_SUB] };
    }
    case 'diode_bzx55c4v7': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} DBZX55C4V7_SUB`, subckts: [SUBCKT_DEFINITIONS.DBZX55C4V7_SUB] };
    }
    case 'diode_bzx55c6v8': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} DBZX55C6V8_SUB`, subckts: [SUBCKT_DEFINITIONS.DBZX55C6V8_SUB] };
    }
    case 'diode_bzx55c9v1': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} DBZX55C9V1_SUB`, subckts: [SUBCKT_DEFINITIONS.DBZX55C9V1_SUB] };
    }
    case 'diode_bzx55c12': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} DBZX55C12_SUB`, subckts: [SUBCKT_DEFINITIONS.DBZX55C12_SUB] };
    }
    case 'schottky_diode': {
      const [a = '0', k = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${k} SCHOTTKY`,
        subckts: [SUBCKT_DEFINITIONS.SCHOTTKY]
      };
    }

    // â”€â”€ Additional Linear ICs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    case 'ic_lm741': {
      const [inp = '0', inm = '0', vcc = '0', vee = '0', out = '0'] = nodes;
      return {
        line: `X_${comp.id} ${inp} ${inm} ${vcc} ${vee} ${out} LM741`,
        subckts: [SUBCKT_DEFINITIONS.UA741_SUB, SUBCKT_DEFINITIONS.LM741]
      };
    }
    case 'ic_lm324': {
      const [
        in1p = '0', in1m = '0', out1 = '0',
        in2p = '0', in2m = '0', out2 = '0',
        vcc = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${in1p} ${in1m} ${out1} ${in2p} ${in2m} ${out2} ${vcc} ${gnd} LM324`,
        subckts: [SUBCKT_DEFINITIONS.UA741_SUB, SUBCKT_DEFINITIONS.LM324]
      };
    }
    case 'ic_ne5532': {
      const [
        in1p = '0', in1m = '0', out1 = '0',
        in2p = '0', in2m = '0', out2 = '0',
        vcc = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${in1p} ${in1m} ${out1} ${in2p} ${in2m} ${out2} ${vcc} ${gnd} NE5532`,
        subckts: [SUBCKT_DEFINITIONS.UA741_SUB, SUBCKT_DEFINITIONS.NE5532]
      };
    }
    case 'ic_7474': {
      const [
        d = '0', clk = '0', pre = '0', clr = '0',
        q = '0', qb = '0', vcc = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${d} ${clk} ${pre} ${clr} ${q} ${qb} ${vcc} ${gnd} DFF_7474`,
        subckts: [SUBCKT_DEFINITIONS.DFF_7474]
      };
    }
    case 'ic_l293d': {
      const [
        en1 = '0', in1 = '0', out1 = '0',
        out2 = '0', in2 = '0',
        vcc1 = '0', vcc2 = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${en1} ${in1} ${out1} ${out2} ${in2} ${vcc1} ${vcc2} ${gnd} L293D`,
        subckts: [SUBCKT_DEFINITIONS.L293D]
      };
    }

    // â”€â”€ Common Discrete Diodes & Passives â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    case 'led': {
      const [a = '0', k = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${k} LED_MODEL`,
        subckts: [SUBCKT_DEFINITIONS.LED_MODEL]
      };
    }
    case 'zener_diode': {
      const [a = '0', k = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${k} ZENER`,
        subckts: [SUBCKT_DEFINITIONS.ZENER]
      };
    }
    case 'crystal': {
      const [p1 = '0', p2 = '0'] = nodes;
      return {
        line: `X_${comp.id} ${p1} ${p2} CRYSTAL`,
        subckts: [SUBCKT_DEFINITIONS.CRYSTAL]
      };
    }
    case 'variable_capacitor': {
      const cap = comp.props?.capacitance ?? 30e-12;
      const safeId = comp.id.replace(/[^a-zA-Z0-9]/g, '');
      const [p1 = '0', p2 = '0'] = nodes;
      return {
        line: `C${safeId} ${p1} ${p2} ${cap}`,
        subckts: []
      };
    }
    case 'relay_spdt': {
      const [coilP = '0', coilN = '0', com = '0', no = '0', nc = '0'] = nodes;
      return {
        line: `X_${comp.id} ${coilP} ${coilN} ${com} ${no} ${nc} RELAY_SPDT`,
        subckts: [SUBCKT_DEFINITIONS.RELAY_SPDT]
      };
    }

    // â”€â”€ Additional ICs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    case 'ic_lm386': {
      const [inp = '0', inm = '0', vs = '0', gnd = '0', out = '0', gain = '0'] = nodes;
      return {
        line: `X_${comp.id} ${inp} ${inm} ${vs} ${gnd} ${out} ${gain} LM386`,
        subckts: [SUBCKT_DEFINITIONS.LM386]
      };
    }
    case 'ic_lm393': {
      const [
        in1p = '0', in1m = '0', out1 = '0',
        in2p = '0', in2m = '0', out2 = '0',
        vcc = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${in1p} ${in1m} ${out1} ${in2p} ${in2m} ${out2} ${vcc} ${gnd} LM393`,
        subckts: [SUBCKT_DEFINITIONS.LM393]
      };
    }
    case 'ic_7490': {
      const [
        clka = '0', clkb = '0', r01 = '0', r02 = '0',
        qa = '0', qb = '0', qc = '0', qd = '0',
        vcc = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${clka} ${clkb} ${r01} ${r02} ${qa} ${qb} ${qc} ${qd} ${vcc} ${gnd} CTR_7490`,
        subckts: [SUBCKT_DEFINITIONS.DFF_NEG_INT, SUBCKT_DEFINITIONS.CTR_7490]
      };
    }
    case 'ic_uln2003': {
      const [
        in1 = '0', in2 = '0', in3 = '0', in4 = '0',
        out1 = '0', out2 = '0', out3 = '0', out4 = '0',
        com = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${in1} ${in2} ${in3} ${in4} ${out1} ${out2} ${out3} ${out4} ${com} ${gnd} ULN2003`,
        subckts: [SUBCKT_DEFINITIONS.ULN2003]
      };
    }
    case 'ic_74hc595': {
      const [
        ser = '0', srclk = '0', rclk = '0', srclr = '0',
        oe = '0', q7s = '0', vcc = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${ser} ${srclk} ${rclk} ${srclr} ${oe} ${q7s} ${vcc} ${gnd} SR_74HC595`,
        subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.SR_74HC595]
      };
    }

    // â”€â”€ Fixed Voltage Regulators (78xx) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    case 'ic_7805': {
      const [inN = '0', gnd = '0', out = '0'] = nodes;
      return {
        line: `X_${comp.id} ${inN} ${gnd} ${out} REG_7805`,
        subckts: [SUBCKT_DEFINITIONS.REG_7805]
      };
    }
    case 'ic_7812': {
      const [inN = '0', gnd = '0', out = '0'] = nodes;
      return {
        line: `X_${comp.id} ${inN} ${gnd} ${out} REG_7812`,
        subckts: [SUBCKT_DEFINITIONS.REG_7812]
      };
    }

    // â”€â”€ Sensors â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    case 'thermistor': {
      const resistance = comp.props?.resistance ?? 10000;
      const safeId = comp.id.replace(/[^a-zA-Z0-9]/g, '');
      const [p1 = '0', p2 = '0'] = nodes;
      return {
        line: `B${safeId} ${p1} ${p2} I = V(${p1},${p2}) / (${resistance} * exp(3950 * (1 / max(150, temper + 273.15) - 1 / 298.15)))`,
        subckts: []
      };
    }

    // â”€â”€ Additional ICs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    case 'ic_7447': {
      const [
        a = '0', b = '0', c = '0', d = '0',
        oa = '0', ob = '0', oc = '0', od = '0', oe = '0', of2 = '0', og = '0',
        vcc = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${c} ${d} ${oa} ${ob} ${oc} ${od} ${oe} ${of2} ${og} ${vcc} ${gnd} DEC_7447`,
        subckts: [SUBCKT_DEFINITIONS.DEC_7447]
      };
    }
    case 'ic_74hc245': {
      const [
        dir = '0', oe = '0', a1 = '0', a2 = '0',
        b1 = '0', b2 = '0', vcc = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${dir} ${oe} ${a1} ${a2} ${b1} ${b2} ${vcc} ${gnd} BUF_74HC245`,
        subckts: [SUBCKT_DEFINITIONS.BUF_74HC245]
      };
    }
    case 'ic_max232': {
      const [
        t1in = '0', t2in = '0', r1out = '0', r2out = '0',
        t1out = '0', t2out = '0', r1in = '0', r2in = '0',
        vcc = '0', gnd = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${t1in} ${t2in} ${r1out} ${r2out} ${t1out} ${t2out} ${r1in} ${r2in} ${vcc} ${gnd} MAX232`,
        subckts: [SUBCKT_DEFINITIONS.MAX232]
      };
    }
    case 'ic_tl074': {
      const [
        in1p = '0', in1m = '0', out1 = '0',
        in2p = '0', in2m = '0', out2 = '0',
        vcc = '0', vee = '0'
      ] = nodes;
      return {
        line: `X_${comp.id} ${in1p} ${in1m} ${out1} ${in2p} ${in2m} ${out2} ${vcc} ${vee} TL074`,
        subckts: [SUBCKT_DEFINITIONS.UA741_SUB, SUBCKT_DEFINITIONS.TL074]
      };
    }
    case 'ic_ad620': {
      const [inp = '0', inm = '0', rg1 = '0', rg2 = '0', ref = '0', out = '0', vcc = '0', vee = '0'] = nodes;
      return {
        line: `X_${comp.id} ${inp} ${inm} ${rg1} ${rg2} ${ref} ${out} ${vcc} ${vee} AD620`,
        subckts: [SUBCKT_DEFINITIONS.AD620]
      };
    }
    case 'ic_ne566': {
      const [gnd = '0', modv = '0', sqout = '0', triout = '0', rtim = '0', ctim = '0', vcc = '0'] = nodes;
      return {
        line: `X_${comp.id} ${gnd} ${modv} ${sqout} ${triout} ${rtim} ${ctim} ${vcc} NE566`,
        subckts: [SUBCKT_DEFINITIONS.NE566]
      };
    }
    case 'ic_cd4017': {
      const [clk = '0', clkinh = '0', rst = '0', q0 = '0', q1 = '0', q2 = '0', q3 = '0', q4 = '0', co = '0', vdd = '0', vss = '0'] = nodes;
      return {
        line: `X_${comp.id} ${clk} ${clkinh} ${rst} ${q0} ${q1} ${q2} ${q3} ${q4} ${co} ${vdd} ${vss} CD4017`,
        subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.CD4017]
      };
    }

    // â”€â”€ Isolation, Protection & Power â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    case 'optocoupler_4n35': {
      const [a = '0', k = '0', c = '0', e = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${k} ${c} ${e} OC_4N35`,
        subckts: [SUBCKT_DEFINITIONS.OC_4N35]
      };
    }
    case 'varistor': {
      const [p1 = '0', p2 = '0'] = nodes;
      return {
        line: `X_${comp.id} ${p1} ${p2} VARISTOR`,
        subckts: [SUBCKT_DEFINITIONS.VARISTOR]
      };
    }
    case 'ic_lm2596': {
      const [vin = '0', vout = '0', fb = '0', on_off = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${vin} ${vout} ${fb} ${on_off} ${gnd} LM2596`,
        subckts: [SUBCKT_DEFINITIONS.LM2596]
      };
    }
    case 'ic_ir2110': {
      const [hin = '0', lin = '0', sd = '0', vdd = '0', ho = '0', vs = '0', vb = '0', lo = '0', vcc = '0', com = '0'] = nodes;
      return {
        line: `X_${comp.id} ${hin} ${lin} ${sd} ${vdd} ${ho} ${vs} ${vb} ${lo} ${vcc} ${com} IR2110`,
        subckts: [SUBCKT_DEFINITIONS.IR2110]
      };
    }
    case 'ic_acs712': {
      const [ip1 = '0', ip2 = '0', vout = '0', vcc = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${ip1} ${ip2} ${vout} ${vcc} ${gnd} ACS712`,
        subckts: [SUBCKT_DEFINITIONS.ACS712]
      };
    }
    case 'ic_lm567': {
      const [out = '0', vcc = '0', inp = '0', gnd = '0', tc1 = '0', tc2 = '0', timr = '0'] = nodes;
      return {
        line: `X_${comp.id} ${out} ${vcc} ${inp} ${gnd} ${tc1} ${tc2} ${timr} LM567`,
        subckts: [SUBCKT_DEFINITIONS.LM567]
      };
    }
    case 'ic_cd4051': {
      const [a = '0', b = '0', c = '0', inh = '0', z = '0', y0 = '0', y1 = '0', y2 = '0', y3 = '0', vdd = '0', vss = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${c} ${inh} ${z} ${y0} ${y1} ${y2} ${y3} ${vdd} ${vss} CD4051`,
        subckts: [SUBCKT_DEFINITIONS.CD4051]
      };
    }
    case 'ic_74hc32': {
      const [a = '0', b = '0', y = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${y} ${gnd} HC32`,
        subckts: [SUBCKT_DEFINITIONS.HC32]
      };
    }
    case 'ic_tca9548': {
      const [sda = '0', scl = '0', rst = '0', sd0 = '0', sc0 = '0', sd1 = '0', sc1 = '0', vcc = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${sda} ${scl} ${rst} ${sd0} ${sc0} ${sd1} ${sc1} ${vcc} ${gnd} TCA9548`,
        subckts: [SUBCKT_DEFINITIONS.TCA9548]
      };
    }
    case 'ic_atmega328': {
      const [vcc = '0', gnd = '0', reset = '0', rxd = '0', txd = '0', mosi = '0', miso = '0', sck = '0', sda = '0', scl = '0'] = nodes;
      return {
        line: `X_${comp.id} ${vcc} ${gnd} ${reset} ${rxd} ${txd} ${mosi} ${miso} ${sck} ${sda} ${scl} ATMEGA328`,
        subckts: [SUBCKT_DEFINITIONS.ATMEGA328]
      };
    }

    case 'triac': {
      const [mt1 = '0', mt2 = '0', g = '0'] = nodes;
      return {
        line: `X_${comp.id} ${mt1} ${mt2} ${g} TRIAC`,
        subckts: [SUBCKT_DEFINITIONS.TRIAC]
      };
    }
    case 'DIAC':
    case 'diac': {
      const [a1 = '0', a2 = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a1} ${a2} DIAC`,
        subckts: [SUBCKT_DEFINITIONS.DIAC]
      };
    }
    case 'igbt_n': {
      const [g = '0', c = '0', e = '0'] = nodes;
      return {
        line: `X_${comp.id} ${g} ${c} ${e} IGBT_N`,
        subckts: [SUBCKT_DEFINITIONS.IGBT_N]
      };
    }
    case 'photo_resistor': {
      const [p1 = '0', p2 = '0'] = nodes;
      return {
        line: `R_${comp.id.replace(/[^a-zA-Z0-9]/g, '')} ${p1} ${p2} ${(() => { const v = parseSpiceToFloat(String(comp.props?.resistance ?? comp.value ?? '10k')); return v > 0 ? v : 10000; })()}`,
        subckts: []
      };
    }
    case 'ic_lm311': {
      const [inp = '0', inn = '0', out = '0', vcc = '0', vee = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${inp} ${inn} ${out} ${vcc} ${vee} ${gnd} LM311`,
        subckts: [SUBCKT_DEFINITIONS.LM311]
      };
    }
    case 'ic_l298n': {
      const [in1 = '0', in2 = '0', ena = '0', in3 = '0', in4 = '0', enb = '0', out1 = '0', out2 = '0', out3 = '0', out4 = '0', vcc = '0', vss = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${in1} ${in2} ${ena} ${in3} ${in4} ${enb} ${out1} ${out2} ${out3} ${out4} ${vcc} ${vss} ${gnd} L298N`,
        subckts: [SUBCKT_DEFINITIONS.L298N]
      };
    }
    case 'ic_74hc08': {
      const [a = '0', b = '0', y = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${y} ${gnd} HC08`,
        subckts: [SUBCKT_DEFINITIONS.HC08]
      };
    }
    case 'ic_74hc00': {
      const [a = '0', b = '0', y = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${y} ${gnd} HC00`,
        subckts: [SUBCKT_DEFINITIONS.HC00]
      };
    }
    case 'ic_ds18b20': {
      const [gnd = '0', dq = '0', vdd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${gnd} ${dq} ${vdd} DS18B20`,
        subckts: [SUBCKT_DEFINITIONS.DS18B20]
      };
    }
    case 'ic_sg3525': {
      const [inv = '0', ninv = '0', sync = '0', osc = '0', sd = '0', ss = '0', outa = '0', outb = '0', vcc = '0', gnd = '0', vref = '0'] = nodes;
      return {
        line: `X_${comp.id} ${inv} ${ninv} ${sync} ${osc} ${sd} ${ss} ${outa} ${outb} ${vcc} ${gnd} ${vref} SG3525`,
        subckts: [SUBCKT_DEFINITIONS.SG3525]
      };
    }

    case 'tunnel_diode': {
      const [a = '0', k = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${k} TUNNEL_DIODE`,
        subckts: [SUBCKT_DEFINITIONS.TUNNEL_DIODE]
      };
    }
    case 'ic_74hc04': {
      const [a = '0', y = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${y} ${gnd} HC04`,
        subckts: [SUBCKT_DEFINITIONS.HC04]
      };
    }
    case 'ic_74hc138': {
      const [a = '0', b = '0', c = '0', g1 = '0', g2a = '0', g2b = '0', y0 = '0', y1 = '0', y2 = '0', y3 = '0', y4 = '0', y5 = '0', y6 = '0', y7 = '0', vcc = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${a} ${b} ${c} ${g1} ${g2a} ${g2b} ${y0} ${y1} ${y2} ${y3} ${y4} ${y5} ${y6} ${y7} ${vcc} ${gnd} HC138`,
        subckts: [SUBCKT_DEFINITIONS.HC138]
      };
    }
    case 'ic_74hc148': {
      const [i0 = '0', i1 = '0', i2 = '0', i3 = '0', i4 = '0', i5 = '0', i6 = '0', i7 = '0', ei = '0', a0 = '0', a1 = '0', a2 = '0', gs = '0', eo = '0', vcc = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${i0} ${i1} ${i2} ${i3} ${i4} ${i5} ${i6} ${i7} ${ei} ${a0} ${a1} ${a2} ${gs} ${eo} ${vcc} ${gnd} HC148`,
        subckts: [SUBCKT_DEFINITIONS.HC148]
      };
    }
    case 'ic_ne5534': {
      const [inp = '0', inn = '0', outp = '0', vcc = '0', vee = '0', compPin = '0'] = nodes;
      return {
        line: `X_${comp.id} ${inp} ${inn} ${outp} ${vcc} ${vee} ${compPin} NE5534`,
        subckts: [SUBCKT_DEFINITIONS.NE5534]
      };
    }
    case 'ic_lm337': {
      const [inp = '0', out = '0', adj = '0'] = nodes;
      return {
        line: `X_${comp.id} ${inp} ${out} ${adj} LM337`,
        subckts: [SUBCKT_DEFINITIONS.LM337]
      };
    }
    case 'ic_max7219': {
      const [din = '0', clk = '0', cs = '0', dout = '0', vcc = '0', gnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${din} ${clk} ${cs} ${dout} ${vcc} ${gnd} MAX7219`,
        subckts: [SUBCKT_DEFINITIONS.MAX7219]
      };
    }
    case 'ic_cd4060': {
      const [osc1 = '0', osc2 = '0', rst = '0', q4 = '0', q5 = '0', q6 = '0', q7 = '0', q8 = '0', q9 = '0', q10 = '0', q14 = '0', vdd = '0', vss = '0'] = nodes;
      return {
        line: `X_${comp.id} ${osc1} ${osc2} ${rst} ${q4} ${q5} ${q6} ${q7} ${q8} ${q9} ${q10} ${q14} ${vdd} ${vss} CD4060`,
        subckts: [SUBCKT_DEFINITIONS.DFF_NEG_INT, SUBCKT_DEFINITIONS.CD4060]
      };
    }
    case 'ic_mcp3208': {
      const [ch0 = '0', ch1 = '0', ch2 = '0', ch3 = '0', ch4 = '0', ch5 = '0', ch6 = '0', ch7 = '0', cs = '0', din = '0', dout = '0', clk = '0', vref = '0', vdd = '0', agnd = '0', dgnd = '0'] = nodes;
      return {
        line: `X_${comp.id} ${ch0} ${ch1} ${ch2} ${ch3} ${ch4} ${ch5} ${ch6} ${ch7} ${cs} ${din} ${dout} ${clk} ${vref} ${vdd} ${agnd} ${dgnd} MCP3208`,
        subckts: [SUBCKT_DEFINITIONS.MCP3208]
      };
    }

    case 'npn_darlington': {
      const [b = '0', c = '0', e = '0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} NPN_DARL`, subckts: [SUBCKT_DEFINITIONS.NPN_DARL] };
    }
    case 'pnp_darlington': {
      const [b = '0', c = '0', e = '0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} PNP_DARL`, subckts: [SUBCKT_DEFINITIONS.PNP_DARL] };
    }
    case 'ic_lm35': {
      const [vcc = '0', outp = '0', gnd = '0'] = nodes;
      return { line: `X_${comp.id} ${vcc} ${outp} ${gnd} LM35`, subckts: [SUBCKT_DEFINITIONS.LM35] };
    }
    case 'hall_sensor': {
      const [vcc = '0', gnd = '0', outp = '0'] = nodes;
      return { line: `X_${comp.id} ${vcc} ${gnd} ${outp} HALL_A3144`, subckts: [SUBCKT_DEFINITIONS.HALL_A3144] };
    }
    case 'ic_74hc573': {
      const [d0='0',d1='0',d2='0',d3='0',d4='0',d5='0',d6='0',d7='0',le='0',oe='0',q0='0',q1='0',q2='0',q3='0',q4='0',q5='0',q6='0',q7='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${d0} ${d1} ${d2} ${d3} ${d4} ${d5} ${d6} ${d7} ${le} ${oe} ${q0} ${q1} ${q2} ${q3} ${q4} ${q5} ${q6} ${q7} ${vcc} ${gnd} HC573`, subckts: [SUBCKT_DEFINITIONS.DLATCH_INT, SUBCKT_DEFINITIONS.HC573] };
    }
    case 'ic_74hc165': {
      const [pl='0',clkp='0',ce='0',ser='0',ap='0',bp='0',cp='0',dp='0',ep='0',fp='0',gp='0',hp='0',qh='0',qhn='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${pl} ${clkp} ${ce} ${ser} ${ap} ${bp} ${cp} ${dp} ${ep} ${fp} ${gp} ${hp} ${qh} ${qhn} ${vcc} ${gnd} HC165`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC165] };
    }
    case 'ic_pcf8574': {
      const [sda='0',scl='0',a0='0',a1='0',a2='0',intn='0',p0='0',p1='0',p2='0',p3='0',p4='0',p5='0',p6='0',p7='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${sda} ${scl} ${a0} ${a1} ${a2} ${intn} ${p0} ${p1} ${p2} ${p3} ${p4} ${p5} ${p6} ${p7} ${vcc} ${gnd} PCF8574`, subckts: [SUBCKT_DEFINITIONS.PCF8574] };
    }
    case 'ic_esp8266': {
      const [tx='0',rx='0',rst='0',en='0',gpio0='0',gpio2='0',adc='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${tx} ${rx} ${rst} ${en} ${gpio0} ${gpio2} ${adc} ${vcc} ${gnd} ESP8266`, subckts: [SUBCKT_DEFINITIONS.ESP8266] };
    }
    case 'ic_74hc86': {
      const [a = '0', b = '0', y = '0', gnd = '0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${y} ${gnd} HC86`, subckts: [SUBCKT_DEFINITIONS.HC86] };
    }
    case 'ic_uc3842': {
      const [comp2='0',fb='0',isns='0',rt='0',gnd='0',outp='0',vcc='0',vref='0'] = nodes;
      return { line: `X_${comp.id} ${comp2} ${fb} ${isns} ${rt} ${gnd} ${outp} ${vcc} ${vref} UC3842`, subckts: [SUBCKT_DEFINITIONS.UC3842] };
    }

    case 'scr': {
      const [a='0',k='0',g='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} ${g} SCR`, subckts: [SUBCKT_DEFINITIONS.SCR] };
    }
    case 'jfet_n': {
      const [gp='0',d='0',s='0'] = nodes;
      return { line: `X_${comp.id} ${gp} ${d} ${s} JFET_N`, subckts: [SUBCKT_DEFINITIONS.JFET_N] };
    }
    case 'jfet_p': {
      const [gp='0',d='0',s='0'] = nodes;
      return { line: `X_${comp.id} ${gp} ${d} ${s} JFET_P`, subckts: [SUBCKT_DEFINITIONS.JFET_P] };
    }
    case 'ic_74hc244': {
      const [a1='0',a2='0',a3='0',a4='0',a5='0',a6='0',a7='0',a8='0',oe1='0',y1='0',y2='0',y3='0',y4='0',y5='0',y6='0',y7='0',y8='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${a2} ${a3} ${a4} ${a5} ${a6} ${a7} ${a8} ${oe1} ${y1} ${y2} ${y3} ${y4} ${y5} ${y6} ${y7} ${y8} ${vcc} ${gnd} HC244`, subckts: [SUBCKT_DEFINITIONS.HC244] };
    }
    case 'ic_74hc374': {
      const [d1='0',d2='0',d3='0',d4='0',d5='0',d6='0',d7='0',d8='0',clk='0',oe='0',q1='0',q2='0',q3='0',q4='0',q5='0',q6='0',q7='0',q8='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${d1} ${d2} ${d3} ${d4} ${d5} ${d6} ${d7} ${d8} ${clk} ${oe} ${q1} ${q2} ${q3} ${q4} ${q5} ${q6} ${q7} ${q8} ${vcc} ${gnd} HC374`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC374] };
    }
    case 'ic_74hc151': {
      const [d0='0',d1='0',d2='0',d3='0',d4='0',d5='0',d6='0',d7='0',s0='0',s1='0',s2='0',en='0',y='0',w='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${d0} ${d1} ${d2} ${d3} ${d4} ${d5} ${d6} ${d7} ${s0} ${s1} ${s2} ${en} ${y} ${w} ${vcc} ${gnd} HC151`, subckts: [SUBCKT_DEFINITIONS.HC151] };
    }
    case 'ic_74hc283': {
      const [a1='0',a2='0',a3='0',a4='0',b1='0',b2='0',b3='0',b4='0',c0='0',s1='0',s2='0',s3='0',s4='0',c4='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${a2} ${a3} ${a4} ${b1} ${b2} ${b3} ${b4} ${c0} ${s1} ${s2} ${s3} ${s4} ${c4} ${vcc} ${gnd} HC283`, subckts: [SUBCKT_DEFINITIONS.HC283] };
    }
    case 'ic_mcp4725': {
      const [sda='0',scl='0',a0='0',vout='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${sda} ${scl} ${a0} ${vout} ${vcc} ${gnd} MCP4725`, subckts: [SUBCKT_DEFINITIONS.MCP4725] };
    }
    case 'ic_ina219': {
      const [inp='0',inn='0',sda='0',scl='0',a0='0',a1='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${inp} ${inn} ${sda} ${scl} ${a0} ${a1} ${vcc} ${gnd} INA219`, subckts: [SUBCKT_DEFINITIONS.INA219] };
    }
    case 'ic_nrf24l01': {
      const [ce='0',csn='0',sck='0',mosi='0',miso='0',irq='0',vcc='0',gnd='0'] = nodes;
      return { line: `X_${comp.id} ${ce} ${csn} ${sck} ${mosi} ${miso} ${irq} ${vcc} ${gnd} NRF24L01`, subckts: [SUBCKT_DEFINITIONS.NRF24L01] };
    }

    case 'ic_tl431': {
      const [a='0', k='0', r='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} ${r} TL431_SUB`, subckts: [SUBCKT_DEFINITIONS.TL431_SUB] };
    }
    case 'ic_max485': {
      const [ro='0', re='0', de='0', di='0', gnd='0', a='0', b='0', vcc='0'] = nodes;
      return { line: `X_${comp.id} ${ro} ${re} ${de} ${di} ${gnd} ${a} ${b} ${vcc} MAX485_SUB`, subckts: [SUBCKT_DEFINITIONS.MAX485_SUB] };
    }
    case 'ic_si7021': {
      const [gnd='0', vdd='0', sda='0', scl='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${vdd} ${sda} ${scl} SI7021_SUB`, subckts: [SUBCKT_DEFINITIONS.SI7021_SUB] };
    }
    case 'ic_bmp280': {
      const [gnd='0', vdd='0', sda='0', scl='0', csb='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${vdd} ${sda} ${scl} ${csb} BMP280_SUB`, subckts: [SUBCKT_DEFINITIONS.BMP280_SUB] };
    }
    case 'ic_pca9685': {
      const [vcc='0', gnd='0', sda='0', scl='0', oe='0', vdd='0', p0='0', p1='0', p2='0', p3='0'] = nodes;
      return { line: `X_${comp.id} ${vcc} ${gnd} ${sda} ${scl} ${oe} ${vdd} ${p0} ${p1} ${p2} ${p3} PCA9685_SUB`, subckts: [SUBCKT_DEFINITIONS.PCA9685_SUB] };
    }
    case 'ic_ws2812': {
      const [vdd='0', gnd='0', din='0', dout='0'] = nodes;
      return { line: `X_${comp.id} ${vdd} ${gnd} ${din} ${dout} WS2812B_SUB`, subckts: [SUBCKT_DEFINITIONS.WS2812B_SUB] };
    }
    case 'ujt': {
      const [e='0', b1='0', b2='0'] = nodes;
      return { line: `X_${comp.id} ${e} ${b1} ${b2} UJT_SUB`, subckts: [SUBCKT_DEFINITIONS.UJT_SUB] };
    }
    case 'varactor': {
      const [anode='0', cathode='0'] = nodes;
      return { line: `X_${comp.id} ${anode} ${cathode} VARACTOR_SUB`, subckts: [SUBCKT_DEFINITIONS.VARACTOR_SUB] };
    }
    case 'ic_ne555_cmos': {
      const [gnd='0', trig='0', out='0', rst='0', vcc='0', disch='0', thr='0', ctrl='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${trig} ${out} ${rst} ${vcc} ${disch} ${thr} ${ctrl} TLC555_SUB`, subckts: [SUBCKT_DEFINITIONS.TLC555_SUB] };
    }
    case 'ic_74hc590': {
      const [qa='0', qb='0', qc='0', qd='0', qe='0', qf='0', qg='0', qh='0', rco='0', cclk='0', rclk='0', oe='0', mr='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${qa} ${qb} ${qc} ${qd} ${qe} ${qf} ${qg} ${qh} ${rco} ${cclk} ${rclk} ${oe} ${mr} ${vcc} ${gnd} HC590_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_NEG_INT, SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC590_SUB] };
    }
    case 'ic_ads1115': {
      const [vdd='0', gnd='0', scl='0', sda='0', addr='0', alrt='0', ain0='0', ain1='0'] = nodes;
      return { line: `X_${comp.id} ${vdd} ${gnd} ${scl} ${sda} ${addr} ${alrt} ${ain0} ${ain1} ADS1115_SUB`, subckts: [SUBCKT_DEFINITIONS.ADS1115_SUB] };
    }
    case 'ic_mpu6050': {
      const [vcc='0', gnd='0', scl='0', sda='0', ad0='0', intPin='0'] = nodes;
      return { line: `X_${comp.id} ${vcc} ${gnd} ${scl} ${sda} ${ad0} ${intPin} MPU6050_SUB`, subckts: [SUBCKT_DEFINITIONS.MPU6050_SUB] };
    }
    case 'ic_hc05': {
      const [vcc='0', gnd='0', txd='0', rxd='0', en='0', state='0'] = nodes;
      return { line: `X_${comp.id} ${vcc} ${gnd} ${txd} ${rxd} ${en} ${state} HC05_SUB`, subckts: [SUBCKT_DEFINITIONS.HC05_SUB] };
    }
    case 'ic_74hc21': {
      const [a1='0', b1='0', c1='0', d1='0', y1='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${b1} ${c1} ${d1} ${y1} ${vcc} ${gnd} HC21_SUB`, subckts: [SUBCKT_DEFINITIONS.HC21_SUB] };
    }
    case 'ic_lm2575': {
      const [vin='0', vout='0', gnd='0', fb='0', onb='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${vout} ${gnd} ${fb} ${onb} LM2575_SUB`, subckts: [SUBCKT_DEFINITIONS.LM2575_SUB] };
    }
    case 'ic_tps61023': {
      const [vin='0', vout='0', gnd='0', en='0', fb='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${vout} ${gnd} ${en} ${fb} TPS61023_SUB`, subckts: [SUBCKT_DEFINITIONS.TPS61023_SUB] };
    }
    case 'put': {
      const [anode='0', cathode='0', gate='0'] = nodes;
      return { line: `X_${comp.id} ${anode} ${cathode} ${gate} PUT_SUB`, subckts: [SUBCKT_DEFINITIONS.PUT_SUB] };
    }
    case 'ic_74hc30': {
      const [a='0', b='0', c='0', d='0', e='0', f='0', g='0', h='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${c} ${d} ${e} ${f} ${g} ${h} ${y} ${vcc} ${gnd} HC30_SUB`, subckts: [SUBCKT_DEFINITIONS.HC30_SUB] };
    }
    case 'ic_cd4040': {
      const [clk='0', rst='0', vdd='0', vss='0', q1='0', q2='0', q3='0', q4='0', q5='0', q6='0', q7='0', q8='0'] = nodes;
      return { line: `X_${comp.id} ${clk} ${rst} ${vdd} ${vss} ${q1} ${q2} ${q3} ${q4} ${q5} ${q6} ${q7} ${q8} CD4040_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_NEG_INT, SUBCKT_DEFINITIONS.CD4040_SUB] };
    }
    case 'ic_opa2134': {
      const [in1n='0', in1p='0', out1='0', in2p='0', in2n='0', out2='0', vcc='0', vee='0'] = nodes;
      return { line: `X_${comp.id} ${in1n} ${in1p} ${out1} ${in2p} ${in2n} ${out2} ${vcc} ${vee} OPA2134_SUB`, subckts: [SUBCKT_DEFINITIONS.OPA2134_SUB] };
    }
    case 'ic_cd4066': {
      const [in1='0', out1='0', ctl1='0', in2='0', out2='0', ctl2='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${in1} ${out1} ${ctl1} ${in2} ${out2} ${ctl2} ${vdd} ${vss} CD4066_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4066_SUB] };
    }
    case 'ic_74hc14': {
      const [a='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${y} ${vcc} ${gnd} HC14_SUB`, subckts: [SUBCKT_DEFINITIONS.HC14_SUB] };
    }
    case 'ic_74hc153': {
      const [i0='0', i1='0', i2='0', i3='0', s0='0', s1='0', e='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${i0} ${i1} ${i2} ${i3} ${s0} ${s1} ${e} ${y} ${vcc} ${gnd} HC153_SUB`, subckts: [SUBCKT_DEFINITIONS.HC153_SUB] };
    }
    case 'ic_ds1307': {
      const [x1='0', x2='0', vbat='0', gnd='0', sda='0', scl='0', sqw='0', vcc='0'] = nodes;
      return { line: `X_${comp.id} ${x1} ${x2} ${vbat} ${gnd} ${sda} ${scl} ${sqw} ${vcc} DS1307_SUB`, subckts: [SUBCKT_DEFINITIONS.DS1307_SUB] };
    }
    case 'ic_mcp3008': {
      const [ch0='0', ch1='0', ch2='0', ch3='0', ch4='0', ch5='0', vdd='0', vref='0', clk='0', dout='0', din='0', cs='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${ch0} ${ch1} ${ch2} ${ch3} ${ch4} ${ch5} ${vdd} ${vref} ${clk} ${dout} ${din} ${cs} ${gnd} MCP3008_SUB`, subckts: [SUBCKT_DEFINITIONS.MCP3008_SUB] };
    }
    case 'IC74HC164':
    case 'ic_74hc164': {
      const [dsa='0', dsb='0', cp='0', clr='0', q0='0', q1='0', q2='0', q3='0', q4='0', q5='0', q6='0', q7='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${dsa} ${dsb} ${cp} ${clr} ${q0} ${q1} ${q2} ${q3} ${q4} ${q5} ${q6} ${q7} ${vcc} ${gnd} HC164_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC164_SUB] };
    }
    case 'ic_lm3914': {
      const [sig='0', rlo='0', rhi='0', mode='0', l1='0', l2='0', l3='0', l4='0', l5='0', l6='0', l7='0', l8='0', l9='0', l10='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${sig} ${rlo} ${rhi} ${mode} ${l1} ${l2} ${l3} ${l4} ${l5} ${l6} ${l7} ${l8} ${l9} ${l10} ${vcc} ${gnd} LM3914_SUB`, subckts: [SUBCKT_DEFINITIONS.LM3914_SUB] };
    }
    case 'ic_tda2030': {
      const [inp='0', inn='0', outp='0', vsp='0', vsn='0'] = nodes;
      return { line: `X_${comp.id} ${inp} ${inn} ${outp} ${vsp} ${vsn} TDA2030_SUB`, subckts: [SUBCKT_DEFINITIONS.TDA2030_SUB] };
    }
    case 'ic_dac0808': {
      const [a1='0', a2='0', a3='0', a4='0', a5='0', a6='0', a7='0', a8='0', iout='0', vrefp='0', vrefn='0', vcc='0', vee='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${a2} ${a3} ${a4} ${a5} ${a6} ${a7} ${a8} ${iout} ${vrefp} ${vrefn} ${vcc} ${vee} ${gnd} DAC0808_SUB`, subckts: [SUBCKT_DEFINITIONS.DAC0808_SUB] };
    }
    case 'phototransistor_npn': {
      const [c='0', e='0', b='0'] = nodes;
      return { line: `X_${comp.id} ${c} ${e} ${b} PHOTOTRANS_SUB`, subckts: [SUBCKT_DEFINITIONS.PHOTOTRANS_SUB] };
    }
    case 'ic_ne556': {
      const [dis1='0', thr1='0', cv1='0', rst1='0', trg1='0', out1='0', out2='0', trg2='0', rst2='0', cv2='0', thr2='0', dis2='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${dis1} ${thr1} ${cv1} ${rst1} ${trg1} ${out1} ${out2} ${trg2} ${rst2} ${cv2} ${thr2} ${dis2} ${vcc} ${gnd} NE556_SUB`, subckts: [SUBCKT_DEFINITIONS.NE556_SUB] };
    }
    case 'ic_lm339': {
      const [in1p='0', in1n='0', out1='0', in2p='0', in2n='0', out2='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${in1p} ${in1n} ${out1} ${in2p} ${in2n} ${out2} ${vcc} ${gnd} LM339_SUB`, subckts: [SUBCKT_DEFINITIONS.LM339_SUB] };
    }
    case 'ic_74hc85': {
      const [a0='0', a1='0', a2='0', a3='0', b0='0', b1='0', b2='0', b3='0', agt='0', aeq='0', alt='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a0} ${a1} ${a2} ${a3} ${b0} ${b1} ${b2} ${b3} ${agt} ${aeq} ${alt} ${vcc} ${gnd} HC85_SUB`, subckts: [SUBCKT_DEFINITIONS.HC85_SUB] };
    }
    case 'ic_74hc193': {
      const [cpu='0', cpd='0', mr='0', pl='0', p0='0', p1='0', p2='0', p3='0', q0='0', q1='0', q2='0', q3='0', tcu='0', tcd='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cpu} ${cpd} ${mr} ${pl} ${p0} ${p1} ${p2} ${p3} ${q0} ${q1} ${q2} ${q3} ${tcu} ${tcd} ${vcc} ${gnd} HC193_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC193_SUB] };
    }
    case 'ic_max6675': {
      const [gnd='0', t_neg='0', t_pos='0', vcc='0', sck='0', cs='0', so='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${t_neg} ${t_pos} ${vcc} ${sck} ${cs} ${so} MAX6675_SUB`, subckts: [SUBCKT_DEFINITIONS.MAX6675_SUB] };
    }
    case 'ic_hx711': {
      const [avdd='0', inap='0', inan='0', inbp='0', inbn='0', agnd='0', vcc='0', dout='0', sck='0', dgnd='0'] = nodes;
      return { line: `X_${comp.id} ${avdd} ${inap} ${inan} ${inbp} ${inbn} ${agnd} ${vcc} ${dout} ${sck} ${dgnd} HX711_SUB`, subckts: [SUBCKT_DEFINITIONS.HX711_SUB] };
    }
    case 'ic_tda7294': {
      const [inp='0', inn='0', mute='0', outp='0', vsp='0', vsn='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${inp} ${inn} ${mute} ${outp} ${vsp} ${vsn} ${gnd} TDA7294_SUB`, subckts: [SUBCKT_DEFINITIONS.TDA7294_SUB] };
    }
    case 'ic_cd4013': {
      const [d1='0', clk1='0', set1='0', rst1='0', q1='0', q1_bar='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${d1} ${clk1} ${set1} ${rst1} ${q1} ${q1_bar} ${vdd} ${vss} CD4013_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.CD4013_SUB] };
    }
    case 'ic_74hc125': {
      const [a='0', oe='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${oe} ${y} ${vcc} ${gnd} HC125_SUB`, subckts: [SUBCKT_DEFINITIONS.HC125_SUB] };
    }
    case 'photodiode_bpw34': {
      const [anode='0', cathode='0'] = nodes;
      return { line: `X_${comp.id} ${anode} ${cathode} BPW34_SUB`, subckts: [SUBCKT_DEFINITIONS.BPW34_SUB] };
    }
    case 'ic_tl082': {
      const [in1n='0', in1p='0', out1='0', in2p='0', in2n='0', out2='0', vcc='0', vee='0'] = nodes;
      return { line: `X_${comp.id} ${in1n} ${in1p} ${out1} ${in2p} ${in2n} ${out2} ${vcc} ${vee} TL082_SUB`, subckts: [SUBCKT_DEFINITIONS.TL082_SUB] };
    }
    case 'ic_tl084': {
      const [o1='0', i1n='0', i1p='0', vcc='0', i2p='0', i2n='0', o2='0', o3='0', i3n='0', i3p='0', vee='0', i4p='0', i4n='0', o4='0'] = nodes;
      return { line: `X_${comp.id} ${o1} ${i1n} ${i1p} ${vcc} ${i2p} ${i2n} ${o2} ${o3} ${i3n} ${i3p} ${vee} ${i4p} ${i4n} ${o4} TL084_SUB`, subckts: [SUBCKT_DEFINITIONS.TL084_SUB] };
    }
    case 'ic_lm833': {
      const [in1n='0', in1p='0', out1='0', in2p='0', in2n='0', out2='0', vcc='0', vee='0'] = nodes;
      return { line: `X_${comp.id} ${in1n} ${in1p} ${out1} ${in2p} ${in2n} ${out2} ${vcc} ${vee} LM833_SUB`, subckts: [SUBCKT_DEFINITIONS.LM833_SUB] };
    }
    case 'ic_op07': {
      const [inn='0', inp='0', outp='0', vcc='0', vee='0'] = nodes;
      return { line: `X_${comp.id} ${inn} ${inp} ${outp} ${vcc} ${vee} OP07_SUB`, subckts: [SUBCKT_DEFINITIONS.OP07_SUB] };
    }
    case 'ic_ca3140': {
      const [inn='0', inp='0', outp='0', vcc='0', vee='0'] = nodes;
      return { line: `X_${comp.id} ${inn} ${inp} ${outp} ${vcc} ${vee} CA3140_SUB`, subckts: [SUBCKT_DEFINITIONS.CA3140_SUB] };
    }
    case 'ic_lf353': {
      const [in1n='0', in1p='0', out1='0', in2p='0', in2n='0', out2='0', vcc='0', vee='0'] = nodes;
      return { line: `X_${comp.id} ${in1n} ${in1p} ${out1} ${in2p} ${in2n} ${out2} ${vcc} ${vee} LF353_SUB`, subckts: [SUBCKT_DEFINITIONS.LF353_SUB] };
    }
    case 'ic_ina128': {
      const [rg1='0', vinm='0', vinp='0', rg2='0', vee='0', ref='0', vout='0', vcc='0'] = nodes;
      return { line: `X_${comp.id} ${rg1} ${vinm} ${vinp} ${rg2} ${vee} ${ref} ${vout} ${vcc} INA128_SUB`, subckts: [SUBCKT_DEFINITIONS.INA128_SUB] };
    }
    case 'ic_ad623': {
      const [rg1='0', vinm='0', vinp='0', rg2='0', vee='0', ref='0', vout='0', vcc='0'] = nodes;
      return { line: `X_${comp.id} ${rg1} ${vinm} ${vinp} ${rg2} ${vee} ${ref} ${vout} ${vcc} AD623_SUB`, subckts: [SUBCKT_DEFINITIONS.AD623_SUB] };
    }
    case 'ic_lm385': {
      const [anode='0', cathode='0'] = nodes;
      return { line: `X_${comp.id} ${anode} ${cathode} LM385_SUB`, subckts: [SUBCKT_DEFINITIONS.LM385_SUB] };
    }
    case 'ic_ref02': {
      const [vin='0', gnd='0', vout='0', trim='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${gnd} ${vout} ${trim} REF02_SUB`, subckts: [SUBCKT_DEFINITIONS.REF02_SUB] };
    }
    case 'ic_78l05': {
      const [vin='0', vout='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${vout} ${gnd} REG78L05_SUB`, subckts: [SUBCKT_DEFINITIONS.REG78L05_SUB] };
    }
    case 'ic_7809': {
      const [vin='0', vout='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${vout} ${gnd} REG7809_SUB`, subckts: [SUBCKT_DEFINITIONS.REG7809_SUB] };
    }
    case 'ic_7815': {
      const [vin='0', vout='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${vout} ${gnd} REG7815_SUB`, subckts: [SUBCKT_DEFINITIONS.REG7815_SUB] };
    }
    case 'ic_7824': {
      const [vin='0', vout='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${vout} ${gnd} REG7824_SUB`, subckts: [SUBCKT_DEFINITIONS.REG7824_SUB] };
    }
    case 'ic_7905': {
      const [gnd='0', vin='0', vout='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${vin} ${vout} REG7905_SUB`, subckts: [SUBCKT_DEFINITIONS.REG7905_SUB] };
    }
    case 'ic_7912': {
      const [gnd='0', vin='0', vout='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${vin} ${vout} REG7912_SUB`, subckts: [SUBCKT_DEFINITIONS.REG7912_SUB] };
    }
    case 'ic_7915': {
      const [gnd='0', vin='0', vout='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${vin} ${vout} REG7915_SUB`, subckts: [SUBCKT_DEFINITIONS.REG7915_SUB] };
    }
    case 'ic_ams1117_adj': {
      const [adj='0', vin='0', vout='0'] = nodes;
      return { line: `X_${comp.id} ${adj} ${vin} ${vout} AMS1117_ADJ_SUB`, subckts: [SUBCKT_DEFINITIONS.AMS1117_ADJ_SUB] };
    }
    case 'ic_lp2950': {
      const [vin='0', vout='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${vout} ${gnd} LP2950_SUB`, subckts: [SUBCKT_DEFINITIONS.LP2950_SUB] };
    }
    case 'ic_icl8038': {
      const [vcc='0', ra='0', rb='0', cap='0', fm='0', vee='0', sine='0', tri='0', sqr='0'] = nodes;
      return { line: `X_${comp.id} ${vcc} ${ra} ${rb} ${cap} ${fm} ${vee} ${sine} ${tri} ${sqr} ICL8038_SUB`, subckts: [SUBCKT_DEFINITIONS.ICL8038_SUB] };
    }
    case 'ic_xr2206': {
      const [vcc='0', tc1='0', tc2='0', tr1='0', gnd='0', outp='0', sync='0', byp='0'] = nodes;
      return { line: `X_${comp.id} ${vcc} ${tc1} ${tc2} ${tr1} ${gnd} ${outp} ${sync} ${byp} XR2206_SUB`, subckts: [SUBCKT_DEFINITIONS.XR2206_SUB] };
    }
    case 'ic_cd4046': {
      const [sig='0', compPin='0', vco='0', inh='0', vss='0', vdd='0', pc1='0', pc2='0', vco_o='0', dem='0'] = nodes;
      return { line: `X_${comp.id} ${sig} ${compPin} ${vco} ${inh} ${vss} ${vdd} ${pc1} ${pc2} ${vco_o} ${dem} CD4046_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.CD4046_SUB] };
    }
    case 'ic_cd4047': {
      const [c='0', r='0', rc='0', ast='0', vss='0', vdd='0', q='0', qbar='0', osc='0', rst='0'] = nodes;
      return { line: `X_${comp.id} ${c} ${r} ${rc} ${ast} ${vss} ${vdd} ${q} ${qbar} ${osc} ${rst} CD4047_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.CD4047_SUB] };
    }
    case 'ic_cd4069': {
      const [a='0', y='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${y} ${vdd} ${vss} CD4069_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4069_SUB] };
    }
    case 'ic_74hc02': {
      const [a='0', b='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${y} ${vcc} ${gnd} HC02_SUB`, subckts: [SUBCKT_DEFINITIONS.HC02_SUB] };
    }
    case 'ic_74hc10': {
      const [a='0', b='0', c='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${c} ${y} ${vcc} ${gnd} HC10_SUB`, subckts: [SUBCKT_DEFINITIONS.HC10_SUB] };
    }
    case 'ic_74hc11': {
      const [a='0', b='0', c='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${c} ${y} ${vcc} ${gnd} HC11_SUB`, subckts: [SUBCKT_DEFINITIONS.HC11_SUB] };
    }
    case 'ic_74hc20': {
      const [a='0', b='0', c='0', d='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${c} ${d} ${y} ${vcc} ${gnd} HC20_SUB`, subckts: [SUBCKT_DEFINITIONS.HC20_SUB] };
    }
    case 'ic_74hc27': {
      const [a='0', b='0', c='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${c} ${y} ${vcc} ${gnd} HC27_SUB`, subckts: [SUBCKT_DEFINITIONS.HC27_SUB] };
    }
    case 'ic_74hc132': {
      const [a='0', b='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${y} ${vcc} ${gnd} HC132_SUB`, subckts: [SUBCKT_DEFINITIONS.HC132_SUB] };
    }
    case 'ic_74hc139': {
      const [e='0', a0='0', a1='0', y0='0', y1='0', y2='0', y3='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${e} ${a0} ${a1} ${y0} ${y1} ${y2} ${y3} ${vcc} ${gnd} HC139_SUB`, subckts: [SUBCKT_DEFINITIONS.HC139_SUB] };
    }
    case 'ic_74hc154': {
      const [a0='0', a1='0', a2='0', a3='0', e1='0', e2='0', y0='0', y1='0', y2='0', y3='0', y4='0', y5='0', y6='0', y7='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a0} ${a1} ${a2} ${a3} ${e1} ${e2} ${y0} ${y1} ${y2} ${y3} ${y4} ${y5} ${y6} ${y7} ${vcc} ${gnd} HC154_SUB`, subckts: [SUBCKT_DEFINITIONS.HC154_SUB] };
    }
    case 'ic_74hc42': {
      const [a='0', b='0', c='0', d='0', y0='0', y1='0', y2='0', y3='0', y4='0', y5='0', y6='0', y7='0', y8='0', y9='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${c} ${d} ${y0} ${y1} ${y2} ${y3} ${y4} ${y5} ${y6} ${y7} ${y8} ${y9} ${vcc} ${gnd} HC42_SUB`, subckts: [SUBCKT_DEFINITIONS.HC42_SUB] };
    }
    case 'ic_74hc238': {
      const [a0='0', a1='0', a2='0', e1='0', e2='0', y0='0', y1='0', y2='0', y3='0', y4='0', y5='0', y6='0', y7='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a0} ${a1} ${a2} ${e1} ${e2} ${y0} ${y1} ${y2} ${y3} ${y4} ${y5} ${y6} ${y7} ${vcc} ${gnd} HC238_SUB`, subckts: [SUBCKT_DEFINITIONS.HC238_SUB] };
    }
    case 'ic_74hc73': {
      const [clk='0', clr='0', j='0', k='0', q='0', qbar='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${clk} ${clr} ${j} ${k} ${q} ${qbar} ${vcc} ${gnd} HC73_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_NEG_INT, SUBCKT_DEFINITIONS.HC73_SUB] };
    }
    case 'ic_74hc76': {
      const [clk='0', pre='0', clr='0', j='0', k='0', q='0', qbar='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${clk} ${pre} ${clr} ${j} ${k} ${q} ${qbar} ${vcc} ${gnd} HC76_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_NEG_INT, SUBCKT_DEFINITIONS.HC76_SUB] };
    }
    case 'ic_74hc174': {
      const [mr='0', cp='0', d0='0', d1='0', d2='0', d3='0', d4='0', d5='0', q0='0', q1='0', q2='0', q3='0', q4='0', q5='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${mr} ${cp} ${d0} ${d1} ${d2} ${d3} ${d4} ${d5} ${q0} ${q1} ${q2} ${q3} ${q4} ${q5} ${vcc} ${gnd} HC174_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC174_SUB] };
    }
    case 'ic_74hc175': {
      const [mr='0', cp='0', d0='0', d1='0', d2='0', d3='0', q0='0', q0b='0', q1='0', q1b='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${mr} ${cp} ${d0} ${d1} ${d2} ${d3} ${q0} ${q0b} ${q1} ${q1b} ${vcc} ${gnd} HC175_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC175_SUB] };
    }
    case 'ic_74hc273': {
      const [mr='0', cp='0', d0='0', d1='0', d2='0', d3='0', d4='0', d5='0', d6='0', d7='0', q0='0', q1='0', q2='0', q3='0', q4='0', q5='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${mr} ${cp} ${d0} ${d1} ${d2} ${d3} ${d4} ${d5} ${d6} ${d7} ${q0} ${q1} ${q2} ${q3} ${q4} ${q5} ${vcc} ${gnd} HC273_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC273_SUB] };
    }
    case 'ic_74hc373': {
      const [oe='0', le='0', d0='0', d1='0', d2='0', d3='0', d4='0', d5='0', q0='0', q1='0', q2='0', q3='0', q4='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${oe} ${le} ${d0} ${d1} ${d2} ${d3} ${d4} ${d5} ${q0} ${q1} ${q2} ${q3} ${q4} ${vcc} ${gnd} HC373_SUB`, subckts: [SUBCKT_DEFINITIONS.DLATCH_INT, SUBCKT_DEFINITIONS.HC373_SUB] };
    }
    case 'ic_74hc574': {
      const [oe='0', cp='0', d0='0', d1='0', d2='0', d3='0', d4='0', d5='0', q0='0', q1='0', q2='0', q3='0', q4='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${oe} ${cp} ${d0} ${d1} ${d2} ${d3} ${d4} ${d5} ${q0} ${q1} ${q2} ${q3} ${q4} ${vcc} ${gnd} HC574_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC574_SUB] };
    }
    case 'ic_74hc93': {
      const [cp0='0', cp1='0', mr1='0', mr2='0', q0='0', q1='0', q2='0', q3='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cp0} ${cp1} ${mr1} ${mr2} ${q0} ${q1} ${q2} ${q3} ${vcc} ${gnd} HC93_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_NEG_INT, SUBCKT_DEFINITIONS.HC93_SUB] };
    }
    case 'ic_74hc160': {
      const [cp='0', mr='0', pe='0', cep='0', cet='0', d0='0', q0='0', q1='0', q2='0', q3='0', tc='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cp} ${mr} ${pe} ${cep} ${cet} ${d0} ${q0} ${q1} ${q2} ${q3} ${tc} ${vcc} ${gnd} HC160_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC160_SUB] };
    }
    case 'ic_74hc161': {
      const [cp='0', mr='0', pe='0', cep='0', cet='0', d0='0', q0='0', q1='0', q2='0', q3='0', tc='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cp} ${mr} ${pe} ${cep} ${cet} ${d0} ${q0} ${q1} ${q2} ${q3} ${tc} ${vcc} ${gnd} HC161_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC161_SUB] };
    }
    case 'ic_74hc163': {
      const [cp='0', sr='0', pe='0', cep='0', cet='0', d0='0', q0='0', q1='0', q2='0', q3='0', tc='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cp} ${sr} ${pe} ${cep} ${cet} ${d0} ${q0} ${q1} ${q2} ${q3} ${tc} ${vcc} ${gnd} HC163_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC163_SUB] };
    }
    case 'ic_74hc166': {
      const [cp='0', ce='0', pe='0', mr='0', ds='0', d0='0', q7='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cp} ${ce} ${pe} ${mr} ${ds} ${d0} ${q7} ${vcc} ${gnd} HC166_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC166_SUB] };
    }
    case 'ic_74hc191': {
      const [cp='0', ud='0', ce='0', pl='0', d0='0', q0='0', q1='0', q2='0', q3='0', tc='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cp} ${ud} ${ce} ${pl} ${d0} ${q0} ${q1} ${q2} ${q3} ${tc} ${vcc} ${gnd} HC191_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC191_SUB] };
    }
    case 'ic_74hc192': {
      const [cpu='0', cpd='0', mr='0', pl='0', d0='0', q0='0', q1='0', q2='0', q3='0', tcu='0', tcd='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cpu} ${cpd} ${mr} ${pl} ${d0} ${q0} ${q1} ${q2} ${q3} ${tcu} ${tcd} ${vcc} ${gnd} HC192_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC192_SUB] };
    }
    case 'ic_74hc299': {
      const [cp='0', mr='0', s0='0', s1='0', oe1='0', oe2='0', q0='0', q7='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cp} ${mr} ${s0} ${s1} ${oe1} ${oe2} ${q0} ${q7} ${vcc} ${gnd} HC299_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.HC299_SUB] };
    }
    case 'ic_74hc181': {
      const [a0='0', a1='0', a2='0', a3='0', b0='0', b1='0', b2='0', b3='0', m='0', f0='0', f1='0', f2='0', f3='0', aeqb='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a0} ${a1} ${a2} ${a3} ${b0} ${b1} ${b2} ${b3} ${m} ${f0} ${f1} ${f2} ${f3} ${aeqb} ${vcc} ${gnd} HC181_SUB`, subckts: [SUBCKT_DEFINITIONS.HC181_SUB] };
    }
    case 'ic_74hc280': {
      const [i0='0', i1='0', i2='0', i3='0', i4='0', i5='0', i6='0', i7='0', peven='0', podd='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${i0} ${i1} ${i2} ${i3} ${i4} ${i5} ${i6} ${i7} ${peven} ${podd} ${vcc} ${gnd} HC280_SUB`, subckts: [SUBCKT_DEFINITIONS.HC280_SUB] };
    }
    case 'ic_74hc688': {
      const [g='0', p0='0', p1='0', q0='0', q1='0', peq='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${g} ${p0} ${p1} ${q0} ${q1} ${peq} ${vcc} ${gnd} HC688_SUB`, subckts: [SUBCKT_DEFINITIONS.HC688_SUB] };
    }
    case 'ic_74hc126': {
      const [a='0', oe='0', y='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${oe} ${y} ${vcc} ${gnd} HC126_SUB`, subckts: [SUBCKT_DEFINITIONS.HC126_SUB] };
    }
    case 'ic_74hc541': {
      const [oe1='0', oe2='0', a0='0', a1='0', a2='0', a3='0', y0='0', y1='0', y2='0', y3='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${oe1} ${oe2} ${a0} ${a1} ${a2} ${a3} ${y0} ${y1} ${y2} ${y3} ${vcc} ${gnd} HC541_SUB`, subckts: [SUBCKT_DEFINITIONS.HC541_SUB] };
    }
    case 'ic_cd4001': {
      const [a='0', b='0', y='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${y} ${vdd} ${vss} CD4001_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4001_SUB] };
    }
    case 'ic_cd4011': {
      const [a='0', b='0', y='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${y} ${vdd} ${vss} CD4011_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4011_SUB] };
    }
    case 'ic_cd4012': {
      const [a='0', b='0', c='0', d='0', y='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${c} ${d} ${y} ${vdd} ${vss} CD4012_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4012_SUB] };
    }
    case 'ic_cd4023': {
      const [a='0', b='0', c='0', y='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${c} ${y} ${vdd} ${vss} CD4023_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4023_SUB] };
    }
    case 'ic_cd4027': {
      const [j='0', clk='0', k='0', set='0', rst='0', q='0', qbar='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${j} ${clk} ${k} ${set} ${rst} ${q} ${qbar} ${vdd} ${vss} CD4027_SUB`, subckts: [SUBCKT_DEFINITIONS.DFF_7474, SUBCKT_DEFINITIONS.CD4027_SUB] };
    }
    case 'ic_cd4028': {
      const [a='0', b='0', c='0', d='0', y0='0', y1='0', y2='0', y3='0', y4='0', y5='0', y6='0', y7='0', y8='0', y9='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${c} ${d} ${y0} ${y1} ${y2} ${y3} ${y4} ${y5} ${y6} ${y7} ${y8} ${y9} ${vdd} ${vss} CD4028_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4028_SUB] };
    }
    case 'ic_adc0804': {
      const [cs='0', rd='0', wr='0', clk='0', vinp='0', vinm='0', vref='0', db7='0', db6='0', db5='0', db4='0', db3='0', db2='0', db1='0', db0='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cs} ${rd} ${wr} ${clk} ${vinp} ${vinm} ${vref} ${db7} ${db6} ${db5} ${db4} ${db3} ${db2} ${db1} ${db0} ${vcc} ${gnd} ADC0804_SUB`, subckts: [SUBCKT_DEFINITIONS.ADC0804_SUB] };
    }
    case 'ic_adc0808': {
      const [in0='0', in1='0', in2='0', in3='0', ale='0', start='0', oe='0', eoc='0', db7='0', db6='0', db5='0', db4='0', db3='0', db2='0', db1='0', db0='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${in0} ${in1} ${in2} ${in3} ${ale} ${start} ${oe} ${eoc} ${db7} ${db6} ${db5} ${db4} ${db3} ${db2} ${db1} ${db0} ${vcc} ${gnd} ADC0808_SUB`, subckts: [SUBCKT_DEFINITIONS.ADC0808_SUB] };
    }
    case 'ic_ads1015': {
      const [a0='0', a1='0', a2='0', a3='0', addr='0', sda='0', scl='0', alrt='0', vdd='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${a0} ${a1} ${a2} ${a3} ${addr} ${sda} ${scl} ${alrt} ${vdd} ${gnd} ADS1015_SUB`, subckts: [SUBCKT_DEFINITIONS.ADS1015_SUB] };
    }
    case 'ic_mcp3204': {
      const [ch0='0', ch1='0', ch2='0', ch3='0', vref='0', cs='0', din='0', dout='0', clk='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${ch0} ${ch1} ${ch2} ${ch3} ${vref} ${cs} ${din} ${dout} ${clk} ${vdd} ${vss} MCP3204_SUB`, subckts: [SUBCKT_DEFINITIONS.MCP3204_SUB] };
    }
    case 'ic_max127': {
      const [ch0='0', ch1='0', ch2='0', ch3='0', vref='0', sda='0', scl='0', vdd='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${ch0} ${ch1} ${ch2} ${ch3} ${vref} ${sda} ${scl} ${vdd} ${gnd} MAX127_SUB`, subckts: [SUBCKT_DEFINITIONS.MAX127_SUB] };
    }
    case 'ic_ltc1864': {
      const [vinp='0', vinm='0', vref='0', conv='0', sck='0', sdo='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${vinp} ${vinm} ${vref} ${conv} ${sck} ${sdo} ${vcc} ${gnd} LTC1864_SUB`, subckts: [SUBCKT_DEFINITIONS.LTC1864_SUB] };
    }
    case 'ic_mcp4822': {
      const [cs='0', sck='0', sdi='0', ldac='0', vouta='0', voutb='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${cs} ${sck} ${sdi} ${ldac} ${vouta} ${voutb} ${vdd} ${vss} MCP4822_SUB`, subckts: [SUBCKT_DEFINITIONS.MCP4822_SUB] };
    }
    case 'ic_mcp4921': {
      const [cs='0', sck='0', sdi='0', ldac='0', vref='0', vout='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${cs} ${sck} ${sdi} ${ldac} ${vref} ${vout} ${vdd} ${vss} MCP4921_SUB`, subckts: [SUBCKT_DEFINITIONS.MCP4921_SUB] };
    }
    case 'ic_dac0800': {
      const [d7='0', d6='0', d5='0', d4='0', d3='0', d2='0', d1='0', d0='0', iout='0', ioutb='0', vrefp='0', vrefm='0', vcc='0', vee='0'] = nodes;
      return { line: `X_${comp.id} ${d7} ${d6} ${d5} ${d4} ${d3} ${d2} ${d1} ${d0} ${iout} ${ioutb} ${vrefp} ${vrefm} ${vcc} ${vee} DAC0800_SUB`, subckts: [SUBCKT_DEFINITIONS.DAC0800_SUB] };
    }
    case 'ic_pcf8591': {
      const [ain0='0', ain1='0', ain2='0', ain3='0', aout='0', sda='0', scl='0', osc='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${ain0} ${ain1} ${ain2} ${ain3} ${aout} ${sda} ${scl} ${osc} ${vdd} ${vss} PCF8591_SUB`, subckts: [SUBCKT_DEFINITIONS.PCF8591_SUB] };
    }
    case 'ic_max1487': {
      const [ro='0', re='0', de='0', di='0', a='0', b='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${ro} ${re} ${de} ${di} ${a} ${b} ${vcc} ${gnd} MAX1487_SUB`, subckts: [SUBCKT_DEFINITIONS.MAX1487_SUB] };
    }
    case 'ic_sn75176': {
      const [r='0', re='0', de='0', d='0', a='0', b='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${r} ${re} ${de} ${d} ${a} ${b} ${vcc} ${gnd} SN75176_SUB`, subckts: [SUBCKT_DEFINITIONS.SN75176_SUB] };
    }
    case 'ic_max3232': {
      const [t1in='0', r1out='0', t2in='0', r2out='0', c1p='0', c1m='0', t1out='0', r1in='0', t2out='0', r2in='0', c2p='0', c2m='0', vp='0', vm='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${t1in} ${r1out} ${t2in} ${r2out} ${c1p} ${c1m} ${t1out} ${r1in} ${t2out} ${r2in} ${c2p} ${c2m} ${vp} ${vm} ${vcc} ${gnd} MAX3232_SUB`, subckts: [SUBCKT_DEFINITIONS.MAX3232_SUB] };
    }
    case 'ic_mcp2515': {
      const [cs='0', si='0', sck='0', osc1='0', osc2='0', so='0', int='0', txcan='0', rxcan='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${cs} ${si} ${sck} ${osc1} ${osc2} ${so} ${int} ${txcan} ${rxcan} ${vdd} ${vss} MCP2515_SUB`, subckts: [SUBCKT_DEFINITIONS.MCP2515_SUB] };
    }
    case 'ic_tja1050': {
      const [txd='0', rxd='0', s='0', canh='0', canl='0', vref='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${txd} ${rxd} ${s} ${canh} ${canl} ${vref} ${vcc} ${gnd} TJA1050_SUB`, subckts: [SUBCKT_DEFINITIONS.TJA1050_SUB] };
    }
    case 'ic_ch340g': {
      const [udp='0', udm='0', xi='0', xo='0', txd='0', rxd='0', dtr='0', rts='0', cts='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${udp} ${udm} ${xi} ${xo} ${txd} ${rxd} ${dtr} ${rts} ${cts} ${vcc} ${gnd} CH340G_SUB`, subckts: [SUBCKT_DEFINITIONS.CH340G_SUB] };
    }
    case 'ic_ft232rl': {
      const [usbdm='0', usbdp='0', cbus0='0', cbus1='0', txd='0', rxd='0', rts='0', cts='0', dtr='0', dsr='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${usbdm} ${usbdp} ${cbus0} ${cbus1} ${txd} ${rxd} ${rts} ${cts} ${dtr} ${dsr} ${vcc} ${gnd} FT232RL_SUB`, subckts: [SUBCKT_DEFINITIONS.FT232RL_SUB] };
    }
    case 'ic_cp2102': {
      const [dp='0', dm='0', susp='0', txd='0', rxd='0', rts='0', cts='0', dtr='0', vdd='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${dp} ${dm} ${susp} ${txd} ${rxd} ${rts} ${cts} ${dtr} ${vdd} ${gnd} CP2102_SUB`, subckts: [SUBCKT_DEFINITIONS.CP2102_SUB] };
    }
    case 'ic_txb0108': {
      const [oe='0', a1='0', a2='0', a3='0', a4='0', a5='0', a6='0', a7='0', a8='0', b1='0', b2='0', b3='0', b4='0', b5='0', b6='0', b7='0', b8='0', vcca='0', vccb='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${oe} ${a1} ${a2} ${a3} ${a4} ${a5} ${a6} ${a7} ${a8} ${b1} ${b2} ${b3} ${b4} ${b5} ${b6} ${b7} ${b8} ${vcca} ${vccb} ${gnd} TXB0108_SUB`, subckts: [SUBCKT_DEFINITIONS.TXB0108_SUB] };
    }
    case 'ic_pca9306': {
      const [scl1='0', sda1='0', vref1='0', scl2='0', sda2='0', vref2='0', en='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${scl1} ${sda1} ${vref1} ${scl2} ${sda2} ${vref2} ${en} ${gnd} PCA9306_SUB`, subckts: [SUBCKT_DEFINITIONS.PCA9306_SUB] };
    }
    case 'ic_tm1637': {
      const [clk='0', dio='0', s1='0', s2='0', s3='0', s4='0', s5='0', s6='0', s7='0', s8='0', g1='0', g2='0', g3='0', g4='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${clk} ${dio} ${s1} ${s2} ${s3} ${s4} ${s5} ${s6} ${s7} ${s8} ${g1} ${g2} ${g3} ${g4} ${vcc} ${gnd} TM1637_SUB`, subckts: [SUBCKT_DEFINITIONS.TM1637_SUB] };
    }
    case 'ic_ht16k33': {
      const [scl='0', sda='0', a0='0', a1='0', a2='0', r0='0', r1='0', r2='0', r3='0', c0='0', c1='0', c2='0', c3='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${scl} ${sda} ${a0} ${a1} ${a2} ${r0} ${r1} ${r2} ${r3} ${c0} ${c1} ${c2} ${c3} ${vdd} ${vss} HT16K33_SUB`, subckts: [SUBCKT_DEFINITIONS.HT16K33_SUB] };
    }
    case 'ic_pcf8575': {
      const [sda='0', scl='0', int='0', a0='0', a1='0', a2='0', p0='0', p1='0', p2='0', p3='0', p4='0', p5='0', p6='0', p7='0', p10='0', p11='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${sda} ${scl} ${int} ${a0} ${a1} ${a2} ${p0} ${p1} ${p2} ${p3} ${p4} ${p5} ${p6} ${p7} ${p10} ${p11} ${vdd} ${vss} PCF8575_SUB`, subckts: [SUBCKT_DEFINITIONS.PCF8575_SUB] };
    }
    case 'ic_mcp23017': {
      const [sda='0', scl='0', inta='0', intb='0', reset='0', a0='0', a1='0', a2='0', gpa0='0', gpa1='0', gpa2='0', gpa3='0', gpb0='0', gpb1='0', gpb2='0', gpb3='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${sda} ${scl} ${inta} ${intb} ${reset} ${a0} ${a1} ${a2} ${gpa0} ${gpa1} ${gpa2} ${gpa3} ${gpb0} ${gpb1} ${gpb2} ${gpb3} ${vdd} ${vss} MCP23017_SUB`, subckts: [SUBCKT_DEFINITIONS.MCP23017_SUB] };
    }
    case 'ic_mcp23008': {
      const [scl='0', sda='0', a0='0', a1='0', a2='0', gp0='0', gp1='0', gp2='0', gp3='0', int='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${scl} ${sda} ${a0} ${a1} ${a2} ${gp0} ${gp1} ${gp2} ${gp3} ${int} ${vdd} ${vss} MCP23008_SUB`, subckts: [SUBCKT_DEFINITIONS.MCP23008_SUB] };
    }
    case 'ic_lm336': {
      const [cathode='0', anode='0', adj='0'] = nodes;
      return { line: `X_${comp.id} ${cathode} ${anode} ${adj} LM336_SUB`, subckts: [SUBCKT_DEFINITIONS.LM336_SUB] };
    }
    case 'ic_ad584': {
      const [vin='0', strobe='0', vout='0', bg='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${strobe} ${vout} ${bg} ${gnd} AD584_SUB`, subckts: [SUBCKT_DEFINITIONS.AD584_SUB] };
    }
    case 'ic_ref192': {
      const [vin='0', sleep='0', vout='0', temp='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${sleep} ${vout} ${temp} ${gnd} REF192_SUB`, subckts: [SUBCKT_DEFINITIONS.REF192_SUB] };
    }
    case 'ic_max6126': {
      const [inPin='0', trim='0', out='0', nr='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${inPin} ${trim} ${out} ${nr} ${gnd} MAX6126_SUB`, subckts: [SUBCKT_DEFINITIONS.MAX6126_SUB] };
    }
    case 'ic_ad736': {
      const [vin='0', cav='0', fb='0', vout='0', com='0', vp='0', vn='0'] = nodes;
      return { line: `X_${comp.id} ${vin} ${cav} ${fb} ${vout} ${com} ${vp} ${vn} AD736_SUB`, subckts: [SUBCKT_DEFINITIONS.AD736_SUB] };
    }
    case 'ic_l6203': {
      const [en='0', in1='0', in2='0', out1='0', out2='0', sense='0', vs='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${en} ${in1} ${in2} ${out1} ${out2} ${sense} ${vs} ${gnd} L6203_SUB`, subckts: [SUBCKT_DEFINITIONS.L6203_SUB] };
    }
    case 'ic_uln2803': {
      const [in1='0', in2='0', in3='0', in4='0', in5='0', in6='0', in7='0', in8='0', out1='0', out2='0', out3='0', out4='0', out5='0', out6='0', out7='0', out8='0', com='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${in1} ${in2} ${in3} ${in4} ${in5} ${in6} ${in7} ${in8} ${out1} ${out2} ${out3} ${out4} ${out5} ${out6} ${out7} ${out8} ${com} ${gnd} ULN2803_SUB`, subckts: [SUBCKT_DEFINITIONS.ULN2803_SUB] };
    }
    case 'ic_bts7960': {
      const [inPin='0', inh='0', isPin='0', outPin='0', vs='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${inPin} ${inh} ${isPin} ${outPin} ${vs} ${gnd} BTS7960_SUB`, subckts: [SUBCKT_DEFINITIONS.BTS7960_SUB] };
    }
    case 'ic_a4988': {
      const [step='0', dir='0', en='0', ms1='0', ms2='0', o1a='0', o1b='0', o2a='0', o2b='0', vmot='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${step} ${dir} ${en} ${ms1} ${ms2} ${o1a} ${o1b} ${o2a} ${o2b} ${vmot} ${gnd} A4988_SUB`, subckts: [SUBCKT_DEFINITIONS.A4988_SUB] };
    }
    case 'ic_drv8825': {
      const [step='0', dir='0', en='0', m0='0', m1='0', a1='0', a2='0', b1='0', b2='0', vmot='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${step} ${dir} ${en} ${m0} ${m1} ${a1} ${a2} ${b1} ${b2} ${vmot} ${gnd} DRV8825_SUB`, subckts: [SUBCKT_DEFINITIONS.DRV8825_SUB] };
    }
    case 'ic_drv8833': {
      const [in1='0', in2='0', in3='0', in4='0', out1='0', out2='0', out3='0', out4='0', slp='0', vm='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${in1} ${in2} ${in3} ${in4} ${out1} ${out2} ${out3} ${out4} ${slp} ${vm} ${gnd} DRV8833_SUB`, subckts: [SUBCKT_DEFINITIONS.DRV8833_SUB] };
    }
    case 'ic_tb6612fng': {
      const [pwma='0', ain1='0', ain2='0', pwmb='0', bin1='0', bin2='0', stby='0', ao1='0', ao2='0', bo1='0', bo2='0', vm='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${pwma} ${ain1} ${ain2} ${pwmb} ${bin1} ${bin2} ${stby} ${ao1} ${ao2} ${bo1} ${bo2} ${vm} ${vcc} ${gnd} TB6612FNG_SUB`, subckts: [SUBCKT_DEFINITIONS.TB6612FNG_SUB] };
    }
    case 'ic_max31855': {
      const [tp='0', tn='0', sck='0', cs='0', so='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${tp} ${tn} ${sck} ${cs} ${so} ${vcc} ${gnd} MAX31855_SUB`, subckts: [SUBCKT_DEFINITIONS.MAX31855_SUB] };
    }
    case 'ic_dht11': {
      const [data='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${data} ${vcc} ${gnd} DHT11_SUB`, subckts: [SUBCKT_DEFINITIONS.DHT11_SUB] };
    }
    case 'ic_dht22': {
      const [data='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${data} ${vcc} ${gnd} DHT22_SUB`, subckts: [SUBCKT_DEFINITIONS.DHT22_SUB] };
    }
    case 'ic_bme280': {
      const [scl='0', sda='0', csb='0', sdo='0', vin='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${scl} ${sda} ${csb} ${sdo} ${vin} ${gnd} BME280_SUB`, subckts: [SUBCKT_DEFINITIONS.BME280_SUB] };
    }
    case 'ic_bme680': {
      const [scl='0', sda='0', cs='0', sdo='0', vin='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${scl} ${sda} ${cs} ${sdo} ${vin} ${gnd} BME680_SUB`, subckts: [SUBCKT_DEFINITIONS.BME680_SUB] };
    }
    case 'sensor_hcsr04': {
      const [vcc='0', trig='0', echo='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${vcc} ${trig} ${echo} ${gnd} HCSR04_SUB`, subckts: [SUBCKT_DEFINITIONS.HCSR04_SUB] };
    }
    case 'sensor_pir_hc_sr501': {
      const [outPin='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${outPin} ${vcc} ${gnd} PIR_SUB`, subckts: [SUBCKT_DEFINITIONS.PIR_SUB] };
    }
    case 'sensor_mq2': {
      const [aout='0', dout='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${aout} ${dout} ${vcc} ${gnd} MQ2_SUB`, subckts: [SUBCKT_DEFINITIONS.MQ2_SUB] };
    }
    case 'sensor_mq3': {
      const [aout='0', dout='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${aout} ${dout} ${vcc} ${gnd} MQ3_SUB`, subckts: [SUBCKT_DEFINITIONS.MQ3_SUB] };
    }
    case 'sensor_mq7': {
      const [aout='0', dout='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${aout} ${dout} ${vcc} ${gnd} MQ7_SUB`, subckts: [SUBCKT_DEFINITIONS.MQ7_SUB] };
    }
    case 'sensor_tsl2561': {
      const [scl='0', sda='0', addr='0', intPin='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${scl} ${sda} ${addr} ${intPin} ${vcc} ${gnd} TSL2561_SUB`, subckts: [SUBCKT_DEFINITIONS.TSL2561_SUB] };
    }
    case 'sensor_max30102': {
      const [scl='0', sda='0', intPin='0', vin='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${scl} ${sda} ${intPin} ${vin} ${gnd} MAX30102_SUB`, subckts: [SUBCKT_DEFINITIONS.MAX30102_SUB] };
    }
    case 'sensor_adxl345': {
      const [cs='0', int1='0', int2='0', sdo='0', sda='0', scl='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${cs} ${int1} ${int2} ${sdo} ${sda} ${scl} ${vcc} ${gnd} ADXL345_SUB`, subckts: [SUBCKT_DEFINITIONS.ADXL345_SUB] };
    }
    case 'sensor_tcs34725': {
      const [scl='0', sda='0', led='0', intPin='0', vin='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${scl} ${sda} ${led} ${intPin} ${vin} ${gnd} TCS34725_SUB`, subckts: [SUBCKT_DEFINITIONS.TCS34725_SUB] };
    }
    case 'sensor_mlx90614': {
      const [scl='0', sda='0', vin='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${scl} ${sda} ${vin} ${gnd} MLX90614_SUB`, subckts: [SUBCKT_DEFINITIONS.MLX90614_SUB] };
    }
    case 'sensor_vl53l0x': {
      const [scl='0', sda='0', xshut='0', gpio1='0', vin='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${scl} ${sda} ${xshut} ${gpio1} ${vin} ${gnd} VL53L0X_SUB`, subckts: [SUBCKT_DEFINITIONS.VL53L0X_SUB] };
    }
    case 'sensor_soil_moisture': {
      const [aout='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${aout} ${vcc} ${gnd} SOIL_SUB`, subckts: [SUBCKT_DEFINITIONS.SOIL_SUB] };
    }
    case 'sensor_ky038': {
      const [aout='0', dout='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${aout} ${dout} ${vcc} ${gnd} KY038_SUB`, subckts: [SUBCKT_DEFINITIONS.KY038_SUB] };
    }
    case 'sensor_reed_switch': {
      const [a='0', b='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} REED_SUB`, subckts: [SUBCKT_DEFINITIONS.REED_SUB] };
    }
    case 'sensor_piezo_buzzer': {
      const [pos='0', neg='0'] = nodes;
      return { line: `X_${comp.id} ${pos} ${neg} PIEZO_SUB`, subckts: [SUBCKT_DEFINITIONS.PIEZO_SUB] };
    }
    case 'sensor_rotary_encoder': {
      const [clk='0', dt='0', sw='0', vcc='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${clk} ${dt} ${sw} ${vcc} ${gnd} ENCODER_SUB`, subckts: [SUBCKT_DEFINITIONS.ENCODER_SUB] };
    }
    case 'ic_tc4420': {
      const [inPin='0', outPin='0', vdd='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${inPin} ${outPin} ${vdd} ${gnd} TC4420_SUB`, subckts: [SUBCKT_DEFINITIONS.TC4420_SUB] };
    }
    case 'ic_tc4427': {
      const [ina='0', inb='0', outa='0', outb='0', vdd='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${ina} ${inb} ${outa} ${outb} ${vdd} ${gnd} TC4427_SUB`, subckts: [SUBCKT_DEFINITIONS.TC4427_SUB] };
    }
    case 'ic_cd4049': {
      const [a1='0', y1='0', a2='0', y2='0', a3='0', y3='0', a4='0', y4='0', a5='0', y5='0', a6='0', y6='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${y1} ${a2} ${y2} ${a3} ${y3} ${a4} ${y4} ${a5} ${y5} ${a6} ${y6} ${vdd} ${vss} CD4049_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4049_SUB] };
    }
    case 'ic_cd4050': {
      const [a1='0', y1='0', a2='0', y2='0', a3='0', y3='0', a4='0', y4='0', a5='0', y5='0', a6='0', y6='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${y1} ${a2} ${y2} ${a3} ${y3} ${a4} ${y4} ${a5} ${y5} ${a6} ${y6} ${vdd} ${vss} CD4050_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4050_SUB] };
    }
    case 'ic_cd4052': {
      const [a='0', b='0', inh='0', comx='0', comy='0', x0='0', x1='0', x2='0', x3='0', y0='0', y1='0', y2='0', y3='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${inh} ${comx} ${comy} ${x0} ${x1} ${x2} ${x3} ${y0} ${y1} ${y2} ${y3} ${vdd} ${vss} CD4052_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4052_SUB] };
    }
    case 'ic_cd4053': {
      const [a='0', b='0', c='0', inh='0', x='0', x0='0', x1='0', y='0', y0='0', y1='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${b} ${c} ${inh} ${x} ${x0} ${x1} ${y} ${y0} ${y1} ${vdd} ${vss} CD4053_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4053_SUB] };
    }
    case 'ic_cd4070': {
      const [a1='0', b1='0', y1='0', a2='0', b2='0', y2='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${b1} ${y1} ${a2} ${b2} ${y2} ${vdd} ${vss} CD4070_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4070_SUB] };
    }
    case 'ic_cd4071': {
      const [a1='0', b1='0', y1='0', a2='0', b2='0', y2='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${b1} ${y1} ${a2} ${b2} ${y2} ${vdd} ${vss} CD4071_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4071_SUB] };
    }
    case 'ic_cd4073': {
      const [a1='0', b1='0', c1='0', y1='0', a2='0', b2='0', c2='0', y2='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${b1} ${c1} ${y1} ${a2} ${b2} ${c2} ${y2} ${vdd} ${vss} CD4073_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4073_SUB] };
    }
    case 'ic_cd4077': {
      const [a1='0', b1='0', y1='0', a2='0', b2='0', y2='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${b1} ${y1} ${a2} ${b2} ${y2} ${vdd} ${vss} CD4077_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4077_SUB] };
    }
    case 'ic_cd4081': {
      const [a1='0', b1='0', y1='0', a2='0', b2='0', y2='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${b1} ${y1} ${a2} ${b2} ${y2} ${vdd} ${vss} CD4081_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4081_SUB] };
    }
    case 'ic_cd4093': {
      const [a1='0', b1='0', y1='0', a2='0', b2='0', y2='0', vdd='0', vss='0'] = nodes;
      return { line: `X_${comp.id} ${a1} ${b1} ${y1} ${a2} ${b2} ${y2} ${vdd} ${vss} CD4093_SUB`, subckts: [SUBCKT_DEFINITIONS.CD4093_SUB] };
    }
    case 'diode_1n4007': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} D1N4007_SUB`, subckts: [SUBCKT_DEFINITIONS.D1N4007_SUB] };
    }
    case 'diode_1n5819': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} D1N5819_SUB`, subckts: [SUBCKT_DEFINITIONS.D1N5819_SUB] };
    }
    case 'diode_1n5822': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} D1N5822_SUB`, subckts: [SUBCKT_DEFINITIONS.D1N5822_SUB] };
    }
    case 'diode_1n5408': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} D1N5408_SUB`, subckts: [SUBCKT_DEFINITIONS.D1N5408_SUB] };
    }
    case 'diode_zener_1n4733a': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} D1N4733A_SUB`, subckts: [SUBCKT_DEFINITIONS.D1N4733A_SUB] };
    }
    case 'diode_zener_1n4742a': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} D1N4742A_SUB`, subckts: [SUBCKT_DEFINITIONS.D1N4742A_SUB] };
    }
    case 'diode_bzx55c5v1': {
      const [a='0', k='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} DBZX55C5V1_SUB`, subckts: [SUBCKT_DEFINITIONS.DBZX55C5V1_SUB] };
    }
    case 'transistor_2n2222a': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_2N2222A_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_2N2222A_SUB] };
    }
    case 'transistor_2n2907a': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_2N2907A_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_2N2907A_SUB] };
    }
    case 'transistor_2n3904': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_2N3904_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_2N3904_SUB] };
    }
    case 'transistor_2n3906': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_2N3906_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_2N3906_SUB] };
    }
    case 'transistor_bc547': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_BC547_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_BC547_SUB] };
    }
    case 'transistor_bc557': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_BC557_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_BC557_SUB] };
    }
    case 'transistor_bd139': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_BD139_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_BD139_SUB] };
    }
    case 'transistor_bd140': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_BD140_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_BD140_SUB] };
    }
    case 'transistor_2n3055': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_2N3055_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_2N3055_SUB] };
    }
    case 'transistor_tip31c': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_TIP31C_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_TIP31C_SUB] };
    }
    case 'transistor_tip32c': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_TIP32C_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_TIP32C_SUB] };
    }
    case 'transistor_tip122': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_TIP122_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_TIP122_SUB] };
    }
    case 'transistor_tip127': {
      const [b='0', c='0', e='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${e} BJT_TIP127_SUB`, subckts: [SUBCKT_DEFINITIONS.BJT_TIP127_SUB] };
    }

    // BATCH 18 CASES
    case 'ic_attiny85': {
      const [pb5='0', pb3='0', pb4='0', gnd='0', pb0='0', pb1='0', pb2='0', vcc='0'] = nodes;
      return { line: `X_${comp.id} ${pb5} ${pb3} ${pb4} ${gnd} ${pb0} ${pb1} ${pb2} ${vcc} MCU_ATTINY85_SUB`, subckts: [SUBCKT_DEFINITIONS.MCU_ATTINY85_SUB] };
    }
    case 'ic_pic16f84a': {
      const [ra2='0', ra3='0', ra4='0', mclr='0', vss='0', rb0='0', rb1='0', rb2='0', rb3='0', rb4='0', rb5='0', rb6='0', rb7='0', vdd='0', osc1='0', osc2='0', ra0='0', ra1='0'] = nodes;
      return { line: `X_${comp.id} ${ra2} ${ra3} ${ra4} ${mclr} ${vss} ${rb0} ${rb1} ${rb2} ${rb3} ${rb4} ${rb5} ${rb6} ${rb7} ${vdd} ${osc1} ${osc2} ${ra0} ${ra1} MCU_PIC16F84A_SUB`, subckts: [SUBCKT_DEFINITIONS.MCU_PIC16F84A_SUB] };
    }
    case 'ic_pic16f877a': {
      const [mclr='0', ra0='0', ra1='0', ra2='0', ra3='0', vss='0', vdd='0', osc1='0', osc2='0', rb0='0', rb1='0', rb2='0', rb3='0', rc0='0', rc1='0', rc2='0'] = nodes;
      return { line: `X_${comp.id} ${mclr} ${ra0} ${ra1} ${ra2} ${ra3} ${vss} ${vdd} ${osc1} ${osc2} ${rb0} ${rb1} ${rb2} ${rb3} ${rc0} ${rc1} ${rc2} MCU_PIC16F877A_SUB`, subckts: [SUBCKT_DEFINITIONS.MCU_PIC16F877A_SUB] };
    }
    case 'ic_stm32f103c8t6': {
      const [v33='0', gnd='0', vbat='0', nrst='0', pa0='0', pa1='0', pa2='0', pa3='0', pc13='0', pb11='0', pb10='0', pb1='0', pb0='0', pa10='0', pa9='0', pa8='0'] = nodes;
      return { line: `X_${comp.id} ${v33} ${gnd} ${vbat} ${nrst} ${pa0} ${pa1} ${pa2} ${pa3} ${pc13} ${pb11} ${pb10} ${pb1} ${pb0} ${pa10} ${pa9} ${pa8} MCU_STM32F103_SUB`, subckts: [SUBCKT_DEFINITIONS.MCU_STM32F103_SUB] };
    }
    case 'ic_esp32_wroom': {
      const [v33='0', en='0', vp='0', vn='0', io34='0', io35='0', io32='0', io33='0', txd0='0', gnd='0', io13='0', io12='0', io14='0', io27='0', io26='0', io25='0'] = nodes;
      return { line: `X_${comp.id} ${v33} ${en} ${vp} ${vn} ${io34} ${io35} ${io32} ${io33} ${txd0} ${gnd} ${io13} ${io12} ${io14} ${io27} ${io26} ${io25} MCU_ESP32_WROOM_SUB`, subckts: [SUBCKT_DEFINITIONS.MCU_ESP32_WROOM_SUB] };
    }
    case 'ic_raspberry_pi_pico': {
      const [gp0='0', gp1='0', gnd1='0', gp2='0', gp3='0', gp4='0', gp5='0', gnd2='0', run='0', gp15='0', gp14='0', vbus='0', vsys='0', gnd3='0', v33_en='0', v33='0'] = nodes;
      return { line: `X_${comp.id} ${gp0} ${gp1} ${gnd1} ${gp2} ${gp3} ${gp4} ${gp5} ${gnd2} ${run} ${gp15} ${gp14} ${vbus} ${vsys} ${gnd3} ${v33_en} ${v33} MCU_RPI_PICO_SUB`, subckts: [SUBCKT_DEFINITIONS.MCU_RPI_PICO_SUB] };
    }
    case 'optocoupler_6n137': {
      const [nc1='0', a='0', k='0', nc4='0', gnd='0', vo='0', ve='0', vcc='0'] = nodes;
      return { line: `X_${comp.id} ${nc1} ${a} ${k} ${nc4} ${gnd} ${vo} ${ve} ${vcc} OPTO_6N137_SUB`, subckts: [SUBCKT_DEFINITIONS.OPTO_6N137_SUB] };
    }
    case 'optocoupler_moc3021': {
      const [a='0', k='0', nc3='0', mt1='0', nc5='0', mt2='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} ${nc3} ${mt1} ${nc5} ${mt2} OPTO_MOC3021_SUB`, subckts: [SUBCKT_DEFINITIONS.OPTO_MOC3021_SUB] };
    }
    case 'optocoupler_moc3041': {
      const [a='0', k='0', nc3='0', mt1='0', nc5='0', mt2='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} ${nc3} ${mt1} ${nc5} ${mt2} OPTO_MOC3041_SUB`, subckts: [SUBCKT_DEFINITIONS.OPTO_MOC3041_SUB] };
    }
    case 'optocoupler_4n25': {
      const [a='0', k='0', nc='0', e='0', c='0', b='0'] = nodes;
      return { line: `X_${comp.id} ${a} ${k} ${nc} ${e} ${c} ${b} OPTO_4N25_SUB`, subckts: [SUBCKT_DEFINITIONS.OPTO_4N25_SUB] };
    }
    case 'display_ili9341': {
      const [vcc='0', gnd='0', cs='0', rst='0', dc='0', mosi='0', sck='0', led='0', miso='0'] = nodes;
      return { line: `X_${comp.id} ${vcc} ${gnd} ${cs} ${rst} ${dc} ${mosi} ${sck} ${led} ${miso} DISP_ILI9341_SUB`, subckts: [SUBCKT_DEFINITIONS.DISP_ILI9341_SUB] };
    }
    case 'display_st7789': {
      const [gnd='0', vcc='0', scl='0', sda='0', res='0', dc='0', blk='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${vcc} ${scl} ${sda} ${res} ${dc} ${blk} DISP_ST7789_SUB`, subckts: [SUBCKT_DEFINITIONS.DISP_ST7789_SUB] };
    }
    case 'display_ssd1306': {
      const [gnd='0', vcc='0', scl='0', sda='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${vcc} ${scl} ${sda} DISP_SSD1306_SUB`, subckts: [SUBCKT_DEFINITIONS.DISP_SSD1306_SUB] };
    }
    case 'display_nokia5110': {
      const [rst='0', ce='0', dc='0', din='0', clk='0', vcc='0', light='0', gnd='0'] = nodes;
      return { line: `X_${comp.id} ${rst} ${ce} ${dc} ${din} ${clk} ${vcc} ${light} ${gnd} DISP_NOKIA5110_SUB`, subckts: [SUBCKT_DEFINITIONS.DISP_NOKIA5110_SUB] };
    }
    case 'display_lcd1602_i2c': {
      const [gnd='0', vcc='0', sda='0', scl='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${vcc} ${sda} ${scl} DISP_LCD1602_I2C_SUB`, subckts: [SUBCKT_DEFINITIONS.DISP_LCD1602_I2C_SUB] };
    }
    case 'display_lcd2004_i2c': {
      const [gnd='0', vcc='0', sda='0', scl='0'] = nodes;
      return { line: `X_${comp.id} ${gnd} ${vcc} ${sda} ${scl} DISP_LCD2004_I2C_SUB`, subckts: [SUBCKT_DEFINITIONS.DISP_LCD2004_I2C_SUB] };
    }
    case 'ic_ne5534a': {
      const [bal1='0', inm='0', inp='0', vm='0', bal2='0', out='0', vp='0', compPin='0'] = nodes;
      return { line: `X_${comp.id} ${bal1} ${inm} ${inp} ${vm} ${bal2} ${out} ${vp} ${compPin} OPAMP_NE5534A_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_NE5534A_SUB] };
    }
    case 'ic_opa134': {
      const [nc1='0', inm='0', inp='0', vm='0', nc5='0', out='0', vp='0', nc8='0'] = nodes;
      return { line: `X_${comp.id} ${nc1} ${inm} ${inp} ${vm} ${nc5} ${out} ${vp} ${nc8} OPAMP_OPA134_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_OPA134_SUB] };
    }
    case 'ic_opa627': {
      const [trim1='0', inm='0', inp='0', vm='0', trim2='0', out='0', vp='0', nc='0'] = nodes;
      return { line: `X_${comp.id} ${trim1} ${inm} ${inp} ${vm} ${trim2} ${out} ${vp} ${nc} OPAMP_OPA627_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_OPA627_SUB] };
    }
    case 'ic_lt1028': {
      const [trim1='0', inm='0', inp='0', vm='0', trim2='0', out='0', vp='0', decomp='0'] = nodes;
      return { line: `X_${comp.id} ${trim1} ${inm} ${inp} ${vm} ${trim2} ${out} ${vp} ${decomp} OPAMP_LT1028_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_LT1028_SUB] };
    }
    case 'ic_ad823': {
      const [out1='0', in1m='0', in1p='0', vm='0', in2p='0', in2m='0', out2='0', vp='0'] = nodes;
      return { line: `X_${comp.id} ${out1} ${in1m} ${in1p} ${vm} ${in2p} ${in2m} ${out2} ${vp} OPAMP_AD823_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_AD823_SUB] };
    }
    case 'ic_lm392': {
      const [out1='0', in1m='0', in1p='0', gnd='0', in2p='0', in2m='0', out2='0', vcc='0'] = nodes;
      return { line: `X_${comp.id} ${out1} ${in1m} ${in1p} ${gnd} ${in2p} ${in2m} ${out2} ${vcc} OPAMP_LM392_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_LM392_SUB] };
    }
    case 'ic_tl062': {
      const [out1='0', in1m='0', in1p='0', vm='0', in2p='0', in2m='0', out2='0', vp='0'] = nodes;
      return { line: `X_${comp.id} ${out1} ${in1m} ${in1p} ${vm} ${in2p} ${in2m} ${out2} ${vp} OPAMP_TL062_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_TL062_SUB] };
    }
    case 'ic_tl064': {
      const [out1='0', in1m='0', in1p='0', vp='0', in2p='0', in2m='0', out2='0', out3='0', in3m='0', in3p='0', vm='0', in4p='0', in4m='0', out4='0'] = nodes;
      return { line: `X_${comp.id} ${out1} ${in1m} ${in1p} ${vp} ${in2p} ${in2m} ${out2} ${out3} ${in3m} ${in3p} ${vm} ${in4p} ${in4m} ${out4} OPAMP_TL064_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_TL064_SUB] };
    }
    case 'ic_lm301a': {
      const [bal1='0', inm='0', inp='0', vm='0', bal2='0', out='0', vp='0', compPin='0'] = nodes;
      return { line: `X_${comp.id} ${bal1} ${inm} ${inp} ${vm} ${bal2} ${out} ${vp} ${compPin} OPAMP_LM301A_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_LM301A_SUB] };
    }
    case 'ic_lf411': {
      const [off1='0', inm='0', inp='0', vm='0', off2='0', out='0', vp='0', nc='0'] = nodes;
      return { line: `X_${comp.id} ${off1} ${inm} ${inp} ${vm} ${off2} ${out} ${vp} ${nc} OPAMP_LF411_SUB`, subckts: [SUBCKT_DEFINITIONS.OPAMP_LF411_SUB] };
    }
    case 'ic_max6921': {
      const [vbb='0', clk='0', load='0', din='0', blank='0', gnd='0', out0='0', out1='0', out2='0', out3='0', out4='0', out5='0', out6='0', dout='0'] = nodes;
      return { line: `X_${comp.id} ${vbb} ${clk} ${load} ${din} ${blank} ${gnd} ${out0} ${out1} ${out2} ${out3} ${out4} ${out5} ${out6} ${dout} DRIVER_MAX6921_SUB`, subckts: [SUBCKT_DEFINITIONS.DRIVER_MAX6921_SUB] };
    }
    case 'ic_uln2004': {
      const [in1='0', in2='0', in3='0', in4='0', in5='0', in6='0', in7='0', gnd='0', com='0', out7='0', out6='0', out5='0', out4='0', out3='0', out2='0', out1='0'] = nodes;
      return { line: `X_${comp.id} ${in1} ${in2} ${in3} ${in4} ${in5} ${in6} ${in7} ${gnd} ${com} ${out7} ${out6} ${out5} ${out4} ${out3} ${out2} ${out1} DRIVER_ULN2004_SUB`, subckts: [SUBCKT_DEFINITIONS.DRIVER_ULN2004_SUB] };
    }
    case 'ic_sn74lvc245': {
      const [dir='0', a1='0', a2='0', a3='0', a4='0', a5='0', a6='0', a7='0', a8='0', gnd='0', b8='0', b7='0', b6='0', b5='0', b4='0', b3='0', b2='0', b1='0', oe='0', vcc='0'] = nodes;
      return { line: `X_${comp.id} ${dir} ${a1} ${a2} ${a3} ${a4} ${a5} ${a6} ${a7} ${a8} ${gnd} ${b8} ${b7} ${b6} ${b5} ${b4} ${b3} ${b2} ${b1} ${oe} ${vcc} LOGIC_74LVC245_SUB`, subckts: [SUBCKT_DEFINITIONS.LOGIC_74LVC245_SUB] };
    }
    case 'ic_cd4511': {
      const [b='0', c='0', lt='0', bl='0', le='0', d='0', a='0', vss='0', vdd='0', qa='0', qb='0', qc='0', qd='0', qe='0', qf='0', qg='0'] = nodes;
      return { line: `X_${comp.id} ${b} ${c} ${lt} ${bl} ${le} ${d} ${a} ${vss} ${vdd} ${qa} ${qb} ${qc} ${qd} ${qe} ${qf} ${qg} LOGIC_CD4511_SUB`, subckts: [SUBCKT_DEFINITIONS.LOGIC_CD4511_SUB] };
    }
    default:
      return null;
  }
}
