// Auto-extracted SPICE subcircuit library for netlisting.
/** Shared GM-C op-amp macromodel generator (C-infinity smooth tanh + dominant pole, immune to gmin-stepping collapse). */
interface OpampChannelSpec {
  idx: number;
  inp: string;
  inn: string;
  out: string;
}

function buildOpampGmcSubckt(opts: {
  name: string;
  comment: string;
  ports: string;
  vcc: string;
  vee: string;
  dropHi: number;
  dropLo?: number;
  rin?: string;
  rout?: number;
  channels: OpampChannelSpec[];
  extraLines?: string[];
  hasGndPort?: boolean;
}): string {
  const {
    name,
    comment,
    ports,
    vcc,
    vee,
    dropHi,
    dropLo = dropHi,
    rin = '1T',
    rout = 50,
    channels,
    extraLines = [],
    hasGndPort = false,
  } = opts;
  const ref = hasGndPort ? 'gnd' : '0';
  const chLines = channels.flatMap(({ idx, inp, inn, out }) => [
    `R_in${idx} ${inp} ${inn} ${rin}`,
    `R_bip${idx} ${inp} ${ref} 100Meg`,
    `R_bin${idx} ${inn} ${ref} 100Meg`,
    `B_mid${idx} vmid${idx} ${ref} V = (max(V(${vee}), V(${vcc})-${dropHi}) + min(max(V(${vee}), V(${vcc})-${dropHi}), V(${vee})+${dropLo})) / 2`,
    `B_gm${idx} ${ref} vc${idx} I = (V(${vcc}) > V(${vee}) + 1.0) ? (0.065 * tanh((0.094248 * (V(${inp}) - V(${inn}))) / 0.065)) : 0`,
    `R_p${idx} vc${idx} vmid${idx} 2122065.9`,
    `C_c${idx} vc${idx} ${ref} 5n`,
    `B_cl${idx} vc${idx} ${ref} I = 2.0 * (max(0, V(vc${idx}) - max(V(${vee}), V(${vcc}) - ${dropHi})) - max(0, min(max(V(${vee}), V(${vcc}) - ${dropHi}), V(${vee}) + ${dropLo}) - V(vc${idx})))`,
    `B_o${idx} o${idx}_i ${ref} V = V(vc${idx})`,
    `R_o${idx} o${idx}_i ${out} ${rout}`,
    `R_ol${idx} ${out} ${ref} 100Meg`,
  ]);
  const railLines = [`R_vcc ${vcc} ${ref} 100Meg`];
  if (vee !== ref) {
    railLines.push(`R_vee ${vee} ${ref} 100Meg`);
  }
  return [
    `* ${comment}`,
    `.subckt ${name} ${ports}`,
    ...chLines,
    ...railLines,
    ...extraLines,
    `.ends ${name}`,
  ].join('\n');
}

/** Shared instrumentation-amplifier macromodel with DC bias paths on RG/REF/supply/input pins. */
function buildInstAmpSubckt(opts: {
  name: string;
  comment: string;
  ports: string;
  inp: string;
  inm: string;
  rg1: string;
  rg2: string;
  refPin: string;
  out: string;
  vcc: string;
  vee: string;
  dropHi: number;
  dropLo?: number;
  defaultRg?: number;
}): string {
  const { name, comment, ports, inp, inm, rg1, rg2, refPin, out, vcc, vee, dropHi, dropLo = dropHi, defaultRg } = opts;
  const lines = [
    `.subckt ${name} ${ports}`,
    `* ${comment}`,
    `R_in ${inp} ${inm} 100Meg`,
    `R_incm1 ${inp} 0 100Meg`,
    `R_incm2 ${inm} 0 100Meg`,
    `R_rg1 ${rg1} 0 100Meg`,
    `R_rg2 ${rg2} 0 100Meg`,
    `R_ref ${refPin} 0 100Meg`,
    `R_vcc ${vcc} 0 100Meg`,
    `R_vee ${vee} 0 100Meg`,
    `R_out ${out} ${refPin} 100Meg`,
  ];
  if (defaultRg !== undefined) {
    lines.push(`R_gain ${rg1} ${rg2} ${defaultRg}`);
  }
  lines.push(
    `B_out ${out} 0 V = min(max(10 * (V(${inp}) - V(${inm})) + V(${refPin}), V(${vee}) + ${dropLo}), V(${vcc}) - ${dropHi})`,
    `.ends ${name}`,
  );
  return lines.join('\n');
}

/** Shared dual-clock up/down synchronous counter generator for 74HC192 (BCD 0..9) and 74HC193 (binary 0..15). */
function buildDualClockCounter(isBcd: boolean): string {
  const name = isBcd ? 'HC192_SUB' : 'HC193_SUB';
  const ports = isBcd
    ? 'CPU CPD MR PL D0 Q0 Q1 Q2 Q3 TCU TCD VCC GND'
    : 'CPU CPD MR PL P0 P1 P2 P3 Q0 Q1 Q2 Q3 TCU TCD VCC GND';
  const maxVal = isBcd ? 9 : 15;
  const senseBits = [0, 1, 2, 3]
    .map((i) => `B_b${i} b${i} GND V = (V(Q${i},GND) > 0.5*V(vhi,GND)) ? 1 : 0\nR_b${i} b${i} GND 1Meg`)
    .join('\n');
  const stageCells = [0, 1, 2, 3]
    .map((i) => {
      const loadHigh = isBcd ? (i === 0 ? ' && V(D0,GND) > 0.5*V(vhi,GND)' : ' && 0 > 1') : ` && V(P${i},GND) > 0.5*V(vhi,GND)`;
      const loadLow = isBcd ? (i === 0 ? ' && V(D0,GND) <= 0.5*V(vhi,GND)' : '') : ` && V(P${i},GND) <= 0.5*V(vhi,GND)`;
      return [
        `B_p${i} p_${i} GND V = (V(MR,GND) < 0.5*V(vhi,GND) && V(PL,GND) < 0.5*V(vhi,GND)${loadHigh}) ? 0 : V(vhi,GND)`,
        `B_c${i} c_${i} GND V = (V(MR,GND) > 0.5*V(vhi,GND) || (V(PL,GND) < 0.5*V(vhi,GND)${loadLow})) ? 0 : V(vhi,GND)`,
        `R_p${i} p_${i} GND 1Meg`,
        `R_c${i} c_${i} GND 1Meg`,
        `X_${i} n${i} clk_c p_${i} c_${i} Q${i} q${i}b vhi GND DFF_7474`,
      ].join('\n');
    })
    .join('\n');

  return `.subckt ${name} ${ports}
* 74HC${isBcd ? '192 BCD (0..9)' : '193 binary (0..15)'} dual-clock sync up/down counter (rising CPU counts UP, rising CPD counts DOWN, async MR/PL)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_dir dir_drv GND V = (V(CPU,GND) < 0.5*V(vhi,GND)) ? 1 : ((V(CPD,GND) < 0.5*V(vhi,GND)) ? 0 : ((V(dir,GND) > 0.5) ? 1 : 0))
R_dir dir_drv dir 50
R_dir_leak dir GND 1Meg
C_dir dir GND 50p
B_up up GND V = (V(dir,GND) > 0.5) ? 1 : 0
R_up up GND 1Meg
B_clk clk_c GND V = (V(CPU,GND) > 0.5*V(vhi,GND) && V(CPD,GND) > 0.5*V(vhi,GND)) ? V(vhi,GND) : 0
R_clk clk_c GND 1Meg
${senseBits}
B_cur cur GND V = V(b0,GND) + 2*V(b1,GND) + 4*V(b2,GND) + 8*V(b3,GND)
R_cur cur GND 1Meg
B_nxt nxt GND V = (V(up,GND) > 0.5) ? ((V(cur,GND) > ${maxVal - 0.5}) ? 0 : (V(cur,GND) + 1)) : ((V(cur,GND) < 0.5) ? ${maxVal} : (V(cur,GND) - 1))
R_nxt nxt GND 1Meg
B_n3 n3 GND V = (V(nxt,GND) > 7.5) ? V(vhi,GND) : 0
B_r3 r3 GND V = (V(nxt,GND) > 7.5) ? (V(nxt,GND) - 8) : V(nxt,GND)
B_n2 n2 GND V = (V(r3,GND) > 3.5) ? V(vhi,GND) : 0
B_r2 r2 GND V = (V(r3,GND) > 3.5) ? (V(r3,GND) - 4) : V(r3,GND)
B_n1 n1 GND V = (V(r2,GND) > 1.5) ? V(vhi,GND) : 0
B_n0 n0 GND V = ((V(nxt,GND) - 2*V(n1,GND)/V(vhi,GND) - 4*V(n2,GND)/V(vhi,GND) - 8*V(n3,GND)/V(vhi,GND)) > 0.5) ? V(vhi,GND) : 0
R_r3 r3 GND 1Meg
R_r2 r2 GND 1Meg
R_n0 n0 GND 1Meg
R_n1 n1 GND 1Meg
R_n2 n2 GND 1Meg
R_n3 n3 GND 1Meg
${stageCells}
B_tcu TCU GND V = (V(cur,GND) > ${maxVal - 0.5} && V(CPU,GND) < 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_tcd TCD GND V = (V(cur,GND) < 0.5 && V(CPD,GND) < 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
.ends ${name}`;
}

/** Shared closed-loop error-integrator switching regulator generator for LM2575 buck and TPS61023 boost. */
function buildSwitchingRegulator(isBoost: boolean): string {
  const name = isBoost ? 'TPS61023_SUB' : 'LM2575_SUB';
  const enPin = isBoost ? 'EN' : 'ONB';
  const ports = `VIN VOUT GND FB ${enPin}`.replace('FB ' + enPin, isBoost ? 'EN FB' : 'FB ONB');
  const enCond = isBoost ? 'V(EN,GND) > 0.8 && V(VIN,GND) > 0.7' : 'V(ONB,GND) < 1.3 && V(VIN,GND) > 4.5';
  const vrefExpr = isBoost ? '0.595' : '1.23*(1-exp(-time/10u))';
  const [fbHi, fbLo, gm] = isBoost ? ['444k', '60k', '20m'] : ['400k', '130.7k', '5m'];
  const dutyExpr = isBoost ? '0.5 + 0.5*tanh(2.5*(V(err_c,GND) - 0.5))' : 'min(max(V(err_c,GND), 0), 1)';
  const errClamp = isBoost
    ? '- V(err_c,GND)/100k'
    : '- (V(err_c,GND) > 1 ? 0.1*(V(err_c,GND)-1) : (V(err_c,GND) < 0 ? 0.1*V(err_c,GND) : 0))';
  const errPull = isBoost ? '-V(err_c,GND)/100' : '-V(err_c,GND)*5m';
  const rErr = isBoost ? '100k' : '10Meg';
  const targetExpr = isBoost
    ? 'min(5.5, max(0, V(VIN,GND)-0.2) + V(duty,GND)*(5.5 - max(0, V(VIN,GND)-0.2)))'
    : 'V(duty,GND)*max(0, V(VIN,GND)-1.0) + 0.008*sin(2*3.14159*52000*time)*(V(duty,GND)>0.02)';

  return `.subckt ${name} ${ports}
* ${isBoost ? 'TPS61023 Synchronous Boost Converter (VREF=0.595V; open FB defaults to 5.0V)' : 'LM2575-ADJ/5.0 52kHz Buck Switching Regulator (VREF=1.23V; open FB defaults to 5.0V)'}
R_vin VIN GND 100k
R_en_in ${enPin} GND 1Meg
B_en en_i GND V = (${enCond}) ? 1 : 0
R_en en_i GND 1Meg
R_fb_hi VOUT FB ${fbHi}
R_fb_lo FB GND ${fbLo}
B_err GND err_c I = (V(en_i,GND) > 0.5) ? ((${vrefExpr} - V(FB,GND))*${gm} ${errClamp}) : (${errPull})
C_err err_c GND 5n
R_err err_c GND ${rErr}
B_duty duty GND V = ${dutyExpr}
R_duty duty GND 1Meg
B_vout VOUT GND I = (V(en_i,GND) > 0.5) ? (V(VOUT,GND) - (${targetExpr})) / 0.15 : V(VOUT,GND)/100k
R_vout VOUT GND 100k
.ends ${name}`;
}

export const SUBCKT_DEFINITIONS: Record<string, string> = {
  NAND2: `.subckt NAND2 A B Y GND
B_E1 Y GND V = (V(A) > 1.5 && V(B) > 1.5) ? 0 : 5
Rout Y GND 10Meg
.ends NAND2`,

  NOR2: `.subckt NOR2 A B Y GND
B_E1 Y GND V = (V(A) > 1.5 || V(B) > 1.5) ? 0 : 5
Rout Y GND 10Meg
.ends NOR2`,

  NOT1: `.subckt NOT1 A Y GND
B_E1 Y GND V = (V(A) > 1.5) ? 0 : 5
Rout Y GND 10Meg
.ends NOT1`,

  AND2: `.subckt AND2 A B Y GND
B_E1 Y GND V = (V(A) > 1.5 && V(B) > 1.5) ? 5 : 0
Rout Y GND 10Meg
.ends AND2`,

  OR2: `.subckt OR2 A B Y GND
B_E1 Y GND V = (V(A) > 1.5 || V(B) > 1.5) ? 5 : 0
Rout Y GND 10Meg
.ends OR2`,

  XOR2: `.subckt XOR2 A B Y GND
B_E1 Y GND V = ((V(A) > 1.5) != (V(B) > 1.5)) ? 5 : 0
Rout Y GND 10Meg
.ends XOR2`,

  // LM741 / uA741 single op-amp Boyle-style GM-C macromodel (AOL=200k, GBW=1MHz, SR=0.5V/us, Ib=80n)
  UA741_SUB: `.subckt UA741_SUB INP INM VCC VEE OUT
Rin INP INM 2Meg
B_ibp VCC INP I = (V(VCC) > V(VEE) + 1.0) ? 80n : 0
B_ibm VCC INM I = (V(VCC) > V(VEE) + 1.0) ? 80n : 0
B_mid vmid 0 V = (max(V(VEE), V(VCC)-1.5) + min(max(V(VEE), V(VCC)-1.5), V(VEE)+1.5)) / 2
B_gm 0 vc I = (V(VCC) > V(VEE) + 1.0) ? (0.0025 * tanh((0.031416 * (V(INP) - V(INM))) / 0.0025)) : 0
R_p vc vmid 6366197.7
C_c vc 0 5n
B_clamp vc 0 I = 0.2 * (max(0, V(vc) - max(V(VEE), V(VCC) - 1.5)) - max(0, min(max(V(VEE), V(VCC) - 1.5), V(VEE) + 1.5) - V(vc)))
B_buf out_int 0 V = V(vc)
R_out out_int OUT 75
Rvcc VCC 0 100Meg
Rvee VEE 0 100Meg
.ends UA741_SUB`,

  // LM358 Dual Single-Supply Op-Amp GM-C macromodel (AOL=100k, GBW=1MHz, SR=0.4V/us, Ib=45n, VEE+0.05..VCC-1.5V)
  LM358: `.subckt LM358 IN1P IN1M OUT1 IN2P IN2M OUT2 VCC GND
Rin1 IN1P IN1M 2Meg
B_ib1p IN1P GND I = (V(VCC,GND) > 1.5) ? 45n : 0
B_ib1m IN1M GND I = (V(VCC,GND) > 1.5) ? 45n : 0
B_mid1 vmid1 0 V = (max(V(GND), V(VCC)-1.5) + min(max(V(GND), V(VCC)-1.5), V(GND)+0.05)) / 2
B_gm1 0 vc1 I = (V(VCC,GND) > 1.5) ? (0.0020 * tanh((0.031416 * (V(IN1P) - V(IN1M))) / 0.0020)) : 0
R_p1 vc1 vmid1 3183098.9
C_c1 vc1 0 5n
B_cl1 vc1 0 I = 0.2 * (max(0, V(vc1) - max(V(GND), V(VCC) - 1.5)) - max(0, min(max(V(GND), V(VCC) - 1.5), V(GND) + 0.05) - V(vc1)))
B_o1 o1_i 0 V = V(vc1)
R_o1 o1_i OUT1 50
Rin2 IN2P IN2M 2Meg
B_ib2p IN2P GND I = (V(VCC,GND) > 1.5) ? 45n : 0
B_ib2m IN2M GND I = (V(VCC,GND) > 1.5) ? 45n : 0
B_mid2 vmid2 0 V = (max(V(GND), V(VCC)-1.5) + min(max(V(GND), V(VCC)-1.5), V(GND)+0.05)) / 2
B_gm2 0 vc2 I = (V(VCC,GND) > 1.5) ? (0.0020 * tanh((0.031416 * (V(IN2P) - V(IN2M))) / 0.0020)) : 0
R_p2 vc2 vmid2 3183098.9
C_c2 vc2 0 5n
B_cl2 vc2 0 I = 0.2 * (max(0, V(vc2) - max(V(GND), V(VCC) - 1.5)) - max(0, min(max(V(GND), V(VCC) - 1.5), V(GND) + 0.05) - V(vc2)))
B_o2 o2_i 0 V = V(vc2)
R_o2 o2_i OUT2 50
Rvcc VCC GND 100Meg
.ends LM358`,

  LM555_BEHAVIORAL: `.subckt LM555_BEHAVIORAL GND TRIG OUT RESET VCC DIS THR CTRL
R_d1 VCC CTRL 5k
R_d2 CTRL ref_lo 5k
R_d3 ref_lo GND 5k
C_latch latch GND 10p
B_hold latch_hold GND V = 4 * tanh(V(latch,GND) * 50)
R_hold latch_hold latch 100k
B_set set_drv GND V = (V(RESET,GND) < 0.8) ? -5 : 5 * tanh((V(ref_lo,GND) - V(TRIG,GND)) * 50000)
R_set set_drv set_mid 200
D_set set_mid latch DMOD555
B_rst rst_drv GND V = (V(RESET,GND) < 0.8) ? -5 : 5 * tanh((V(CTRL,GND) - V(THR,GND)) * 50000)
R_rst rst_drv rst_mid 200
D_rst latch rst_mid DMOD555
B_out out_i GND V = (V(RESET,GND) < 0.8) ? 0 : ((V(latch,GND) > 0) ? max(0, V(VCC,GND)-1.2) : 0)
R_out_drv out_i OUT 10
C_out_filt OUT GND 10p
B_dis_gate dis_gate GND V = (V(RESET,GND) < 0.8) ? 5 : ((V(latch,GND) > 0) ? 0 : 5)
S_dis DIS GND dis_gate GND SMOD555
.model SMOD555 SW(VT=2.5 VH=0.5 RON=10 ROFF=10Meg)
.model DMOD555 D(IS=1e-14 RS=1)
.ends LM555_BEHAVIORAL`,

  LM317_REG: `.subckt LM317_REG ADJ OUT IN
R_in IN 0 100Meg
B_reg out_i 0 V = min(max(0, V(IN)-1.8), max(0, V(ADJ) + 1.25))
R_ser out_i OUT 0.05
I_adj IN ADJ 50u
R_out OUT 0 10Meg
.ends LM317_REG`,

  TL431_REF: `.subckt TL431_REF REF CATHODE ANODE
B_shunt CATHODE ANODE I = (V(REF,ANODE) > 2.495 && V(CATHODE,ANODE) > 1.5) ? min(0.15, 100*(V(REF,ANODE) - 2.495)) : 0
R_leak CATHODE ANODE 10Meg
R_in REF ANODE 100Meg
.ends TL431_REF`,

  // â”€â”€ Discrete Semiconductors â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // NPN BJT â€” Ebers-Moll behavioural model (IS=1e-14, BF=200)
  BJT_NPN: `.subckt BJT_NPN B C E
Q1 C B E QN_STD
.model QN_STD NPN(IS=1e-14 BF=200 VAF=100)
.ends BJT_NPN`,

  // PNP BJT â€” Ebers-Moll behavioural model (IS=1e-14, BF=150)
  BJT_PNP: `.subckt BJT_PNP B C E
Q1 C B E QP_STD
.model QP_STD PNP(IS=1e-14 BF=150 VAF=80)
.ends BJT_PNP`,

  // N-Channel Enhancement MOSFET (Vth=2V, Kp=0.5A/VÂ²)
  MOSFET_N: `.subckt MOSFET_N G D S
* Level-1 NMOS transistor (Vth = 2.0V, Kp = 0.5)
M1 D G S S NM_STD
Rgs G S 100Meg
.model NM_STD NMOS(LEVEL=1 VTO=2.0 KP=0.5 LAMBDA=0.02 RD=0.05 RS=0.05)
.ends MOSFET_N`,

  // P-Channel Enhancement MOSFET (Vth=-4V, Kp=0.5A/VÂ²)
  MOSFET_P: `.subckt MOSFET_P G D S
* Level-1 PMOS transistor (Vth = -4.0V, Kp = 0.5)
M1 D G S S PM_STD
Rgs G S 100Meg
.model PM_STD PMOS(LEVEL=1 VTO=-4.0 KP=0.5 LAMBDA=0.02 RD=0.05 RS=0.05)
.ends MOSFET_P`,

  // Schottky Diode â€” low Vf (IS=1e-8, N=1.05) approximating 1N5819
  SCHOTTKY: `.subckt SCHOTTKY A K
D1 A K DSCHOTTKY
.model DSCHOTTKY D(IS=11.5u RS=0.08 N=1.02 BV=40 IBV=1m CJO=110p VJ=0.45 M=0.40 EG=0.69)
.ends SCHOTTKY`,

  // â”€â”€ Additional Linear ICs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // LM741 single op-amp (reuses UA741_SUB core)
  LM741: `.subckt LM741 INP INM VCC VEE OUT
X1 INP INM VCC VEE OUT UA741_SUB
.ends LM741`,

  // LM324 Quad Op-Amp â€” exposed as dual (same behavioural core as LM358)
  LM324: `.subckt LM324 IN1P IN1M OUT1 IN2P IN2M OUT2 VCC GND
* LM324 Single-Supply Op-Amp GM-C macromodel (AOL=100k, GBW=1MHz, SR=0.4V/us, VEE+0.05..VCC-1.5V)
Rin1 IN1P IN1M 2Meg
B_ib1p IN1P GND I = (V(VCC,GND) > 1.5) ? 45n : 0
B_ib1m IN1M GND I = (V(VCC,GND) > 1.5) ? 45n : 0
B_mid1 vmid1 0 V = (max(V(GND), V(VCC)-1.5) + min(max(V(GND), V(VCC)-1.5), V(GND)+0.05)) / 2
B_gm1 0 vc1 I = (V(VCC,GND) > 1.5) ? (0.0020 * tanh((0.031416 * (V(IN1P) - V(IN1M))) / 0.0020)) : 0
R_p1 vc1 vmid1 3183098.9
C_c1 vc1 0 5n
B_cl1 vc1 0 I = 0.2 * (max(0, V(vc1) - max(V(GND), V(VCC) - 1.5)) - max(0, min(max(V(GND), V(VCC) - 1.5), V(GND) + 0.05) - V(vc1)))
B_o1 o1_i 0 V = V(vc1)
R_o1 o1_i OUT1 50
Rin2 IN2P IN2M 2Meg
B_ib2p IN2P GND I = (V(VCC,GND) > 1.5) ? 45n : 0
B_ib2m IN2M GND I = (V(VCC,GND) > 1.5) ? 45n : 0
B_mid2 vmid2 0 V = (max(V(GND), V(VCC)-1.5) + min(max(V(GND), V(VCC)-1.5), V(GND)+0.05)) / 2
B_gm2 0 vc2 I = (V(VCC,GND) > 1.5) ? (0.0020 * tanh((0.031416 * (V(IN2P) - V(IN2M))) / 0.0020)) : 0
R_p2 vc2 vmid2 3183098.9
C_c2 vc2 0 5n
B_cl2 vc2 0 I = 0.2 * (max(0, V(vc2) - max(V(GND), V(VCC) - 1.5)) - max(0, min(max(V(GND), V(VCC) - 1.5), V(GND) + 0.05) - V(vc2)))
B_o2 o2_i 0 V = V(vc2)
R_o2 o2_i OUT2 50
Rvcc VCC GND 100Meg
.ends LM324`,

  // NE5532 Dual Low-Noise Op-Amp (same topology as LM358, tighter noise model)
  NE5532: `.subckt NE5532 IN1P IN1M OUT1 IN2P IN2M OUT2 VCC GND
XOP1 IN1P IN1M VCC GND OUT1 UA741_SUB
XOP2 IN2P IN2M VCC GND OUT2 UA741_SUB
.ends NE5532`,

  // 7474 D Flip-Flop â€” behavioural latch with edge-detect
  DFF_7474: `.subckt DFF_7474 D CLK PRE CLR Q QB VCC GND
* Rising-edge Master-Slave CMOS transmission-gate D flip-flop (active-low async PRE/CLR)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_dn dn GND V = 0.5*(1 + tanh(12*(V(D,GND) - 0.5*V(vhi,GND))))
R_dn dn GND 1Meg
B_clk_m c_m GND V = 0.35*V(vhi,GND) - V(CLK,GND)
R_cm c_m GND 1Meg
S_m dn m_raw c_m GND SW_TG
C_m m_raw GND 20p
R_m0 m_raw GND 100k
B_mk m_k GND V = (V(CLR,GND) < 0.8) ? 0 : ((V(PRE,GND) < 0.8) ? 1 : 0.5*(1 + tanh(14*(V(m_raw,GND) - 0.5))))
R_mk m_k m_raw 2k
B_clk_s c_s GND V = V(CLK,GND) - 0.65*V(vhi,GND)
R_cs c_s GND 1Meg
S_s m_k s_raw c_s GND SW_TG
C_s s_raw GND 20p
R_s0 s_raw GND 100k
B_sk s_k GND V = (V(CLR,GND) < 0.8) ? 0 : ((V(PRE,GND) < 0.8) ? 1 : 0.5*(1 + tanh(14*(V(s_raw,GND) - 0.5))))
R_sk s_k s_raw 2k
B_Q Q GND V = V(s_k,GND) * V(vhi,GND)
B_QB QB GND V = (1 - V(s_k,GND)) * V(vhi,GND)
.model SW_TG SW(VT=0.0 VH=0.05 RON=10 ROFF=100Meg)
.ends DFF_7474`,

  // Shared falling-edge Master-Slave CMOS D flip-flop primitive (reused by 7490, 74HC73, 74HC76)
  DFF_NEG_INT: `.subckt DFF_NEG_INT D CLK PRE CLR Q QB VCC GND
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_dn dn GND V = 0.5*(1 + tanh(12*(V(D,GND) - 0.5*V(vhi,GND))))
R_dn dn GND 1Meg
B_clk_m c_m GND V = V(CLK,GND) - 0.65*V(vhi,GND)
R_cm c_m GND 1Meg
S_m dn m_raw c_m GND SW_TGN
C_m m_raw GND 20p
R_m0 m_raw GND 100k
B_mk m_k GND V = (V(CLR,GND) < 0.8) ? 0 : ((V(PRE,GND) < 0.8) ? 1 : 0.5*(1 + tanh(14*(V(m_raw,GND) - 0.5))))
R_mk m_k m_raw 2k
B_clk_s c_s GND V = 0.35*V(vhi,GND) - V(CLK,GND)
R_cs c_s GND 1Meg
S_s m_k s_raw c_s GND SW_TGN
C_s s_raw GND 20p
R_s0 s_raw GND 100k
B_sk s_k GND V = (V(CLR,GND) < 0.8) ? 0 : ((V(PRE,GND) < 0.8) ? 1 : 0.5*(1 + tanh(14*(V(s_raw,GND) - 0.5))))
R_sk s_k s_raw 2k
B_Q Q GND V = V(s_k,GND) * V(vhi,GND)
B_QB QB GND V = (1 - V(s_k,GND)) * V(vhi,GND)
.model SW_TGN SW(VT=0.0 VH=0.05 RON=10 ROFF=100Meg)
.ends DFF_NEG_INT`,

  // Shared transparent D-Latch primitive (reused by 74HC373, 74HC573)
  DLATCH_INT: `.subckt DLATCH_INT D LE Q QB VCC GND
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_dn dn GND V = 0.5*(1 + tanh(12*(V(D,GND) - 0.5*V(vhi,GND))))
R_dn dn GND 1Meg
B_le en_n GND V = V(LE,GND) - 0.5*V(vhi,GND)
R_le en_n GND 1Meg
S_lat dn q_raw en_n GND SW_LAT
C_lat q_raw GND 20p
R_q0 q_raw GND 100k
B_qk qk GND V = 0.5*(1 + tanh(14*(V(q_raw,GND) - 0.5)))
R_qk qk q_raw 2k
B_Q Q GND V = V(qk,GND) * V(vhi,GND)
B_QB QB GND V = (1 - V(qk,GND)) * V(vhi,GND)
.model SW_LAT SW(VT=0.0 VH=0.05 RON=10 ROFF=100Meg)
.ends DLATCH_INT`,

  // L293D Motor Driver â€” two H-bridge half-channels (EN1, IN1â†’OUT1, IN2â†’OUT2)
  L293D: `.subckt L293D EN1 IN1 OUT1 OUT2 IN2 VCC1 VCC2 GND
* Half-bridge: OUT = VCC2 when INx=1&&EN=1, GND when INx=0&&EN=1, Hi-Z (10G) otherwise
B_out1 OUT1 GND V = (V(EN1)>2.5) ? ((V(IN1)>2.5) ? V(VCC2) : 0) : 0
B_out2 OUT2 GND V = (V(EN1)>2.5) ? ((V(IN2)>2.5) ? V(VCC2) : 0) : 0
R_en1 EN1 GND 100k
R_vcc1 VCC1 GND 100k
R_vcc2 VCC2 GND 100k
.ends L293D`,

  // â”€â”€ Common Discrete Diodes & Passives â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // LED â€” standard forward-biased diode (Vf â‰ˆ 2V, IS=1e-30)
  LED_MODEL: `.subckt LED_MODEL A K
D1 A K DLED
.model DLED D(IS=1e-30 N=1.8 RS=5)
.ends LED_MODEL`,

  // Zener Diode â€” ideal zener using behavioural current source
  ZENER: `.subckt ZENER A K
* Forward: standard diode. Reverse: clamps at Vz=5.1V
D_fwd A K DFWD
B_rev K A I = max(0, (V(K,A)-5.1)*0.5)
.model DFWD D(IS=1e-14 N=1)
R_leak K A 100Meg
.ends ZENER`,

  // Quartz Crystal â€” Butterworth-Van Dyke model (Ls, Cs, Rs, Cp)
  CRYSTAL: `.subckt CRYSTAL P1 P2
* BVD model: motional arm Ls=10mH, Cs=1.6fF, Rs=10Î© in series; Cp=3pF parallel
Ls P1 n1 10m
Cs n1 n2 1.6f
Rs n2 P2 10
Cp P1 P2 3p
.ends CRYSTAL`,

  // Variable Capacitor â€” fixed capacitor (user edits defaultProps.capacitance)
  VAR_CAP: `.subckt VAR_CAP P1 P2
C1 P1 P2 30p
.ends VAR_CAP`,

  // SPDT Relay â€” coil energises at â‰¥3.5V, switches COM between NC and NO
  RELAY_SPDT: `.subckt RELAY_SPDT COIL_P COIL_N COM NO NC
* Coil: 70Î© resistance
R_coil COIL_P COIL_N 70
* Energise detect: latch voltage proportional to coil current
B_energised energised 0 V = (V(COIL_P,COIL_N)>3.5) ? 5 : 0
R_e energised 0 1Meg
* COM-NO contact: closed when energised
S_no COM NO energised 0 SW_NO
* COM-NC contact: closed when NOT energised (inverted control)
B_nc_ctrl nc_ctrl 0 V = (V(energised)>2.5) ? 0 : 5
R_nc nc_ctrl 0 1Meg
S_nc COM NC nc_ctrl 0 SW_NC
.model SW_NO SW(VT=2.5 VH=0.5 RON=0.1 ROFF=100Meg)
.model SW_NC SW(VT=2.5 VH=0.5 RON=0.1 ROFF=100Meg)
.ends RELAY_SPDT`,

  // â”€â”€ Additional ICs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // LM386 Audio Amplifier â€” behavioural voltage-mode amplifier (gain=20 default)
  LM386: `.subckt LM386 INP INM VS GND OUT GAIN
* Non-inverting audio amp: gain set by GAIN pin load (20 default, up to 200)
Rin INP INM 50k
B_amp OUT GND V = min(V(VS)-0.5, max(0.5, V(VS)/2 + 20*(V(INP)-V(INM))))
Rout OUT GND 8
.ends LM386`,

  // LM393 Dual Comparator â€” open-collector output (requires external pull-up)
  LM393: `.subckt LM393 IN1P IN1M OUT1 IN2P IN2M OUT2 VCC GND
* Open-collector comparator: sinks to GND (15 ohm) when INP < INM, Hi-Z when INP >= INM
B_out1 OUT1 GND I = (V(IN1P,GND) < V(IN1M,GND)) ? (V(OUT1,GND)/15) : (V(OUT1,GND)/1e8)
B_out2 OUT2 GND I = (V(IN2P,GND) < V(IN2M,GND)) ? (V(OUT2,GND)/15) : (V(OUT2,GND)/1e8)
Ri1 IN1P IN1M 1Meg
Ri2 IN2P IN2M 1Meg
R_oc1 OUT1 GND 100Meg
R_oc2 OUT2 GND 100Meg
Rvcc VCC GND 100Meg
.ends LM393`,

  // 7490 Decade Counter â€” behavioural BCD counter (clocked on CLKA negedge)
  CTR_7490: `.subckt CTR_7490 CLKA CLKB R01 R02 QA QB QC QD VCC GND
* Real negedge BCD decade counter: divide-by-2 (CLKA->QA) + divide-by-5 (CLKB->QB,QC,QD)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_clrb clrb GND V = (V(R01,GND) > 0.5*V(vhi,GND) && V(R02,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_clrb clrb GND 1Meg
X_A qab CLKA vhi clrb QA qab vhi GND DFF_NEG_INT
B_nb nb GND V = (V(QB,GND) < 0.5*V(vhi,GND) && V(QD,GND) < 0.5*V(vhi,GND)) ? V(vhi,GND) : 0
R_nb nb GND 1Meg
B_nc nc GND V = ((V(QB,GND) > 0.5*V(vhi,GND)) != (V(QC,GND) > 0.5*V(vhi,GND))) ? V(vhi,GND) : 0
R_nc nc GND 1Meg
B_nd nd GND V = (V(QB,GND) > 0.5*V(vhi,GND) && V(QC,GND) > 0.5*V(vhi,GND)) ? V(vhi,GND) : 0
R_nd nd GND 1Meg
X_B nb CLKB vhi clrb QB qbb vhi GND DFF_NEG_INT
X_C nc CLKB vhi clrb QC qcb vhi GND DFF_NEG_INT
X_D nd CLKB vhi clrb QD qdb vhi GND DFF_NEG_INT
.ends CTR_7490`,

  // ULN2003 â€” 4-channel Darlington sink driver (open-collector, 500mA/ch)
  ULN2003: `.subckt ULN2003 IN1 IN2 IN3 IN4 OUT1 OUT2 OUT3 OUT4 COM GND
* Each channel: saturates to GND when INx>1V, else open (1G)
B_o1 OUT1 GND V = (V(IN1)>1) ? 0 : V(COM)
B_o2 OUT2 GND V = (V(IN2)>1) ? 0 : V(COM)
B_o3 OUT3 GND V = (V(IN3)>1) ? 0 : V(COM)
B_o4 OUT4 GND V = (V(IN4)>1) ? 0 : V(COM)
Rcom COM GND 1Meg
.ends ULN2003`,

  // 74HC595 Shift Register â€” behavioural 8-bit SIPO with latch
  SR_74HC595: `.subckt SR_74HC595 SER SRCLK RCLK SRCLR OE Q7S VCC GND
* 8-stage rising-edge serial-in shift register (Q7S shifts SER by 8 SRCLK edges; SRCLR active-low)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
R_rclk RCLK GND 10Meg
R_oe OE GND 10Meg
X_0 SER SRCLK vhi SRCLR s0 s0b vhi GND DFF_7474
X_1 s0 SRCLK vhi SRCLR s1 s1b vhi GND DFF_7474
X_2 s1 SRCLK vhi SRCLR s2 s2b vhi GND DFF_7474
X_3 s2 SRCLK vhi SRCLR s3 s3b vhi GND DFF_7474
X_4 s3 SRCLK vhi SRCLR s4 s4b vhi GND DFF_7474
X_5 s4 SRCLK vhi SRCLR s5 s5b vhi GND DFF_7474
X_6 s5 SRCLK vhi SRCLR s6 s6b vhi GND DFF_7474
X_7 s6 SRCLK vhi SRCLR Q7S s7b vhi GND DFF_7474
.ends SR_74HC595`,

  // â”€â”€ Fixed Voltage Regulators (78xx) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // 7805 â€” behavioural fixed +5V regulator
  REG_7805: `.subckt REG_7805 IN GND OUT
B_reg OUT GND V = (V(IN,GND) >= 7.0) ? 5.0 : max(0, V(IN,GND) - 2.0)
R_load OUT GND 10Meg
.ends REG_7805`,

  // 7812 â€” behavioural fixed +12V regulator
  REG_7812: `.subckt REG_7812 IN GND OUT
B_reg OUT GND V = (V(IN,GND) >= 14.0) ? 12.0 : max(0, V(IN,GND) - 2.0)
R_load OUT GND 10Meg
.ends REG_7812`,

  // â”€â”€ Sensors â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // NTC Thermistor â€” Steinhart-Hart B-constant model at user temperature
  THERMISTOR: `.subckt THERMISTOR P1 P2
* R = R25 * exp(B*(1/T - 1/T25)), default R25=10k, B=3950, T=298.15K
B_ntc P1 P2 I = V(P1,P2) / (10k * exp(3950 * (1 / max(150, temper + 273.15) - 1 / 298.15)))
.ends THERMISTOR`,

  // â”€â”€ Additional ICs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // 7447 BCD-to-7-Segment Decoder â€” behavioural active-low outputs
  DEC_7447: `.subckt DEC_7447 A B C D oa ob oc od oe of og VCC GND
* BCD input -> segment outputs (active LOW, common-anode display)
B_n n GND V = (V(D)>2.5)*8 + (V(C)>2.5)*4 + (V(B)>2.5)*2 + (V(A)>2.5)
B_a oa GND V = (floor(V(n)+0.5)==1||floor(V(n)+0.5)==4) ? 5 : 0
B_b ob GND V = (floor(V(n)+0.5)==5||floor(V(n)+0.5)==6) ? 5 : 0
B_c oc GND V = (floor(V(n)+0.5)==2) ? 5 : 0
B_d od GND V = (floor(V(n)+0.5)==1||floor(V(n)+0.5)==4||floor(V(n)+0.5)==7) ? 5 : 0
B_e oe GND V = (floor(V(n)+0.5)==1||floor(V(n)+0.5)==3||floor(V(n)+0.5)==4||floor(V(n)+0.5)==5||floor(V(n)+0.5)==7||floor(V(n)+0.5)==9) ? 5 : 0
B_f of GND V = (floor(V(n)+0.5)==1||floor(V(n)+0.5)==2||floor(V(n)+0.5)==3||floor(V(n)+0.5)==7) ? 5 : 0
B_g og GND V = (floor(V(n)+0.5)==0||floor(V(n)+0.5)==1||floor(V(n)+0.5)==7) ? 5 : 0
R_vcc VCC GND 100Meg
.ends DEC_7447`,

  // 74HC245 Octal Bus Transceiver â€” DIR-controlled bidirectional buffer
  BUF_74HC245: `.subckt BUF_74HC245 DIR OE A1 A2 B1 B2 VCC GND
* A->B when DIR=1, B->A when DIR=0; Hi-Z when inactive or /OE=1
R_PWR VCC GND 100k
B_b1 B1 GND I = (V(OE,GND)<0.8 && V(DIR,GND)>2.0) ? V(B1,A1)/10 : V(B1,GND)/1e8
B_b2 B2 GND I = (V(OE,GND)<0.8 && V(DIR,GND)>2.0) ? V(B2,A2)/10 : V(B2,GND)/1e8
B_a1 A1 GND I = (V(OE,GND)<0.8 && V(DIR,GND)<=2.0) ? V(A1,B1)/10 : V(A1,GND)/1e8
B_a2 A2 GND I = (V(OE,GND)<0.8 && V(DIR,GND)<=2.0) ? V(A2,B2)/10 : V(A2,GND)/1e8
R_dir_p DIR GND 100Meg
R_oe_p OE GND 100Meg
.ends BUF_74HC245`,

  // MAX232 â€” behavioural RS-232 level shifter (TTLâ†’Â±12V and Â±12Vâ†’TTL)
  MAX232: `.subckt MAX232 T1IN T2IN R1OUT R2OUT T1OUT T2OUT R1IN R2IN VCC GND
* T-side: TTL 0/5V â†’ RS-232 -10V/+10V (inverted)
B_t1 T1OUT GND V = (V(T1IN)>2.5) ? -10 : 10
B_t2 T2OUT GND V = (V(T2IN)>2.5) ? -10 : 10
* R-side: RS-232 Â±10V â†’ TTL 0/5V (inverted)
B_r1 R1OUT GND V = (V(R1IN)>0.5) ? 0 : 5
B_r2 R2OUT GND V = (V(R2IN)>0.5) ? 0 : 5
.ends MAX232`,

  // TL074 Quad JFET Op-Amp â€” dual channel (same core as LM358)
  TL074: `.subckt TL074 IN1P IN1M OUT1 IN2P IN2M OUT2 VCC VEE
* JFET input: higher Rin, same behavioural gain core
XOP1 IN1P IN1M VCC VEE OUT1 UA741_SUB
XOP2 IN2P IN2M VCC VEE OUT2 UA741_SUB
.ends TL074`,

  // AD620 Instrumentation Amplifier â€” single Rg sets gain: G = 1 + 49.4k/Rg
  AD620: buildInstAmpSubckt({
    name: 'AD620',
    comment: 'Gain determined by Rg between RG1-RG2 (default G=10 at Rg=4940)',
    ports: 'INP INM RG1 RG2 REF OUT VCC VEE',
    inp: 'INP', inm: 'INM', rg1: 'RG1', rg2: 'RG2', refPin: 'REF', out: 'OUT', vcc: 'VCC', vee: 'VEE',
    dropHi: 1.2, defaultRg: 4940,
  }),

  // NE566 VCO â€” square + triangle outputs, freq proportional to control voltage
  NE566: `.subckt NE566 GND MODV SQOUT TRIOUT RTIM CTIM VCC
* NE566/LM566 Function Generator / VCO (f ≈ 2*(VCC-MODV)/(R*C*VCC))
R_mod MODV GND 10Meg
R_vcc_in VCC GND 100k
B_vcc vcc_i GND V = max(V(VCC,GND), 4.5)
R_vcc vcc_i GND 1Meg
B_rbias rbias GND V = min(max(V(MODV,GND), 0.5), V(vcc_i,GND)-0.5)
R_rbias RTIM rbias 50
B_irext irext GND V = max((V(RTIM,GND) - V(rbias,GND))/50, max(V(vcc_i,GND) - V(MODV,GND), 0.2)/10k)
R_irext irext GND 1Meg
C_ctim_fb CTIM GND 1n
R_ctim_lk CTIM GND 100Meg
B_kick kick GND V = exp(-time/2u)
R_kick kick GND 1Meg
B_lat lat_drv GND V = (V(kick,GND) > 0.5) ? 1 : ((V(CTIM,GND) >= 0.5*V(vcc_i,GND)) ? 0 : ((V(CTIM,GND) <= 0.25*V(vcc_i,GND)) ? 1 : ((V(lat,GND) > 0.5) ? 1 : 0)))
R_lat lat_drv lat 200
C_lat lat GND 250p
B_ichg GND CTIM I = (V(kick,GND) > 0.5) ? (0.25*V(vcc_i,GND) - V(CTIM,GND))*5m : ((V(lat,GND) > 0.5) ? V(irext,GND) : -V(irext,GND))
B_tri TRIOUT GND V = V(CTIM,GND)
B_sq SQOUT GND V = (V(lat,GND) > 0.5) ? max(V(vcc_i,GND)-0.8, 0.2) : 0.2
.ends NE566`,

  // CD4017 Johnson Decade Counter â€” 10 decoded outputs Q0â€“Q4 + carry-out
  CD4017: `.subckt CD4017 CLK CLKINH RST Q0 Q1 Q2 Q3 Q4 CO VDD VSS
* 5-stage CMOS Johnson decade counter with one-hot decoded Q0-Q4 and carry-out CO
B_vhi vhi VSS V = max(V(VDD,VSS), 3.0)
R_vhi vhi VSS 1Meg
B_clrb clrb VSS V = (V(RST,VSS) > 0.5*V(vhi,VSS)) ? 0 : V(vhi,VSS)
R_clrb clrb VSS 1Meg
B_clk clk_eff VSS V = (V(CLKINH,VSS) > 0.5*V(vhi,VSS)) ? 0 : V(CLK,VSS)
R_clk clk_eff VSS 1Meg
B_d0 d0 VSS V = (V(r4,VSS) > 0.5*V(vhi,VSS)) ? 0 : V(vhi,VSS)
R_d0 d0 VSS 1Meg
X_0 d0 clk_eff vhi clrb r0 r0b vhi VSS DFF_7474
X_1 r0 clk_eff vhi clrb r1 r1b vhi VSS DFF_7474
X_2 r1 clk_eff vhi clrb r2 r2b vhi VSS DFF_7474
X_3 r2 clk_eff vhi clrb r3 r3b vhi VSS DFF_7474
X_4 r3 clk_eff vhi clrb r4 r4b vhi VSS DFF_7474
B_q0 Q0 VSS V = (V(r0,VSS) < 0.5*V(vhi,VSS) && V(r4,VSS) < 0.5*V(vhi,VSS)) ? V(vhi,VSS) : 0
B_q1 Q1 VSS V = (V(r0,VSS) > 0.5*V(vhi,VSS) && V(r1,VSS) < 0.5*V(vhi,VSS)) ? V(vhi,VSS) : 0
B_q2 Q2 VSS V = (V(r1,VSS) > 0.5*V(vhi,VSS) && V(r2,VSS) < 0.5*V(vhi,VSS)) ? V(vhi,VSS) : 0
B_q3 Q3 VSS V = (V(r2,VSS) > 0.5*V(vhi,VSS) && V(r3,VSS) < 0.5*V(vhi,VSS)) ? V(vhi,VSS) : 0
B_q4 Q4 VSS V = (V(r3,VSS) > 0.5*V(vhi,VSS) && V(r4,VSS) < 0.5*V(vhi,VSS)) ? V(vhi,VSS) : 0
B_co CO VSS V = (V(r4,VSS) < 0.5*V(vhi,VSS)) ? V(vhi,VSS) : 0
.ends CD4017`,

  // â”€â”€ Isolation, Protection & Power â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // 4N35 Optocoupler â€” LED + phototransistor behavioural
  OC_4N35: `.subckt OC_4N35 A K C E
* LED input: diode forward-biased above 1.2V
V_sense A a_i 0
D_led a_i K DLED4N35
.model DLED4N35 D(IS=1e-15 N=1.8 RS=2)
F_phot E base V_sense 0.01
R_be base E 100k
Q_out C base E QOPTO
.model QOPTO NPN(IS=1e-14 BF=100 VAF=80)
R_ce C E 100Meg
.ends OC_4N35`,

  // MOV Varistor â€” clamps above threshold (behavioural)
  VARISTOR: `.subckt VARISTOR P1 P2
* Conducts symmetrically above V_clamp ~= 390V; essentially open below
B_clamp P1 P2 I = (max(0, V(P1,P2) - 390) - max(0, -V(P1,P2) - 390)) * 0.1
R_bleed P1 P2 10Meg
.ends VARISTOR`,

  // LM2596 Buck Converter â€” behavioural step-down
  LM2596: `.subckt LM2596 VIN VOUT FB ON_OFF GND
* LM2596 buck converter: active when ON_OFF < 1.3V and VIN >= 4.5V (default 5V regulated output)
B_out VOUT GND V = (V(ON_OFF,GND) > 1.3 || V(VIN,GND) < 4.5) ? 0 : min(max(0, V(VIN,GND)*0.85), 5.0)
R_fb FB GND 1Meg
R_on ON_OFF GND 100k
R_load VOUT GND 10Meg
.ends LM2596`,

  // IR2110 Gate Driver â€” behavioural high/low side driver
  IR2110: `.subckt IR2110 HIN LIN SD VDD HO VS VB LO VCC COM
* High-side output HO = VB when HIN=1, SD=0; else off
B_ho HO VS V = (V(SD)<1 && V(HIN)>2.5) ? (V(VB)-V(VS)) : 0
* Low-side output LO = VCC when LIN=1, SD=0; else off
B_lo LO COM V = (V(SD)<1 && V(LIN)>2.5) ? V(VCC) : 0
R_vdd VDD COM 100k
.ends IR2110`,

  // ACS712 Current Sensor â€” Hall effect, Vout = 2.5 + 0.185*I
  ACS712: `.subckt ACS712 IP1 IP2 VOUT VCC GND
* Current path: sense resistor, output proportional to current
R_path IP1 IP2 0.005
B_out VOUT GND V = V(VCC)/2 + 0.185*(V(IP1)-V(IP2))/0.005
R_out VOUT GND 10Meg
.ends ACS712`,

  // LM567 Tone Decoder â€” output LOW when input freq â‰ˆ centre freq (simplified)
  LM567: `.subckt LM567 OUT VCC INP GND TC1 TC2 TIMR
* LM567 PLL Tone Decoder (locks near VCO center freq ~2kHz; open-collector OUT LOW when locked)
R_vcc_in VCC GND 100k
R_tc1 TC1 GND 1Meg
R_tc2 TC2 GND 1Meg
B_vcc vcc_i GND V = max(V(VCC,GND), 4.5)
R_vcc vcc_i GND 1Meg
C_in_dc INP inp_ac 1u
R_in_g inp_ac GND 20k
B_tbias tbias GND V = 2.5
R_ts TIMR tbias 50
B_f0 f0 GND V = max(400, 2000 * max((V(tbias,GND)-V(TIMR,GND))/(50*250u), 1.0))
R_f0 f0 GND 1Meg
C_ph ph GND 1n
R_ph ph GND 100Meg
B_kick kick GND V = exp(-time/2u)
R_kick kick GND 1Meg
B_lat lat_drv GND V = (V(kick,GND) > 0.5) ? 1 : ((V(ph,GND) >= 1.0) ? 0 : ((V(ph,GND) <= 0.0) ? 1 : ((V(lat,GND) > 0.5) ? 1 : 0)))
R_lat lat_drv lat 200
C_lat lat GND 250p
B_fv fv GND V = max(200, V(f0,GND)*(1 + 0.15*tanh(V(lp_ph,GND)*4)))
R_fv fv GND 1Meg
B_iph GND ph I = (V(kick,GND) > 0.5) ? (-V(ph,GND)*5m) : (2*1n*V(fv,GND) * ((V(lat,GND) > 0.5) ? 1 : -1))
B_ref_s ref_s GND V = cos(3.14159265*(V(ph,GND) - 0.5)) * ((V(lat,GND) > 0.5) ? 1 : -1)
B_ref_c ref_c GND V = sin(3.14159265*(V(ph,GND) - 0.5))
R_rs ref_s GND 1Meg
R_rc ref_c GND 1Meg
B_mix_ph mix_ph GND V = -min(max(V(inp_ac,GND)*5, -1), 1) * V(ref_c,GND)
B_mix_lk mix_lk GND V = min(max(V(inp_ac,GND)*5, -1), 1) * V(ref_s,GND)
R_lph mix_ph lp_ph 2k
C_lph lp_ph GND 200n
R_llk mix_lk lp_lk 5k
C_llk lp_lk GND 500n
B_out OUT GND I = (V(lp_lk,GND) > 0.22) ? V(OUT,GND)/20 : V(OUT,vcc_i)/100k
R_out_pd OUT GND 10Meg
.ends LM567`,

  // CD4051 8-Ch Mux â€” channel selected by 3-bit ABC address
  CD4051: `.subckt CD4051 A B C INH Z Y0 Y1 Y2 Y3 VDD VSS
* 4-of-8 analog mux: bilateral 120 ohm transmission switches from Z to Y0..Y3
B_n ch_n VSS V = (V(C,VSS)>2.5)*4 + (V(B,VSS)>2.5)*2 + (V(A,VSS)>2.5)
B_y0 Z Y0 I = V(Z,Y0) / ((V(INH,VSS)<1.5 && floor(V(ch_n,VSS)+0.5)==0) ? 120 : 1e8)
B_y1 Z Y1 I = V(Z,Y1) / ((V(INH,VSS)<1.5 && floor(V(ch_n,VSS)+0.5)==1) ? 120 : 1e8)
B_y2 Z Y2 I = V(Z,Y2) / ((V(INH,VSS)<1.5 && floor(V(ch_n,VSS)+0.5)==2) ? 120 : 1e8)
B_y3 Z Y3 I = V(Z,Y3) / ((V(INH,VSS)<1.5 && floor(V(ch_n,VSS)+0.5)==3) ? 120 : 1e8)
R_z Z VSS 100Meg
R_y0 Y0 VSS 100Meg
R_y1 Y1 VSS 100Meg
R_y2 Y2 VSS 100Meg
R_y3 Y3 VSS 100Meg
R_inh INH VSS 100Meg
R_pwr VDD VSS 100k
.ends CD4051`,

  // 74HC32 Quad OR Gate â€” same topology as OR2 but packaged as IC
  HC32: `.subckt HC32 A B Y GND
B_E1 Y GND V = (V(A) > 1.5 || V(B) > 1.5) ? 5 : 0
Rout Y GND 10Meg
.ends HC32`,

  // TCA9548A I2C Mux â€” pass-through switch (simplified behavioural)
  TCA9548: `.subckt TCA9548 SDA SCL RST SD0 SC0 SD1 SC1 VCC GND
* I2C bus switch: SD0/SC0 channel 0, SD1/SC1 channel 1 (simplified 2-ch)
R_sda SDA GND 4.7k
R_scl SCL GND 4.7k
B_sd0 SD0 GND V = V(SDA)
B_sc0 SC0 GND V = V(SCL)
B_sd1 SD1 GND V = V(SDA)
B_sc1 SC1 GND V = V(SCL)
.ends TCA9548`,

  // ATmega328P â€” simplified behavioural passthrough (power + UART only)
  ATMEGA328: `.subckt ATMEGA328 VCC GND RESET RXD TXD MOSI MISO SCK SDA SCL
* Minimal model: power rails only; UART/SPI/I2C pins are high-impedance stubs
R_vcc VCC GND 10k
R_rx RXD GND 100Meg
R_tx TXD GND 100Meg
R_sda SDA GND 100Meg
R_scl SCL GND 100Meg
.ends ATMEGA328`,

  TRIAC: `.subckt TRIAC MT1 MT2 G
* Bidirectional latching TRIAC: triggers on + or - gate pulse and holds until zero-crossing
R_sense MT2 mt2_s 0.05
B_lat lat_drv MT1 V = ((abs(V(G,MT1)) > 0.7 && abs(V(MT2,MT1)) > 0.8) || (V(latch,MT1) > 0.5 && abs(V(MT2,mt2_s)) > 0.0005)) ? 1 : 0
R_lat lat_drv latch 50
C_lat latch MT1 20p
B_cond cond MT1 V = 0.5*(1 + tanh(12*(V(latch,MT1) - 0.5)))
R_cond cond MT1 1Meg
B_main mt2_s MT1 I = V(mt2_s,MT1) * (V(cond,MT1)/0.05 + 1e-8)
R_gate G MT1 10k
.ends TRIAC`,

  DIAC: `.subckt DIAC A1 A2
* DIAC: two anti-series zener diodes back-to-back (breakover ~32.7V each direction)
D_fwd A1 mid DIAC_Z
D_rev A2 mid DIAC_Z
R_mid A1 A2 10Meg
.model DIAC_Z D(Is=1e-14 BV=32 IBV=10m Rs=10)
.ends DIAC`,

  IGBT_N: `.subckt IGBT_N G C E
* N-Channel IGBT: N-channel MOSFET driving PNP output stage + anti-parallel body diode
R_g G G_int 10
R_gs G_int E 1Meg
C_ge G_int E 1n
M_ch b_int G_int E E IGBT_MOS L=2u W=10m
Q_pnp E b_int C IGBT_PNP
R_be C b_int 100k
D_body E C IGBT_BODY
.model IGBT_MOS NMOS (Level=1 Vto=3.5 Kp=10 Lambda=0.01)
.model IGBT_PNP PNP (Is=1e-14 Bf=100 Cje=1n Cjc=0.5n)
.model IGBT_BODY D (Is=1e-14 BV=600 Rs=0.01)
.ends IGBT_N`,

  PHOTO_RESISTOR: `.subckt PHOTO_RESISTOR P1 P2
* LDR: fixed 10k representative mid-light resistance
* In real SPICE, lux-dependent resistance requires external parameter
R_ldr P1 P2 10k
.ends PHOTO_RESISTOR`,

  LM311: `.subckt LM311 INP INN OUT VCC VEE GND
* LM311 Voltage Comparator — open-collector output (sinks low when INP < INN)
Bcomp comp_int GND V = (V(INP) < V(INN)) ? 1 : 0
Rcomp comp_int GND 10Meg
Q_oc OUT col_b GND NPN311
R_coll comp_int col_b 1k
.model NPN311 NPN (Is=1e-14 Bf=200 Vaf=100)
Rin_p INP GND 1Meg
Rin_n INN GND 1Meg
R_out OUT GND 100Meg
Rvcc VCC GND 100Meg
Rvee VEE GND 100Meg
.ends LM311`,

  L298N: `.subckt L298N IN1 IN2 ENA IN3 IN4 ENB OUT1 OUT2 OUT3 OUT4 VCC VSS GND
* L298N Dual H-Bridge — behavioural model
* DC return resistors ensure unused/floating bridge inputs never produce singular matrices
Rin1 IN1 GND 100Meg
Rin2 IN2 GND 100Meg
Rena ENA GND 100Meg
Rin3 IN3 GND 100Meg
Rin4 IN4 GND 100Meg
Renb ENB GND 100Meg
* Bridge A: controlled by IN1, IN2 when ENA high
Bout1 OUT1 GND V = (V(ENA) > 2.5 && V(IN1) > 2.5) ? V(VCC,GND)*0.95 : (V(ENA) > 2.5 && V(IN2) > 2.5) ? 0 : 0
Bout2 OUT2 GND V = (V(ENA) > 2.5 && V(IN2) > 2.5) ? V(VCC,GND)*0.95 : (V(ENA) > 2.5 && V(IN1) > 2.5) ? 0 : 0
* Bridge B: controlled by IN3, IN4 when ENB high
Bout3 OUT3 GND V = (V(ENB) > 2.5 && V(IN3) > 2.5) ? V(VSS,GND)*0.95 : (V(ENB) > 2.5 && V(IN4) > 2.5) ? 0 : 0
Bout4 OUT4 GND V = (V(ENB) > 2.5 && V(IN4) > 2.5) ? V(VSS,GND)*0.95 : (V(ENB) > 2.5 && V(IN3) > 2.5) ? 0 : 0
Rvcc VCC GND 100Meg
Rvss VSS GND 100Meg
.ends L298N`,

  HC08: `.subckt HC08 A B Y GND
B_E1 Y GND V = (V(A) > 1.5 && V(B) > 1.5) ? 5 : 0
Rout Y GND 10Meg
.ends HC08`,

  HC00: `.subckt HC00 A B Y GND
B_E1 Y GND V = (V(A) > 1.5 && V(B) > 1.5) ? 0 : 5
Rout Y GND 10Meg
.ends HC00`,

  DS18B20: `.subckt DS18B20 GND DQ VDD
* DS18B20 1-Wire Temp Sensor â€” outputs ~0.5V per Â°C on DQ (25Â°C default â†’ 12.5V clip)
* Representative: 10mV/Â°C at 25Â°C baseline, pulled to ~250mV
Btemp DQ GND V = 0.25
Rpull VDD DQ 4.7k
Rvdd VDD GND 100Meg
.ends DS18B20`,

  SG3525: `.subckt SG3525 INV NINV SYNC OSC SD SS OUTA OUTB VCC GND VREF
* SG3525 Push-Pull PWM Controller: UVLO + 5.1V VREF + proportional sawtooth PWM + SYNC/SD/SS
B_Eref VREF GND V = (V(VCC,GND) > 7.5) ? 5.1 : max(0, V(VCC,GND)*0.6)
Rref VREF GND 100
Berr err_n GND V = min(max((2.0 + 3.0*(V(NINV,GND) - V(INV,GND))), (0.5)), (4.5))
Rerr err_n GND 10k
B_ramp OSC GND V = (V(SYNC,GND) > 1.5) ? 0.8 : (1.0 + 2.5 * acos(cos(2*3.14159265*50000*time)) / 3.14159265)
B_phase ph_n GND V = (sin(2*3.14159265*25000*time) >= 0) ? 1 : 0
B_pwm pwm_n GND V = (V(err_n,GND) > V(OSC,GND)) ? 1 : 0
Bouta OUTA GND V = (V(VCC,GND) < 7.5 || V(SD,GND) > 1.2 || V(SS,GND) < 0.5) ? 0 : ((V(ph_n,GND) > 0.5 && V(pwm_n,GND) > 0.5) ? V(VCC,GND)*0.9 : 0)
Boutb OUTB GND V = (V(VCC,GND) < 7.5 || V(SD,GND) > 1.2 || V(SS,GND) < 0.5) ? 0 : ((V(ph_n,GND) <= 0.5 && V(pwm_n,GND) > 0.5) ? V(VCC,GND)*0.9 : 0)
Rvcc VCC GND 100Meg
.ends SG3525`,

  TUNNEL_DIODE: `.subckt TUNNEL_DIODE A K
* Tunnel diode: smooth Esaki NDR curve (peak ~1mA at 0.1V, valley ~0.2mA around 0.4V)
B_td A K I = 0.001*(V(A,K)/0.1)*exp(1 - min(max(V(A,K)/0.1, -5), 20)) + 1e-11*(exp(min(max(V(A,K), -5), 0.9)/0.03) - 1) + V(A,K)/10000
R_leak A K 10Meg
.ends TUNNEL_DIODE`,

  HC04: `.subckt HC04 A Y GND
B_E1 Y GND V = (V(A) > 1.5) ? 0 : 5
Rout Y GND 10Meg
.ends HC04`,

  HC138: `.subckt HC138 A B C G1 G2A G2B Y0 Y1 Y2 Y3 Y4 Y5 Y6 Y7 VCC GND
* 3-to-8 decoder: active-low outputs, enabled when G1=1, G2A=0, G2B=0
* sel = binary value of C,B,A (0-7)
B_E_en en_n GND V = (V(G1)>1.5 && V(G2A)<1.5 && V(G2B)<1.5) ? 1 : 0
B0 Y0 GND V = (V(en_n)>0.5 && V(C)<1.5 && V(B)<1.5 && V(A)<1.5) ? 0 : 5
B1 Y1 GND V = (V(en_n)>0.5 && V(C)<1.5 && V(B)<1.5 && V(A)>1.5) ? 0 : 5
B2 Y2 GND V = (V(en_n)>0.5 && V(C)<1.5 && V(B)>1.5 && V(A)<1.5) ? 0 : 5
B3 Y3 GND V = (V(en_n)>0.5 && V(C)<1.5 && V(B)>1.5 && V(A)>1.5) ? 0 : 5
B4 Y4 GND V = (V(en_n)>0.5 && V(C)>1.5 && V(B)<1.5 && V(A)<1.5) ? 0 : 5
B5 Y5 GND V = (V(en_n)>0.5 && V(C)>1.5 && V(B)<1.5 && V(A)>1.5) ? 0 : 5
B6 Y6 GND V = (V(en_n)>0.5 && V(C)>1.5 && V(B)>1.5 && V(A)<1.5) ? 0 : 5
B7 Y7 GND V = (V(en_n)>0.5 && V(C)>1.5 && V(B)>1.5 && V(A)>1.5) ? 0 : 5
Rvcc VCC GND 100Meg
.ends HC138`,

  HC148: `.subckt HC148 I0 I1 I2 I3 I4 I5 I6 I7 EI A0 A1 A2 GS EO VCC GND
* 8-to-3 priority encoder (active-low I/O)
* Highest priority = I7 (if active-low and EI active-low)
B_E_en en_n GND V = (V(EI)<1.5) ? 1 : 0
Ba0 A0 GND V = (V(en_n)<0.5) ? 5 : (V(I7)<1.5||V(I5)<1.5||V(I3)<1.5||V(I1)<1.5) ? 0 : 5
Ba1 A1 GND V = (V(en_n)<0.5) ? 5 : (V(I7)<1.5||V(I6)<1.5||V(I3)<1.5||V(I2)<1.5) ? 0 : 5
Ba2 A2 GND V = (V(en_n)<0.5) ? 5 : (V(I7)<1.5||V(I6)<1.5||V(I5)<1.5||V(I4)<1.5) ? 0 : 5
Bgs GS GND V = (V(en_n)<0.5) ? 5 : (V(I0)<1.5||V(I1)<1.5||V(I2)<1.5||V(I3)<1.5||V(I4)<1.5||V(I5)<1.5||V(I6)<1.5||V(I7)<1.5) ? 0 : 5
Beo EO GND V = (V(en_n)<0.5 || V(I0)<1.5||V(I1)<1.5||V(I2)<1.5||V(I3)<1.5||V(I4)<1.5||V(I5)<1.5||V(I6)<1.5||V(I7)<1.5) ? 5 : 0
Rvcc VCC GND 100Meg
.ends HC148`,

  NE5534: `.subckt NE5534 INP INN OUTP VCC VEE COMP
* NE5534 low-noise op-amp -- flat model
B_Ediff diff_n 0 V = V(INP) - V(INN)
B_Egain OUTP 0 V = min(max((100000*V(diff_n)), (V(VEE)+0.015)), (V(VCC)-0.015))
Rin INP INN 1Meg
Rvcc VCC 0 100Meg
Rvee VEE 0 100Meg
Rcomp COMP OUTP 10k
.ends NE5534`,

  LM337: `.subckt LM337 IN OUT ADJ
* LM337 adjustable negative regulator: Vout = -1.25 * (1 + R2/R1) - I_adj*R2
R_in IN 0 100Meg
B_reg out_i 0 V = max(min(0, V(IN) + 1.5), min(0, V(ADJ) - 1.25))
R_ser out_i OUT 0.05
I_adj ADJ IN 50u
R_out OUT 0 10Meg
.ends LM337`,

  MAX7219: `.subckt MAX7219 DIN CLK CS DOUT VCC GND
* MAX7219 SPI LED driver â€” pass-through model
* DOUT mirrors DIN after one SPI cycle (simplified)
Bdout DOUT GND V = V(DIN)
Rvcc VCC GND 100Meg
Rcs CS GND 10Meg
.ends MAX7219`,

  CD4060: `.subckt CD4060 OSC1 OSC2 RST Q4 Q5 Q6 Q7 Q8 Q9 Q10 Q14 VDD VSS
* CD4060 14-stage ripple counter + oscillator inverter (Q4=/16 .. Q14=/16384, active-high async RST)
B_vhi vhi VSS V = max(V(VDD,VSS), 3.0)
R_vhi vhi VSS 1Meg
B_osc2 OSC2 VSS V = (V(RST,VSS) > 0.5*V(vhi,VSS)) ? 0 : V(vhi,VSS)*(0.5 + 0.5*tanh(20*(0.5*V(vhi,VSS) - V(OSC1,VSS))))
R_osc1 OSC1 VSS 100Meg
B_clrb clrb VSS V = (V(RST,VSS) > 0.5*V(vhi,VSS)) ? 0 : V(vhi,VSS)
R_clrb clrb VSS 1Meg
${[
  ['q1', 'OSC1'], ['q2', 'q1'], ['q3', 'q2'], ['Q4', 'q3'], ['Q5', 'Q4'],
  ['Q6', 'Q5'], ['Q7', 'Q6'], ['Q8', 'Q7'], ['Q9', 'Q8'], ['Q10', 'Q9'],
  ['q11', 'Q10'], ['q12', 'q11'], ['q13', 'q12'], ['Q14', 'q13'],
].map(([q, clk], idx) => `X_${idx + 1} qb${idx + 1} ${clk} vhi clrb ${q} qb${idx + 1} vhi VSS DFF_NEG_INT`).join('\n')}
.ends CD4060`,

  MCP3208: `.subckt MCP3208 CH0 CH1 CH2 CH3 CH4 CH5 CH6 CH7 CS DIN DOUT CLK VREF VDD AGND DGND
* MCP3208 SPI ADC â€” simplified: DOUT mirrors selected channel voltage as digital-ish
* Real SPI encoding requires firmware; model returns analog proportional value
Bdout DOUT DGND V = V(CS,DGND)>1.5 ? 0 : V(CH0,AGND)/V(VREF,AGND)*3.3
Rvdd VDD AGND 100Meg
Rcs  CS  DGND 10Meg
.ends MCP3208`,
  NPN_DARL: `.subckt NPN_DARL B C E
* NPN Darlington pair (TIP122) -- two BJTs in Darlington cascade, hFE>1000
Q1 C B1 E NPN_D
Q2 C B B1 NPN_D
R_be B E 10k
.model NPN_D NPN (Is=1e-14 Bf=100 Vaf=100 Cje=100p Cjc=20p)
.ends NPN_DARL`,

  PNP_DARL: `.subckt PNP_DARL B C E
* PNP Darlington pair (TIP127) -- complementary to TIP122
Q1 C B1 E PNP_D
Q2 C B B1 PNP_D
R_be B E 10k
.model PNP_D PNP (Is=1e-14 Bf=100 Vaf=100 Cje=100p Cjc=20p)
.ends PNP_DARL`,

  LM35: `.subckt LM35 VCC OUTP GND
* LM35: 10mV/degC, baseline 25degC -> 250mV output
Bout OUTP GND V = max(0, temper * 0.01)
Rvcc VCC GND 100Meg
.ends LM35`,

  HALL_A3144: `.subckt HALL_A3144 VCC GND OUTP
* A3144 Hall sensor: open-collector, active LOW when B-field present
* Default: output pulled high through external resistor (modelled here)
Rpull VCC OUTP 10k
Bout OUTP GND V = 0
Rvcc VCC GND 100Meg
.ends HALL_A3144`,

  HC573: `.subckt HC573 D0 D1 D2 D3 D4 D5 D6 D7 LE OE Q0 Q1 Q2 Q3 Q4 Q5 Q6 Q7 VCC GND
* 74HC573 Octal Transparent Latch (LE=1 tracks D, LE=0 latches; OE active-low 3-state)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
X_0 D0 LE q0i q0b vhi GND DLATCH_INT
X_1 D1 LE q1i q1b vhi GND DLATCH_INT
X_2 D2 LE q2i q2b vhi GND DLATCH_INT
X_3 D3 LE q3i q3b vhi GND DLATCH_INT
X_4 D4 LE q4i q4b vhi GND DLATCH_INT
X_5 D5 LE q5i q5b vhi GND DLATCH_INT
X_6 D6 LE q6i q6b vhi GND DLATCH_INT
X_7 D7 LE q7i q7b vhi GND DLATCH_INT
B_E0 Q0 GND I = (V(OE,GND)<1.5) ? V(Q0,q0i)/10 : V(Q0,GND)/1e8
B_E1 Q1 GND I = (V(OE,GND)<1.5) ? V(Q1,q1i)/10 : V(Q1,GND)/1e8
B_E2 Q2 GND I = (V(OE,GND)<1.5) ? V(Q2,q2i)/10 : V(Q2,GND)/1e8
B_E3 Q3 GND I = (V(OE,GND)<1.5) ? V(Q3,q3i)/10 : V(Q3,GND)/1e8
B_E4 Q4 GND I = (V(OE,GND)<1.5) ? V(Q4,q4i)/10 : V(Q4,GND)/1e8
B_E5 Q5 GND I = (V(OE,GND)<1.5) ? V(Q5,q5i)/10 : V(Q5,GND)/1e8
B_E6 Q6 GND I = (V(OE,GND)<1.5) ? V(Q6,q6i)/10 : V(Q6,GND)/1e8
B_E7 Q7 GND I = (V(OE,GND)<1.5) ? V(Q7,q7i)/10 : V(Q7,GND)/1e8
R_q0 Q0 GND 100Meg
R_q1 Q1 GND 100Meg
R_q2 Q2 GND 100Meg
R_q3 Q3 GND 100Meg
R_q4 Q4 GND 100Meg
R_q5 Q5 GND 100Meg
R_q6 Q6 GND 100Meg
R_q7 Q7 GND 100Meg
.ends HC573`,

  HC165: `.subckt HC165 PL CLK CE SER A B C D E F G H QH QHN VCC GND
* 74HC165 8-bit PISO shift register (active-low async parallel load PL, rising-edge shift when CE=0)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_clk clk_eff GND V = (V(PL,GND) > 0.5*V(vhi,GND) && V(CE,GND) < 0.5*V(vhi,GND)) ? V(CLK,GND) : 0
R_clk clk_eff GND 1Meg
B_p0 p_0 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(A,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_c0 c_0 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(A,GND) <= 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_p0 p_0 GND 1Meg
R_c0 c_0 GND 1Meg
X_0 SER clk_eff p_0 c_0 s0 qb_0 vhi GND DFF_7474
B_p1 p_1 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(B,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_c1 c_1 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(B,GND) <= 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_p1 p_1 GND 1Meg
R_c1 c_1 GND 1Meg
X_1 s0 clk_eff p_1 c_1 s1 qb_1 vhi GND DFF_7474
B_p2 p_2 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(C,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_c2 c_2 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(C,GND) <= 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_p2 p_2 GND 1Meg
R_c2 c_2 GND 1Meg
X_2 s1 clk_eff p_2 c_2 s2 qb_2 vhi GND DFF_7474
B_p3 p_3 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(D,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_c3 c_3 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(D,GND) <= 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_p3 p_3 GND 1Meg
R_c3 c_3 GND 1Meg
X_3 s2 clk_eff p_3 c_3 s3 qb_3 vhi GND DFF_7474
B_p4 p_4 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(E,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_c4 c_4 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(E,GND) <= 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_p4 p_4 GND 1Meg
R_c4 c_4 GND 1Meg
X_4 s3 clk_eff p_4 c_4 s4 qb_4 vhi GND DFF_7474
B_p5 p_5 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(F,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_c5 c_5 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(F,GND) <= 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_p5 p_5 GND 1Meg
R_c5 c_5 GND 1Meg
X_5 s4 clk_eff p_5 c_5 s5 qb_5 vhi GND DFF_7474
B_p6 p_6 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(G,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_c6 c_6 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(G,GND) <= 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_p6 p_6 GND 1Meg
R_c6 c_6 GND 1Meg
X_6 s5 clk_eff p_6 c_6 s6 qb_6 vhi GND DFF_7474
B_p7 p_7 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(H,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_c7 c_7 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(H,GND) <= 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_p7 p_7 GND 1Meg
R_c7 c_7 GND 1Meg
X_7 s6 clk_eff p_7 c_7 QH qb_7 vhi GND DFF_7474
B_qhn QHN GND V = max(0, V(vhi,GND) - V(QH,GND))
.ends HC165`,

  PCF8574: `.subckt PCF8574 SDA SCL A0 A1 A2 INT P0 P1 P2 P3 P4 P5 P6 P7 VCC GND
* PCF8574 I2C GPIO expander -- passthrough model (pins float high via weak pull-ups)
Rp0 P0 VCC 100k
Rp1 P1 VCC 100k
Rp2 P2 VCC 100k
Rp3 P3 VCC 100k
Rp4 P4 VCC 100k
Rp5 P5 VCC 100k
Rp6 P6 VCC 100k
Rp7 P7 VCC 100k
Rsda SDA GND 10Meg
Rscl SCL GND 10Meg
Rvcc VCC GND 100Meg
.ends PCF8574`,

  ESP8266: `.subckt ESP8266 TX RX RST EN GPIO0 GPIO2 ADC VCC GND
* ESP8266 WiFi SoC -- passthrough UART model
Btx TX GND V = 3.3
Rrx RX GND 10Meg
Rvcc VCC GND 100Meg
Radc ADC GND 10Meg
.ends ESP8266`,

  HC86: `.subckt HC86 A B Y GND
B_E1 Y GND V = ((V(A)>1.5) != (V(B)>1.5)) ? 5 : 0
Rout Y GND 10Meg
.ends HC86`,

  UC3842: `.subckt UC3842 COMP FB ISNS RT GND OUTP VCC VREF
* UC3842 Current-Mode PWM Controller: 10V UVLO, 5.0V VREF, 50kHz ramp PWM modulated by FB & ISNS limit
B_Eref VREF GND V = (V(VCC,GND) >= 10) ? 5.0 : max(0, V(VCC,GND)*0.45)
Rref VREF GND 100
Berr err_n GND V = min(max((2.25 + 2.0*(2.5 - V(FB,GND))), (0.5)), (4.0))
Rerr err_n GND 10k
B_comp COMP GND V = V(err_n,GND)
Bosc ramp_n GND V = 1.0 + 2.5 * acos(cos(2*3.14159265*50000*time)) / 3.14159265
R_rt RT GND 10k
Bout OUTP GND V = (V(VCC,GND) < 10 || V(ISNS,GND) > 1.0) ? 0 : ((V(err_n,GND) > V(ramp_n,GND)) ? V(VCC,GND)*0.9 : 0)
Rvcc VCC GND 100Meg
.ends UC3842`,

  SCR: `.subckt SCR A K G
* SCR (Thyristor): regenerative PNP/NPN latch, conducts A->K when triggered & stays latched above holding current
Q_pnp g_b g_int A SCR_PNP
Q_npn g_int g_b K SCR_NPN
R_ak g_b K 2.2k
R_be A g_int 2.2k
R_gate G g_b 100
R_gk G K 10k
.model SCR_PNP PNP (Is=1e-14 Bf=40)
.model SCR_NPN NPN (Is=1e-14 Bf=60)
.ends SCR`,

  JFET_N: `.subckt JFET_N G D S
* N-Channel JFET depletion model (Vp = -2V, Idss = Beta*Vto^2 = 1.25m*4 = 5mA)
J1 D G S NJ_STD
Rgs G S 1000Meg
.model NJ_STD NJF(VTO=-2.0 BETA=1.25m LAMBDA=0.01)
.ends JFET_N`,

  JFET_P: `.subckt JFET_P G D S
* P-Channel JFET depletion model (Vp = +2V, Idss = Beta*Vto^2 = 5mA)
J1 D G S PJ_STD
Rgs G S 1000Meg
.model PJ_STD PJF(VTO=-2.0 BETA=1.25m LAMBDA=0.01)
.ends JFET_P`,

  HC244: `.subckt HC244 A1 A2 A3 A4 A5 A6 A7 A8 OE1 Y1 Y2 Y3 Y4 Y5 Y6 Y7 Y8 VCC GND
* 74HC244 Octal Buffer -- non-inverting, 3-state
B_E1 Y1 GND V = (V(OE1)<1.5) ? V(A1) : 0
B_E2 Y2 GND V = (V(OE1)<1.5) ? V(A2) : 0
B_E3 Y3 GND V = (V(OE1)<1.5) ? V(A3) : 0
B_E4 Y4 GND V = (V(OE1)<1.5) ? V(A4) : 0
B_E5 Y5 GND V = (V(OE1)<1.5) ? V(A5) : 0
B_E6 Y6 GND V = (V(OE1)<1.5) ? V(A6) : 0
B_E7 Y7 GND V = (V(OE1)<1.5) ? V(A7) : 0
B_E8 Y8 GND V = (V(OE1)<1.5) ? V(A8) : 0
Rvcc VCC GND 100Meg
.ends HC244`,

  HC374: `.subckt HC374 D1 D2 D3 D4 D5 D6 D7 D8 CLK OE Q1 Q2 Q3 Q4 Q5 Q6 Q7 Q8 VCC GND
* 74HC374 Octal rising-edge D Flip-Flop with active-low 3-state OE
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
X_1 D1 CLK vhi vhi q1i q1b vhi GND DFF_7474
X_2 D2 CLK vhi vhi q2i q2b vhi GND DFF_7474
X_3 D3 CLK vhi vhi q3i q3b vhi GND DFF_7474
X_4 D4 CLK vhi vhi q4i q4b vhi GND DFF_7474
X_5 D5 CLK vhi vhi q5i q5b vhi GND DFF_7474
X_6 D6 CLK vhi vhi q6i q6b vhi GND DFF_7474
X_7 D7 CLK vhi vhi q7i q7b vhi GND DFF_7474
X_8 D8 CLK vhi vhi q8i q8b vhi GND DFF_7474
B_E1 Q1 GND I = (V(OE,GND)<1.5) ? V(Q1,q1i)/10 : V(Q1,GND)/1e8
B_E2 Q2 GND I = (V(OE,GND)<1.5) ? V(Q2,q2i)/10 : V(Q2,GND)/1e8
B_E3 Q3 GND I = (V(OE,GND)<1.5) ? V(Q3,q3i)/10 : V(Q3,GND)/1e8
B_E4 Q4 GND I = (V(OE,GND)<1.5) ? V(Q4,q4i)/10 : V(Q4,GND)/1e8
B_E5 Q5 GND I = (V(OE,GND)<1.5) ? V(Q5,q5i)/10 : V(Q5,GND)/1e8
B_E6 Q6 GND I = (V(OE,GND)<1.5) ? V(Q6,q6i)/10 : V(Q6,GND)/1e8
B_E7 Q7 GND I = (V(OE,GND)<1.5) ? V(Q7,q7i)/10 : V(Q7,GND)/1e8
B_E8 Q8 GND I = (V(OE,GND)<1.5) ? V(Q8,q8i)/10 : V(Q8,GND)/1e8
R_q1 Q1 GND 100Meg
R_q2 Q2 GND 100Meg
R_q3 Q3 GND 100Meg
R_q4 Q4 GND 100Meg
R_q5 Q5 GND 100Meg
R_q6 Q6 GND 100Meg
R_q7 Q7 GND 100Meg
R_q8 Q8 GND 100Meg
.ends HC374`,

  HC151: `.subckt HC151 D0 D1 D2 D3 D4 D5 D6 D7 S0 S1 S2 EN Y W VCC GND
* 74HC151 8-to-1 MUX
* sel = 4*S2 + 2*S1 + S0
Bsel sel_n GND V = (V(S2)>1.5 ? 4 : 0) + (V(S1)>1.5 ? 2 : 0) + (V(S0)>1.5 ? 1 : 0)
By Y GND V = (V(EN)>1.5) ? 0 : (V(sel_n)<0.5) ? V(D0) : (V(sel_n)<1.5) ? V(D1) : (V(sel_n)<2.5) ? V(D2) : (V(sel_n)<3.5) ? V(D3) : (V(sel_n)<4.5) ? V(D4) : (V(sel_n)<5.5) ? V(D5) : (V(sel_n)<6.5) ? V(D6) : V(D7)
Bw W GND V = 5 - V(Y,GND)
Rvcc VCC GND 100Meg
.ends HC151`,

  HC283: `.subckt HC283 A1 A2 A3 A4 B1 B2 B3 B4 C0 S1 S2 S3 S4 C4 VCC GND
* 74HC283 4-bit binary full adder
Bsum sum_n GND V = (V(A1)>1.5 ? 1 : 0) + (V(A2)>1.5 ? 2 : 0) + (V(A3)>1.5 ? 4 : 0) + (V(A4)>1.5 ? 8 : 0) + (V(B1)>1.5 ? 1 : 0) + (V(B2)>1.5 ? 2 : 0) + (V(B3)>1.5 ? 4 : 0) + (V(B4)>1.5 ? 8 : 0) + (V(C0)>1.5 ? 1 : 0)
BS1 S1 GND V = (floor(V(sum_n)+0.5) - 2*floor(floor(V(sum_n)+0.5)/2)) > 0.5 ? 5 : 0
BS2 S2 GND V = (floor(floor(V(sum_n)+0.5)/2) - 2*floor(floor(V(sum_n)+0.5)/4)) > 0.5 ? 5 : 0
BS3 S3 GND V = (floor(floor(V(sum_n)+0.5)/4) - 2*floor(floor(V(sum_n)+0.5)/8)) > 0.5 ? 5 : 0
BS4 S4 GND V = (floor(floor(V(sum_n)+0.5)/8) - 2*floor(floor(V(sum_n)+0.5)/16)) > 0.5 ? 5 : 0
BC4 C4 GND V = (floor(V(sum_n)+0.5) >= 16) ? 5 : 0
Rvcc VCC GND 100Meg
.ends HC283`,

  MCP4725: `.subckt MCP4725 SDA SCL A0 VOUT VCC GND
* MCP4725 I2C 12-bit DAC -- simplified: VOUT = VCC * 0.5 (mid-scale default)
Bvout VOUT GND V = V(VCC,GND) * 0.5
Rsda SDA GND 10Meg
Rscl SCL GND 10Meg
Rvcc VCC GND 100Meg
.ends MCP4725`,

  INA219: `.subckt INA219 IN_P IN_N SDA SCL A0 A1 VCC GND
* INA219 current/power monitor -- shunt voltage across IN_P/IN_N
* Simplified: no I2C model; shunt resistor 0.1 ohm represented
Rshunt IN_P IN_N 0.1
Rsda SDA GND 10Meg
Rscl SCL GND 10Meg
Rvcc VCC GND 100Meg
.ends INA219`,

  NRF24L01: `.subckt NRF24L01 CE CSN SCK MOSI MISO IRQ VCC GND
* nRF24L01 RF transceiver -- SPI passthrough model
Bmiso MISO GND V = V(MOSI)
Rce   CE   GND 10Meg
Rcsn  CSN  GND 10Meg
Rvcc  VCC  GND 100Meg
.ends NRF24L01`,
  TL431_SUB: `.subckt TL431_SUB A K R
* TL431 behavioural shunt reference: conducts cathode->anode when V(R,A) >= 2.495V
B1 K A I = (V(R,A) >= 2.495 && V(K,A) > 1.5) ? min(0.15, 100*(V(R,A) - 2.495)) : 0
R_ka K A 100Meg
R_ra R A 100Meg
.ends TL431_SUB`,

  MAX485_SUB: `.subckt MAX485_SUB RO RE DE DI GND A B VCC
* MAX485 stub: pass differential signal A-B to RO when RE=0; drive A-B from DI when DE=1
B1 RO GND V = ((V(RE,GND)<0.8) ? (V(A,B)) : (0))
B2 A GND V = ((V(DE,GND)>2.0) ? (V(DI,GND)) : (0))
B3 B GND V = ((V(DE,GND)>2.0) ? (1-V(DI,GND)) : (0))
.ends MAX485_SUB`,

  SI7021_SUB: `.subckt SI7021_SUB GND VDD SDA SCL
* SI7021 stub passthrough (digital I2C sensor model)
R1 VDD GND 100k
.ends SI7021_SUB`,

  BMP280_SUB: `.subckt BMP280_SUB GND VDD SDA SCL CSB
* BMP280 stub passthrough (digital I2C/SPI pressure sensor)
R1 VDD GND 100k
.ends BMP280_SUB`,

  PCA9685_SUB: `.subckt PCA9685_SUB VCC GND SDA SCL OE VDD PWM0 PWM1 PWM2 PWM3
* PCA9685 stub: 16-ch PWM driver passthrough
R1 VCC GND 10k
.ends PCA9685_SUB`,

  WS2812B_SUB: `.subckt WS2812B_SUB VDD GND DIN DOUT
* WS2812B stub: intelligent RGB LED NZR protocol
R1 VDD GND 50
.ends WS2812B_SUB`,

  UJT_SUB: `.subckt UJT_SUB E B1 B2
* 2N2646 UJT behavioural model: intrinsic standoff ratio eta = 0.65; RBB = 6.8k
R_BB1 B1 B2 6800
B1 E B1 I = (V(E,B1) > 0.65*V(B2,B1)+0.7) ? ((V(E,B1)-0.65*V(B2,B1)-0.7)*50) : 0
R_eb E B1 100Meg
.ends UJT_SUB`,

  VARACTOR_SUB: `.subckt VARACTOR_SUB A K
* BB910 varactor: voltage-variable capacitor, C = C0/(1+V(K,A)/Vj)^M
* C0~8.5pF, Vj=0.5V, M=0.5 at V_R=1V
* Approximate with voltage-dependent capacitor using B source current
* i = C*dv/dt → use small-signal model: fixed diode + parameter note
D1 A K DVARACT
.model DVARACT D(Is=1e-15 N=1 Cjo=8.5p Vj=0.5 M=0.5 Rs=0.5)
.ends VARACTOR_SUB`,

  TLC555_SUB: `.subckt TLC555_SUB GND TRIG OUT RESET VCC DISCH THR CTRL
* TLC555 CMOS 555 timer behavioural model (100k internal divider, rail-to-rail output)
R_d1 VCC CTRL 100k
R_d2 CTRL ref_lo 100k
R_d3 ref_lo GND 100k
C_latch latch GND 10p
B_hold latch_hold GND V = 4 * tanh(V(latch,GND) * 50)
R_hold latch_hold latch 100k
B_set set_drv GND V = (V(RESET,GND) < 0.7) ? -5 : 5 * tanh((V(ref_lo,GND) - V(TRIG,GND)) * 50000)
R_set set_drv set_mid 200
D_set set_mid latch DMODTLC
B_rst rst_drv GND V = (V(RESET,GND) < 0.7) ? -5 : 5 * tanh((V(CTRL,GND) - V(THR,GND)) * 50000)
R_rst rst_drv rst_mid 200
D_rst latch rst_mid DMODTLC
B_out out_i GND V = (V(RESET,GND) < 0.7) ? 0 : ((V(latch,GND) > 0) ? max(0, V(VCC,GND)) : 0)
R_out_drv out_i OUT 10
C_out_filt OUT GND 10p
B_dis_gate dis_gate GND V = (V(RESET,GND) < 0.7) ? 5 : ((V(latch,GND) > 0) ? 0 : 5)
S_dis DISCH GND dis_gate GND SMODTLC
.model SMODTLC SW(VT=2.5 VH=0.5 RON=15 ROFF=10Meg)
.model DMODTLC D(IS=1e-14 RS=1)
.ends TLC555_SUB`,

  HC590_SUB: `.subckt HC590_SUB QA QB QC QD QE QF QG QH RCO CCLK RCLK OE MR VCC GND
* 74HC590 8-bit binary counter (rising CCLK, async low MR) + RCLK output register + active-low OE/RCO
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_cclkb cclkb GND V = (V(CCLK,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_cclkb cclkb GND 1Meg
${Array.from({ length: 8 }, (_, i) => `X_c${i} c${i}b ${i === 0 ? 'cclkb' : `c${i - 1}`} vhi MR c${i} c${i}b vhi GND DFF_NEG_INT`).join('\n')}
${Array.from({ length: 8 }, (_, i) => `X_r${i} c${i} RCLK vhi vhi r${i} r${i}b vhi GND DFF_7474`).join('\n')}
${Array.from({ length: 8 }, (_, i) => {
  const p = `Q${String.fromCharCode(65 + i)}`;
  return `B_oe${i} ${p} GND I = (V(OE,GND) < 0.5*V(vhi,GND)) ? V(${p},r${i})/10 : V(${p},GND)/1e8\nR_${p} ${p} GND 100Meg`;
}).join('\n')}
B_rco RCO GND V = (${Array.from({ length: 8 }, (_, i) => `V(c${i},GND)>0.5*V(vhi,GND)`).join(' && ')}) ? 0 : V(vhi,GND)
.ends HC590_SUB`,

  ADS1115_SUB: `.subckt ADS1115_SUB VDD GND SCL SDA ADDR ALRT AIN0 AIN1
* ADS1115 16-bit ADC stub with I2C interface
R1 VDD GND 100k
* Differential input model (simplified)
B1 SDA GND V = 0
.ends ADS1115_SUB`,

  MPU6050_SUB: `.subckt MPU6050_SUB VCC GND SCL SDA AD0 INT
* MPU-6050 6-axis IMU stub
R1 VCC GND 100k
B1 INT GND V = 0
.ends MPU6050_SUB`,

  HC05_SUB: `.subckt HC05_SUB VCC GND TXD RXD EN STATE
* HC-05 Bluetooth module stub
R1 VCC GND 1k
B1 TXD GND V = V(RXD,GND)
B2 STATE GND V = ((V(EN,GND)>1.8) ? (V(VCC,GND)) : (0))
.ends HC05_SUB`,

  HC21_SUB: `.subckt HC21_SUB A1 B1 C1 D1 Y1 VCC GND
* 74HC21 dual 4-input AND gate (one gate modelled)
B1 Y1 GND V = ((V(A1,GND)>2.0 && V(B1,GND)>2.0 && V(C1,GND)>2.0 && V(D1,GND)>2.0) ? (V(VCC,GND)) : (0))
.ends HC21_SUB`,

  LM2575_SUB: buildSwitchingRegulator(false),

  TPS61023_SUB: buildSwitchingRegulator(true),

  PUT_SUB: `.subckt PUT_SUB A K G
* 2N6027 PUT behavioural model
B1 A K I = (V(A,G) > 0.7) ? ((V(A,G)-0.7)*100) : 0
R_ak A K 100Meg
R1 G K 100k
.ends PUT_SUB`,

  HC30_SUB: `.subckt HC30_SUB A B C D E F G H Y VCC GND
* 74HC30 8-input NAND gate
B1 Y GND V = ((V(A,GND)>2 && V(B,GND)>2 && V(C,GND)>2 && V(D,GND)>2 && V(E,GND)>2 && V(F,GND)>2 && V(G,GND)>2 && V(H,GND)>2) ? (0) : (V(VCC,GND)))
.ends HC30_SUB`,

  CD4040_SUB: `.subckt CD4040_SUB CLK RST VDD VSS Q1 Q2 Q3 Q4 Q5 Q6 Q7 Q8
* CD4040 12-stage CMOS ripple counter (Q1-Q8 falling-edge divide-by-2..256, async active-high RST)
B_vhi vhi VSS V = max(V(VDD,VSS), 3.0)
R_vhi vhi VSS 1Meg
B_clrb clrb VSS V = (V(RST,VSS) > 0.5*V(vhi,VSS)) ? 0 : V(vhi,VSS)
R_clrb clrb VSS 1Meg
X_1 q1b CLK vhi clrb Q1 q1b vhi VSS DFF_NEG_INT
X_2 q2b Q1  vhi clrb Q2 q2b vhi VSS DFF_NEG_INT
X_3 q3b Q2  vhi clrb Q3 q3b vhi VSS DFF_NEG_INT
X_4 q4b Q3  vhi clrb Q4 q4b vhi VSS DFF_NEG_INT
X_5 q5b Q4  vhi clrb Q5 q5b vhi VSS DFF_NEG_INT
X_6 q6b Q5  vhi clrb Q6 q6b vhi VSS DFF_NEG_INT
X_7 q7b Q6  vhi clrb Q7 q7b vhi VSS DFF_NEG_INT
X_8 q8b Q7  vhi clrb Q8 q8b vhi VSS DFF_NEG_INT
.ends CD4040_SUB`,

  OPA2134_SUB: buildOpampGmcSubckt({
    name: 'OPA2134_SUB',
    comment: 'OPA2134 dual audio op-amp GM-C macromodel',
    ports: 'IN1N IN1P OUT1 IN2P IN2N OUT2 VCC VEE',
    vcc: 'VCC', vee: 'VEE', dropHi: 0.1,
    channels: [
      { idx: 1, inp: 'IN1P', inn: 'IN1N', out: 'OUT1' },
      { idx: 2, inp: 'IN2P', inn: 'IN2N', out: 'OUT2' },
    ],
  }),

  CD4066_SUB: `.subckt CD4066_SUB IN1 OUT1 CTL1 IN2 OUT2 CTL2 VDD VSS
* CD4066 quad bilateral switch (channels 1 & 2 modeled)
B1 IN1 OUT1 I = V(IN1,OUT1) / ((V(CTL1,VSS) > 2.5) ? 80 : 1e7)
B2 IN2 OUT2 I = V(IN2,OUT2) / ((V(CTL2,VSS) > 2.5) ? 80 : 1e7)
R_c1 CTL1 VSS 100Meg
R_c2 CTL2 VSS 100Meg
R_o1 OUT1 VSS 100Meg
R_o2 OUT2 VSS 100Meg
R_LEAK VDD VSS 10Meg
.ends CD4066_SUB`,

  HC14_SUB: `.subckt HC14_SUB A Y VCC GND
* 74HC14 hex Schmitt trigger inverter: VT+ = 0.6*VCC, VT- = 0.4*VCC
B_vhi vhi GND V = max(V(VCC,GND), 2.0)
R_vhi vhi GND 1Meg
B_SCHMITT y_drv GND V = (V(A,GND) > 0.6*V(vhi,GND)) ? 0 : ((V(A,GND) < 0.4*V(vhi,GND)) ? V(vhi,GND) : ((V(y_state,GND) > 0.5*V(vhi,GND)) ? V(vhi,GND) : 0))
R_st y_drv y_state 100
R_st_leak y_state GND 10Meg
C_st y_state GND 20p
B_OUT Y GND V = V(y_state,GND)
R_A A GND 100Meg
R_PWR VCC GND 100k
.ends HC14_SUB`,

  HC153_SUB: `.subckt HC153_SUB I0 I1 I2 I3 S0 S1 E Y VCC GND
* 74HC153 4-to-1 multiplexer: S1,S0 binary select, active-low enable E
B_OUT Y GND V = ((V(E,GND) > 1.5) ? (0) : (((V(S1,GND)<1.5 && V(S0,GND)<1.5) ? (V(I0,GND)) : (((V(S1,GND)<1.5 && V(S0,GND)>1.5) ? (V(I1,GND)) : (((V(S1,GND)>1.5 && V(S0,GND)<1.5) ? (V(I2,GND)) : (V(I3,GND)))))))))
R_PWR VCC GND 100k
.ends HC153_SUB`,

  DS1307_SUB: `.subckt DS1307_SUB X1 X2 VBAT GND SDA SCL SQW VCC
* DS1307 I2C RTC stub with 1Hz square wave output model
R_PWR VCC GND 100k
R_BAT VBAT GND 1Meg
B_SQW SQW GND V = ((V(VCC,GND)>4.0) ? (2.5 + 2.5*sgn(sin(6.28318*1*time))) : (0))
.ends DS1307_SUB`,

  MCP3008_SUB: `.subckt MCP3008_SUB CH0 CH1 CH2 CH3 CH4 CH5 VDD VREF CLK DOUT DIN CS GND
* MCP3008 10-bit SPI ADC behavioral stub
R_IN CH0 GND 10Meg
R_PWR VDD GND 100k
B_DOUT DOUT GND V = ((V(CS,GND)<0.8) ? (V(DIN,GND)) : (0))
.ends MCP3008_SUB`,

  HC164_SUB: `.subckt HC164_SUB DSA DSB CP CLR Q0 Q1 Q2 Q3 Q4 Q5 Q6 Q7 VCC GND
* 74HC164 8-bit serial-in parallel-out shift register (gated DSA & DSB, rising-edge CP, async active-low CLR)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_din din GND V = (V(DSA,GND) > 0.5*V(vhi,GND) && V(DSB,GND) > 0.5*V(vhi,GND)) ? V(vhi,GND) : 0
R_din din GND 1Meg
X_0 din CP vhi CLR Q0 q0b vhi GND DFF_7474
X_1 Q0  CP vhi CLR Q1 q1b vhi GND DFF_7474
X_2 Q1  CP vhi CLR Q2 q2b vhi GND DFF_7474
X_3 Q2  CP vhi CLR Q3 q3b vhi GND DFF_7474
X_4 Q3  CP vhi CLR Q4 q4b vhi GND DFF_7474
X_5 Q4  CP vhi CLR Q5 q5b vhi GND DFF_7474
X_6 Q5  CP vhi CLR Q6 q6b vhi GND DFF_7474
X_7 Q6  CP vhi CLR Q7 q7b vhi GND DFF_7474
.ends HC164_SUB`,

  LM3914_SUB: `.subckt LM3914_SUB SIG RLO RHI MODE L1 L2 L3 L4 L5 L6 L7 L8 L9 L10 VCC GND
* LM3914 10-step comparator ladder (step = (RHI-RLO)/10)
B1 L1 GND V = ((V(SIG,RLO) > 0.1*(V(RHI,RLO)+0.01)) ? (0.2) : (V(VCC,GND)))
B2 L2 GND V = ((V(SIG,RLO) > 0.2*(V(RHI,RLO)+0.01)) ? (0.2) : (V(VCC,GND)))
B3 L3 GND V = ((V(SIG,RLO) > 0.3*(V(RHI,RLO)+0.01)) ? (0.2) : (V(VCC,GND)))
B4 L4 GND V = ((V(SIG,RLO) > 0.4*(V(RHI,RLO)+0.01)) ? (0.2) : (V(VCC,GND)))
B5 L5 GND V = ((V(SIG,RLO) > 0.5*(V(RHI,RLO)+0.01)) ? (0.2) : (V(VCC,GND)))
B6 L6 GND V = ((V(SIG,RLO) > 0.6*(V(RHI,RLO)+0.01)) ? (0.2) : (V(VCC,GND)))
B7 L7 GND V = ((V(SIG,RLO) > 0.7*(V(RHI,RLO)+0.01)) ? (0.2) : (V(VCC,GND)))
B8 L8 GND V = ((V(SIG,RLO) > 0.8*(V(RHI,RLO)+0.01)) ? (0.2) : (V(VCC,GND)))
B9 L9 GND V = ((V(SIG,RLO) > 0.9*(V(RHI,RLO)+0.01)) ? (0.2) : (V(VCC,GND)))
B10 L10 GND V = ((V(SIG,RLO) > 1.0*(V(RHI,RLO)+0.01)) ? (0.2) : (V(VCC,GND)))
.ends LM3914_SUB`,

  TDA2030_SUB: buildOpampGmcSubckt({
    name: 'TDA2030_SUB',
    comment: 'TDA2030 class-AB audio amplifier GM-C macromodel',
    ports: 'INP INN OUT VSP VSN',
    vcc: 'VSP', vee: 'VSN', dropHi: 1.5, rin: '5Meg', rout: 0.2,
    channels: [{ idx: 1, inp: 'INP', inn: 'INN', out: 'OUT' }],
  }),

  DAC0808_SUB: `.subckt DAC0808_SUB A1 A2 A3 A4 A5 A6 A7 A8 IOUT VREFP VREFN VCC VEE GND
* DAC0808 8-bit multiplying DAC behavioral model
B_DAC IOUT GND V = ((V(VREFP,VREFN)/2000) * ( (V(A1,GND)>2?128:0) + (V(A2,GND)>2?64:0) + (V(A3,GND)>2?32:0) + (V(A4,GND)>2?16:0) + (V(A5,GND)>2?8:0) + (V(A6,GND)>2?4:0) + (V(A7,GND)>2?2:0) + (V(A8,GND)>2?1:0) ) / 256) * 1000
R_PWR VCC GND 100k
R_NEG VEE GND 100k
.ends DAC0808_SUB`,

  PHOTOTRANS_SUB: `.subckt PHOTOTRANS_SUB C E B
* NPN phototransistor model
Q1 C B E QPHOTO
I_PHOTO C B 50u
.model QPHOTO NPN(Is=1e-14 Bf=200 Vaf=80 Cjc=5p Cje=10p)
.ends PHOTOTRANS_SUB`,

  NE556_SUB: `.subckt NE556_SUB DIS1 THR1 CV1 RST1 TRG1 OUT1 OUT2 TRG2 RST2 CV2 THR2 DIS2 VCC GND
* Dual 555 timer subcircuit with regenerative SR latches and open-collector discharge
* Timer 1
R_1a VCC CV1 5k
R_1b CV1 ref_lo1 5k
R_1c ref_lo1 GND 5k
C_l1 latch1 GND 10p
B_h1 h1 GND V = 4 * tanh(V(latch1,GND) * 50)
R_h1 h1 latch1 100k
B_s1 s1d GND V = (V(RST1,GND) < 0.8) ? -5 : 5 * tanh((V(ref_lo1,GND) - V(TRG1,GND)) * 50000)
R_s1 s1d s1m 200
D_s1 s1m latch1 DMOD556
B_r1 r1d GND V = (V(RST1,GND) < 0.8) ? -5 : 5 * tanh((V(CV1,GND) - V(THR1,GND)) * 50000)
R_r1 r1d r1m 200
D_r1 latch1 r1m DMOD556
B_O1 o1_i GND V = (V(RST1,GND) < 0.8) ? 0 : ((V(latch1,GND) > 0) ? max(0, V(VCC,GND)-1.2) : 0)
R_o1drv o1_i OUT1 10
C_o1f OUT1 GND 10p
B_dg1 dg1 GND V = (V(RST1,GND) < 0.8) ? 5 : ((V(latch1,GND) > 0) ? 0 : 5)
S_D1 DIS1 GND dg1 GND SMOD556
* Timer 2
R_2a VCC CV2 5k
R_2b CV2 ref_lo2 5k
R_2c ref_lo2 GND 5k
C_l2 latch2 GND 10p
B_h2 h2 GND V = 4 * tanh(V(latch2,GND) * 50)
R_h2 h2 latch2 100k
B_s2 s2d GND V = (V(RST2,GND) < 0.8) ? -5 : 5 * tanh((V(ref_lo2,GND) - V(TRG2,GND)) * 50000)
R_s2 s2d s2m 200
D_s2 s2m latch2 DMOD556
B_r2 r2d GND V = (V(RST2,GND) < 0.8) ? -5 : 5 * tanh((V(CV2,GND) - V(THR2,GND)) * 50000)
R_r2 r2d r2m 200
D_r2 latch2 r2m DMOD556
B_O2 o2_i GND V = (V(RST2,GND) < 0.8) ? 0 : ((V(latch2,GND) > 0) ? max(0, V(VCC,GND)-1.2) : 0)
R_o2drv o2_i OUT2 10
C_o2f OUT2 GND 10p
B_dg2 dg2 GND V = (V(RST2,GND) < 0.8) ? 5 : ((V(latch2,GND) > 0) ? 0 : 5)
S_D2 DIS2 GND dg2 GND SMOD556
.model SMOD556 SW(VT=2.5 VH=0.5 RON=10 ROFF=10Meg)
.model DMOD556 D(IS=1e-14 RS=1)
.ends NE556_SUB`,

  LM339_SUB: `.subckt LM339_SUB IN1P IN1N OUT1 IN2P IN2N OUT2 VCC GND
* LM339 quad comparator with open-collector outputs (channels 1 & 2 modeled)
B1 OUT1 GND I = (V(IN1P,IN1N) < 0) ? (V(OUT1,GND)/15) : (V(OUT1,GND)/1e8)
B2 OUT2 GND I = (V(IN2P,IN2N) < 0) ? (V(OUT2,GND)/15) : (V(OUT2,GND)/1e8)
R_oc1 OUT1 GND 100Meg
R_oc2 OUT2 GND 100Meg
R_PWR VCC GND 100k
.ends LM339_SUB`,

  HC85_SUB: `.subckt HC85_SUB A0 A1 A2 A3 B0 B1 B2 B3 AGT AEQ ALT VCC GND
* 74HC85 4-bit magnitude comparator
* Word A = A0 + 2*A1 + 4*A2 + 8*A3
* Word B = B0 + 2*B1 + 4*B2 + 8*B3
B_AGT AGT GND V = ((( (V(A0,GND)>2?1:0) + (V(A1,GND)>2?2:0) + (V(A2,GND)>2?4:0) + (V(A3,GND)>2?8:0) ) > ( (V(B0,GND)>2?1:0) + (V(B1,GND)>2?2:0) + (V(B2,GND)>2?4:0) + (V(B3,GND)>2?8:0) )) ? (V(VCC,GND)) : (0))
B_AEQ AEQ GND V = ((( (V(A0,GND)>2?1:0) + (V(A1,GND)>2?2:0) + (V(A2,GND)>2?4:0) + (V(A3,GND)>2?8:0) ) == ( (V(B0,GND)>2?1:0) + (V(B1,GND)>2?2:0) + (V(B2,GND)>2?4:0) + (V(B3,GND)>2?8:0) )) ? (V(VCC,GND)) : (0))
B_ALT ALT GND V = ((( (V(A0,GND)>2?1:0) + (V(A1,GND)>2?2:0) + (V(A2,GND)>2?4:0) + (V(A3,GND)>2?8:0) ) < ( (V(B0,GND)>2?1:0) + (V(B1,GND)>2?2:0) + (V(B2,GND)>2?4:0) + (V(B3,GND)>2?8:0) )) ? (V(VCC,GND)) : (0))
R_PWR VCC GND 100k
.ends HC85_SUB`,

  HC193_SUB: buildDualClockCounter(false),

  MAX6675_SUB: `.subckt MAX6675_SUB GND T_NEG T_POS VCC SCK CS SO
* MAX6675 thermocouple ADC stub with SPI serial output
R_TC T_POS T_NEG 100
R_PWR VCC GND 100k
B_SO SO GND V = ((V(CS,GND)<0.8) ? (V(T_POS,T_NEG)*100) : (0))
.ends MAX6675_SUB`,

  HX711_SUB: `.subckt HX711_SUB AVDD INAP INAN INBP INBN AGND VCC DOUT SCK DGND
* HX711 24-bit load cell ADC stub
R_INA INAP INAN 10Meg
R_PWR VCC DGND 100k
B_DOUT DOUT DGND V = ((V(SCK,DGND)<0.8) ? (V(INAP,INAN)*1000) : (0))
.ends HX711_SUB`,

  TDA7294_SUB: `.subckt TDA7294_SUB INP INN MUTE OUT VSP VSN GND
* TDA7294 100W audio power amplifier
R_IN INP INN 10Meg
B_E_AMP OUT_INT GND V = ((V(MUTE,GND)>1.5) ? (min(max((100000*(V(INP,GND)-V(INN,GND))), (V(VSN,GND)+2)), (V(VSP,GND)-2))) : (0))
R_OUT OUT_INT OUT 0.1
.ends TDA7294_SUB`,

  CD4013_SUB: `.subckt CD4013_SUB D1 CLK1 SET1 RST1 Q1 Q1_BAR VDD VSS
* CD4013 CMOS rising-edge D flip-flop (active-high async SET1/RST1)
B_vhi vhi VSS V = max(V(VDD,VSS), 3.0)
R_vhi vhi VSS 1Meg
B_preb preb VSS V = (V(SET1,VSS) > 0.5*V(vhi,VSS)) ? 0 : V(vhi,VSS)
R_preb preb VSS 1Meg
B_clrb clrb VSS V = (V(RST1,VSS) > 0.5*V(vhi,VSS) && V(SET1,VSS) <= 0.5*V(vhi,VSS)) ? 0 : V(vhi,VSS)
R_clrb clrb VSS 1Meg
X_1 D1 CLK1 preb clrb Q1 Q1_BAR vhi VSS DFF_7474
.ends CD4013_SUB`,

  HC125_SUB: `.subckt HC125_SUB A OE Y VCC GND
* 74HC125 quad 3-state buffer (1 gate modeled)
B_OUT Y GND V = ((V(OE,GND)<0.8) ? (V(A,GND)) : (0))
R_OUT Y GND 1k
R_PWR VCC GND 100k
.ends HC125_SUB`,

  BPW34_SUB: `.subckt BPW34_SUB A K
* BPW34 silicon PIN photodiode model
D1 A K DBPW34
I_PH K A 25u
.model DBPW34 D(Is=1e-13 Rs=10 Cjo=70p Bv=60 Ibv=10u)
.ends BPW34_SUB`,

  TL082_SUB: buildOpampGmcSubckt({
    name: 'TL082_SUB',
    comment: 'TL082 dual JFET op-amp GM-C macromodel',
    ports: 'IN1N IN1P OUT1 IN2P IN2N OUT2 VCC VEE',
    vcc: 'VCC', vee: 'VEE', dropHi: 1.5,
    channels: [
      { idx: 1, inp: 'IN1P', inn: 'IN1N', out: 'OUT1' },
      { idx: 2, inp: 'IN2P', inn: 'IN2N', out: 'OUT2' },
    ],
  }),

  TL084_SUB: buildOpampGmcSubckt({
    name: 'TL084_SUB',
    comment: 'TL084 quad JFET op-amp GM-C macromodel',
    ports: 'OUT1 IN1N IN1P VCC IN2P IN2N OUT2 OUT3 IN3N IN3P VEE IN4P IN4N OUT4',
    vcc: 'VCC', vee: 'VEE', dropHi: 1.5,
    channels: [
      { idx: 1, inp: 'IN1P', inn: 'IN1N', out: 'OUT1' },
      { idx: 2, inp: 'IN2P', inn: 'IN2N', out: 'OUT2' },
      { idx: 3, inp: 'IN3P', inn: 'IN3N', out: 'OUT3' },
      { idx: 4, inp: 'IN4P', inn: 'IN4N', out: 'OUT4' },
    ],
  }),

  LM833_SUB: buildOpampGmcSubckt({
    name: 'LM833_SUB',
    comment: 'LM833 dual audio op-amp GM-C macromodel',
    ports: 'IN1N IN1P OUT1 IN2P IN2N OUT2 VCC VEE',
    vcc: 'VCC', vee: 'VEE', dropHi: 1.0,
    channels: [
      { idx: 1, inp: 'IN1P', inn: 'IN1N', out: 'OUT1' },
      { idx: 2, inp: 'IN2P', inn: 'IN2N', out: 'OUT2' },
    ],
  }),

  OP07_SUB: buildOpampGmcSubckt({
    name: 'OP07_SUB',
    comment: 'OP07 ultralow offset op-amp GM-C macromodel',
    ports: 'INN INP OUT VCC VEE',
    vcc: 'VCC', vee: 'VEE', dropHi: 1.0,
    channels: [{ idx: 1, inp: 'INP', inn: 'INN', out: 'OUT' }],
  }),

  CA3140_SUB: buildOpampGmcSubckt({
    name: 'CA3140_SUB',
    comment: 'CA3140 BiMOS op-amp GM-C macromodel',
    ports: 'INN INP OUT VCC VEE',
    vcc: 'VCC', vee: 'VEE', dropHi: 1.2, dropLo: 0.2,
    channels: [{ idx: 1, inp: 'INP', inn: 'INN', out: 'OUT' }],
  }),

  LF353_SUB: buildOpampGmcSubckt({
    name: 'LF353_SUB',
    comment: 'LF353 dual JFET op-amp GM-C macromodel',
    ports: 'IN1N IN1P OUT1 IN2P IN2N OUT2 VCC VEE',
    vcc: 'VCC', vee: 'VEE', dropHi: 1.5,
    channels: [
      { idx: 1, inp: 'IN1P', inn: 'IN1N', out: 'OUT1' },
      { idx: 2, inp: 'IN2P', inn: 'IN2N', out: 'OUT2' },
    ],
  }),

  INA128_SUB: buildInstAmpSubckt({
    name: 'INA128_SUB',
    comment: 'INA128 precision instrumentation amp: G = 1 + 50k/R_G (default G=10)',
    ports: 'RG1 VINM VINP RG2 VEE REF VOUT VCC',
    inp: 'VINP', inm: 'VINM', rg1: 'RG1', rg2: 'RG2', refPin: 'REF', out: 'VOUT', vcc: 'VCC', vee: 'VEE',
    dropHi: 1.4, defaultRg: 5555,
  }),

  AD623_SUB: buildInstAmpSubckt({
    name: 'AD623_SUB',
    comment: 'AD623 rail-to-rail in-amp (default G=10)',
    ports: 'RG1 VINM VINP RG2 VEE REF VOUT VCC',
    inp: 'VINP', inm: 'VINM', rg1: 'RG1', rg2: 'RG2', refPin: 'REF', out: 'VOUT', vcc: 'VCC', vee: 'VEE',
    dropHi: 0.1, defaultRg: 11111,
  }),

  LM385_SUB: `.subckt LM385_SUB A K
* LM385 2.5V precision voltage reference diode
D1 A K DLM385
B1 K A I = (V(K,A) >= 2.5) ? ((V(K,A) - 2.5) * 100) : 0
.model DLM385 D(Is=1e-14 Bv=2.5 Ibv=1m)
.ends LM385_SUB`,

  REF02_SUB: `.subckt REF02_SUB VIN GND VOUT TRIM
* REF02 precision +5V voltage reference
B1 VOUT GND V = ((V(VIN,GND)>=7.0) ? (5.0) : (V(VIN,GND)-2.0))
R_IN VIN GND 1Meg
.ends REF02_SUB`,

  REG78L05_SUB: `.subckt REG78L05_SUB VIN VOUT GND
* 78L05 5V 100mA regulator
B1 VOUT GND V = ((V(VIN,GND)>=7.0) ? (5.0) : (max(0, V(VIN,GND)-2.0)))
R_L VOUT GND 100k
.ends REG78L05_SUB`,

  REG7809_SUB: `.subckt REG7809_SUB VIN VOUT GND
* 7809 9V 1A regulator
B1 VOUT GND V = ((V(VIN,GND)>=11.5) ? (9.0) : (max(0, V(VIN,GND)-2.5)))
R_L VOUT GND 100k
.ends REG7809_SUB`,

  REG7815_SUB: `.subckt REG7815_SUB VIN VOUT GND
* 7815 15V 1A regulator
B1 VOUT GND V = ((V(VIN,GND)>=17.5) ? (15.0) : (max(0, V(VIN,GND)-2.5)))
R_L VOUT GND 100k
.ends REG7815_SUB`,

  REG7824_SUB: `.subckt REG7824_SUB VIN VOUT GND
* 7824 24V 1A regulator
B1 VOUT GND V = ((V(VIN,GND)>=27.0) ? (24.0) : (max(0, V(VIN,GND)-3.0)))
R_L VOUT GND 100k
.ends REG7824_SUB`,

  REG7905_SUB: `.subckt REG7905_SUB GND VIN VOUT
* 7905 -5V 1A negative regulator
B1 VOUT GND V = ((V(VIN,GND)<=-7.0) ? (-5.0) : (min(0, V(VIN,GND)+2.0)))
R_L VOUT GND 100k
.ends REG7905_SUB`,

  REG7912_SUB: `.subckt REG7912_SUB GND VIN VOUT
* 7912 -12V 1A negative regulator
B1 VOUT GND V = ((V(VIN,GND)<=-14.5) ? (-12.0) : (min(0, V(VIN,GND)+2.5)))
R_L VOUT GND 100k
.ends REG7912_SUB`,

  REG7915_SUB: `.subckt REG7915_SUB GND VIN VOUT
* 7915 -15V 1A negative regulator
B1 VOUT GND V = ((V(VIN,GND)<=-17.5) ? (-15.0) : (min(0, V(VIN,GND)+2.5)))
R_L VOUT GND 100k
.ends REG7915_SUB`,

  AMS1117_ADJ_SUB: `.subckt AMS1117_ADJ_SUB ADJ VIN VOUT
* AMS1117 adjustable LDO: VOUT = V(ADJ) + 1.25V (1.1V typical dropout)
R_in VIN 0 100Meg
B1 out_i 0 V = min(max(0, V(VIN) - 1.1), max(0, V(ADJ) + 1.25))
R_ser out_i VOUT 0.05
I_adj VIN ADJ 50u
R_L VOUT 0 10Meg
.ends AMS1117_ADJ_SUB`,

  LP2950_SUB: `.subckt LP2950_SUB VIN VOUT GND
* LP2950 5V 100mA micropower LDO (dropout 0.38V)
B1 VOUT GND V = ((V(VIN,GND)>=5.38) ? (5.0) : (max(0, V(VIN,GND)-0.38)))
R_L VOUT GND 100k
.ends LP2950_SUB`,

  ICL8038_SUB: `.subckt ICL8038_SUB VCC RA RB CAP FM VEE SINE TRI SQR
* ICL8038 Precision Waveform Generator (Sine + Triangle + Square; external R/C & FM control)
R_pwr VCC VEE 100k
R_fm_in FM VCC 100k
B_vs vs VEE V = max(V(VCC,VEE), 5.0)
R_vs vs VEE 1Meg
B_rb_a ra_bias VEE V = V(VCC,VEE) - 1.5
B_rb_b rb_bias VEE V = V(VCC,VEE) - 1.5
R_ra RA ra_bias 50
R_rb RB rb_bias 50
B_fm fm_sc VEE V = (V(FM,VEE) > 0.5 && V(FM,VCC) < -0.2) ? max(0.15, (V(VCC,VEE)-V(FM,VEE))/(0.33*V(VCC,VEE))) : 1.0
R_fm fm_sc VEE 1Meg
B_ic ic VEE V = max((V(RA,VEE)-V(ra_bias,VEE))/50, 0.2*V(vs,VEE)/10k) * V(fm_sc,VEE)
B_id id VEE V = max((V(RB,VEE)-V(rb_bias,VEE))/50, 0.2*V(vs,VEE)/10k) * V(fm_sc,VEE)
R_ic ic VEE 1Meg
R_id id VEE 1Meg
C_cap CAP VEE 1n
R_cap CAP VEE 100Meg
B_kick kick VEE V = exp(-time/2u)
R_kick kick VEE 1Meg
B_lat lat_drv VEE V = (V(kick,VEE) > 0.5) ? 1 : ((V(CAP,VEE) >= 0.667*V(vs,VEE)) ? 0 : ((V(CAP,VEE) <= 0.333*V(vs,VEE)) ? 1 : ((V(lat,VEE) > 0.5) ? 1 : 0)))
R_lat lat_drv lat 200
C_lat lat VEE 250p
B_ichg VEE CAP I = (V(kick,VEE) > 0.5) ? (0.333*V(vs,VEE) - V(CAP,VEE))*5m : ((V(lat,VEE) > 0.5) ? V(ic,VEE) : -V(id,VEE))
B_unorm unorm VEE V = min(max((V(CAP,VEE) - 0.5*V(vs,VEE))/(0.167*V(vs,VEE)), -1), 1)
R_unorm unorm VEE 1Meg
B_mid mid VEE V = 0.5*V(VCC,VEE)
R_mid mid VEE 1Meg
B_tri TRI mid V = 0.167*V(vs,VEE)*V(unorm,VEE)
B_sin SINE mid V = 0.22*V(vs,VEE)*sin(1.5707963*V(unorm,VEE))
B_sqr SQR VEE V = (V(lat,VEE) > 0.5) ? V(VCC,VEE) : 0
.ends ICL8038_SUB`,

  XR2206_SUB: `.subckt XR2206_SUB VCC TC1 TC2 TR1 GND OUT SYNC BYP
* XR2206 Function Generator (Sine/Triangle on OUT, Square on SYNC, external R/C timing)
R_vcc_in VCC GND 100k
B_vcc vcc_i GND V = max(V(VCC,GND), 5.0)
R_vcc vcc_i GND 1Meg
B_byp BYP GND V = 0.5*V(vcc_i,GND)
B_trb tr_bias GND V = 3.0
R_trs TR1 tr_bias 50
R_tr_pd TR1 GND 1Meg
B_it it GND V = max((V(tr_bias,GND) - V(TR1,GND))/50, 3.0/10k)
R_it it GND 1Meg
C_tc_fb TC1 TC2 1n
R_tc2 TC2 GND 100
R_tc1_lk TC1 GND 100Meg
B_kick kick GND V = exp(-time/2u)
R_kick kick GND 1Meg
B_lat lat_drv GND V = (V(kick,GND) > 0.5) ? 1 : ((V(TC1,TC2) >= 0.5) ? 0 : ((V(TC1,TC2) <= -0.5) ? 1 : ((V(lat,GND) > 0.5) ? 1 : 0)))
R_lat lat_drv lat 200
C_lat lat GND 250p
B_ichg TC2 TC1 I = (V(kick,GND) > 0.5) ? (-0.5 - V(TC1,TC2))*5m : ((V(lat,GND) > 0.5) ? V(it,GND) : -V(it,GND))
B_unorm unorm GND V = min(max(V(TC1,TC2)*2.0, -1), 1)
R_unorm unorm GND 1Meg
B_out OUT GND V = 0.5*V(vcc_i,GND) + 2.0*sin(1.5707963*V(unorm,GND))
B_sync SYNC GND V = (V(lat,GND) > 0.5) ? V(vcc_i,GND) : 0
.ends XR2206_SUB`,

  CD4046_SUB: `.subckt CD4046_SUB SIG COMP VCO INH VSS VDD PC1 PC2 VCO_O DEM
* CD4046 CMOS PLL: PC1 (XOR), PC2 (tri-state PFD), phase-continuous VCO, DEM follower
R_sig SIG VSS 10Meg
R_comp COMP VSS 10Meg
R_vco_in VCO VSS 10Meg
R_inh_in INH VSS 10Meg
B_vhi vhi VSS V = max(V(VDD,VSS), 3.0)
R_vhi vhi VSS 1Meg
B_pc1 PC1 VSS V = ((V(SIG,VSS)>0.5*V(vhi,VSS)) != (V(COMP,VSS)>0.5*V(vhi,VSS))) ? V(vhi,VSS) : 0
B_rst rstb VSS I = (V(qup,VSS) > 0.5*V(vhi,VSS) && V(qdn,VSS) > 0.5*V(vhi,VSS)) ? V(rstb,VSS)/20 : V(rstb,vhi)/1.5k
C_rst rstb VSS 300p
X_up vhi SIG  vhi rstb qup qupb vhi VSS DFF_7474
X_dn vhi COMP vhi rstb qdn qdnb vhi VSS DFF_7474
B_pc2 PC2 VSS I = (V(qup,VSS)>0.5*V(vhi,VSS) && V(qdn,VSS)<0.5*V(vhi,VSS)) ? V(PC2,vhi)/200 : ((V(qdn,VSS)>0.5*V(vhi,VSS) && V(qup,VSS)<0.5*V(vhi,VSS)) ? V(PC2,VSS)/200 : V(PC2,VSS)/1e8)
C_pc2 PC2 VSS 100p
R_pc2 PC2 VSS 100Meg
B_en vco_en VSS V = (V(INH,VSS) < 0.5*V(vhi,VSS)) ? 1 : 0
R_en vco_en VSS 1Meg
B_fvco fvco VSS V = max(200, 1000 + 4000*max(V(VCO,VSS), 0))
R_fvco fvco VSS 1Meg
C_ramp ramp VSS 1n
R_ramp ramp VSS 100Meg
B_kick kick VSS V = exp(-time/2u)
R_kick kick VSS 1Meg
B_lat lat_drv VSS V = (V(kick,VSS) > 0.5) ? 1 : ((V(vco_en,VSS) < 0.5) ? 0 : ((V(ramp,VSS) >= 1.0) ? 0 : ((V(ramp,VSS) <= 0.0) ? 1 : ((V(lat,VSS) > 0.5) ? 1 : 0))))
R_lat lat_drv lat 200
C_lat lat VSS 250p
B_iramp VSS ramp I = (V(kick,VSS) > 0.5) ? (-V(ramp,VSS)*5m) : (2*1n*V(fvco,VSS) * ((V(lat,VSS) > 0.5) ? 1 : -1))
B_vco_o VCO_O VSS V = (V(vco_en,VSS) > 0.5 && V(lat,VSS) > 0.5) ? V(vhi,VSS) : 0
B_dem DEM VSS V = (V(VCO,VSS) > 1.0) ? min(V(VCO,VSS)-1.0, V(vhi,VSS)) : 0
.ends CD4046_SUB`,

  CD4047_SUB: `.subckt CD4047_SUB C R RC AST VSS VDD Q QBAR OSC RST
* CD4047 Low-Power Monostable/Astable Multivibrator (OSC=2x, Q/QBAR=1x 50% duty divide-by-2)
R_ast AST VSS 1Meg
R_rst_in RST VSS 1Meg
B_vhi vhi VSS V = max(V(VDD,VSS), 3.0)
R_vhi vhi VSS 1Meg
B_rbias rbias VSS V = 0.5*V(vhi,VSS)
R_rs R rbias 50
B_is iosc VSS V = max(abs(V(R,VSS)-V(rbias,VSS))/50, 0.5*V(vhi,VSS)/10k)
R_is iosc VSS 1Meg
C_cfb C VSS 1n
R_clk C VSS 100Meg
R_rc_lk RC VSS 100Meg
B_kick kick VSS V = exp(-time/2u)
R_kick kick VSS 1Meg
B_lat lat_drv VSS V = (V(kick,VSS) > 0.5) ? 1 : ((V(C,VSS) >= 0.75*V(vhi,VSS)) ? 0 : ((V(C,VSS) <= 0.25*V(vhi,VSS)) ? 1 : ((V(lat,VSS) > 0.5) ? 1 : 0)))
R_lat lat_drv lat 200
C_lat lat VSS 250p
B_ichg VSS C I = (V(kick,VSS) > 0.5) ? (0.25*V(vhi,VSS) - V(C,VSS))*5m : ((V(lat,VSS) > 0.5) ? V(iosc,VSS) : -V(iosc,VSS))
B_osc_c osc_clk VSS V = (V(AST,VSS) > 0.5*V(vhi,VSS) && V(RST,VSS) < 0.5*V(vhi,VSS)) ? ((V(lat,VSS)>0.5) ? V(vhi,VSS) : 0) : 0
R_osc_c osc_clk VSS 1Meg
B_osc OSC VSS V = V(osc_clk,VSS)
B_rstb rstb VSS V = (V(RST,VSS) > 0.5*V(vhi,VSS)) ? 0 : V(vhi,VSS)
R_rstb rstb VSS 1Meg
X_div q_b osc_clk vhi rstb q_int q_b vhi VSS DFF_7474
B_q Q VSS V = (V(RST,VSS) > 0.5*V(vhi,VSS)) ? 0 : V(q_int,VSS)
B_qb QBAR VSS V = (V(RST,VSS) > 0.5*V(vhi,VSS)) ? V(vhi,VSS) : V(q_b,VSS)
.ends CD4047_SUB`,

  CD4069_SUB: `.subckt CD4069_SUB A Y VDD VSS
* CD4069 CMOS hex inverter
B_OUT Y VSS V = ((V(A,VSS)>0.5*V(VDD,VSS)) ? (0) : (V(VDD,VSS)))
R_PWR VDD VSS 100k
.ends CD4069_SUB`,

  HC02_SUB: `.subckt HC02_SUB A B Y VCC GND
* 74HC02 2-input NOR gate
B_OUT Y GND V = ((V(A,GND)<1.5 && V(B,GND)<1.5) ? (V(VCC,GND)) : (0))
.ends HC02_SUB`,

  HC10_SUB: `.subckt HC10_SUB A B C Y VCC GND
* 74HC10 3-input NAND gate
B_OUT Y GND V = ((V(A,GND)>2.0 && V(B,GND)>2.0 && V(C,GND)>2.0) ? (0) : (V(VCC,GND)))
.ends HC10_SUB`,

  HC11_SUB: `.subckt HC11_SUB A B C Y VCC GND
* 74HC11 3-input AND gate
B_OUT Y GND V = ((V(A,GND)>2.0 && V(B,GND)>2.0 && V(C,GND)>2.0) ? (V(VCC,GND)) : (0))
.ends HC11_SUB`,

  HC20_SUB: `.subckt HC20_SUB A B C D Y VCC GND
* 74HC20 4-input NAND gate
B_OUT Y GND V = ((V(A,GND)>2.0 && V(B,GND)>2.0 && V(C,GND)>2.0 && V(D,GND)>2.0) ? (0) : (V(VCC,GND)))
.ends HC20_SUB`,

  HC27_SUB: `.subckt HC27_SUB A B C Y VCC GND
* 74HC27 3-input NOR gate
B_OUT Y GND V = ((V(A,GND)<1.5 && V(B,GND)<1.5 && V(C,GND)<1.5) ? (V(VCC,GND)) : (0))
.ends HC27_SUB`,

  HC132_SUB: `.subckt HC132_SUB A B Y VCC GND
* 74HC132 2-input Schmitt trigger NAND gate
B_vhi vhi GND V = max(V(VCC,GND), 2.0)
R_vhi vhi GND 1Meg
B_SCHMITT y_drv GND V = (V(A,GND)>0.6*V(vhi,GND) && V(B,GND)>0.6*V(vhi,GND)) ? 0 : ((V(A,GND)<0.4*V(vhi,GND) || V(B,GND)<0.4*V(vhi,GND)) ? V(vhi,GND) : ((V(y_state,GND) > 0.5*V(vhi,GND)) ? V(vhi,GND) : 0))
R_st y_drv y_state 100
R_st_leak y_state GND 10Meg
C_st y_state GND 20p
B_OUT Y GND V = V(y_state,GND)
R_A A GND 100Meg
R_B B GND 100Meg
R_PWR VCC GND 100k
.ends HC132_SUB`,

  HC139_SUB: `.subckt HC139_SUB E A0 A1 Y0 Y1 Y2 Y3 VCC GND
* 74HC139 2-to-4 decoder (active-low outputs and enable)
B0 Y0 GND V = ((V(E,GND)<1.5 && V(A0,GND)<1.5 && V(A1,GND)<1.5) ? (0) : (V(VCC,GND)))
B1 Y1 GND V = ((V(E,GND)<1.5 && V(A0,GND)>1.5 && V(A1,GND)<1.5) ? (0) : (V(VCC,GND)))
B2 Y2 GND V = ((V(E,GND)<1.5 && V(A0,GND)<1.5 && V(A1,GND)>1.5) ? (0) : (V(VCC,GND)))
B3 Y3 GND V = ((V(E,GND)<1.5 && V(A0,GND)>1.5 && V(A1,GND)>1.5) ? (0) : (V(VCC,GND)))
R_PWR VCC GND 100k
.ends HC139_SUB`,

  HC154_SUB: `.subckt HC154_SUB A0 A1 A2 A3 E1 E2 Y0 Y1 Y2 Y3 Y4 Y5 Y6 Y7 VCC GND
* 74HC154 4-to-16 active-low decoder (exposes Y0-Y7 for addresses 0..7)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_en en GND V = (V(E1,GND) < 0.5*V(vhi,GND) && V(E2,GND) < 0.5*V(vhi,GND)) ? 1 : 0
B_addr addr GND V = (V(A3,GND)>0.5*V(vhi,GND)?8:0)+(V(A2,GND)>0.5*V(vhi,GND)?4:0)+(V(A1,GND)>0.5*V(vhi,GND)?2:0)+(V(A0,GND)>0.5*V(vhi,GND)?1:0)
B0 Y0 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==0) ? 0 : V(vhi,GND)
B1 Y1 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==1) ? 0 : V(vhi,GND)
B2 Y2 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==2) ? 0 : V(vhi,GND)
B3 Y3 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==3) ? 0 : V(vhi,GND)
B4 Y4 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==4) ? 0 : V(vhi,GND)
B5 Y5 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==5) ? 0 : V(vhi,GND)
B6 Y6 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==6) ? 0 : V(vhi,GND)
B7 Y7 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==7) ? 0 : V(vhi,GND)
.ends HC154_SUB`,

  HC42_SUB: `.subckt HC42_SUB A B C D Y0 Y1 Y2 Y3 Y4 Y5 Y6 Y7 Y8 Y9 VCC GND
* 74HC42 BCD-to-decimal active-low decoder (all 10 outputs Y0-Y9)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_addr addr GND V = (V(D,GND)>0.5*V(vhi,GND)?8:0)+(V(C,GND)>0.5*V(vhi,GND)?4:0)+(V(B,GND)>0.5*V(vhi,GND)?2:0)+(V(A,GND)>0.5*V(vhi,GND)?1:0)
B0 Y0 GND V = (floor(V(addr,GND)+0.5)==0) ? 0 : V(vhi,GND)
B1 Y1 GND V = (floor(V(addr,GND)+0.5)==1) ? 0 : V(vhi,GND)
B2 Y2 GND V = (floor(V(addr,GND)+0.5)==2) ? 0 : V(vhi,GND)
B3 Y3 GND V = (floor(V(addr,GND)+0.5)==3) ? 0 : V(vhi,GND)
B4 Y4 GND V = (floor(V(addr,GND)+0.5)==4) ? 0 : V(vhi,GND)
B5 Y5 GND V = (floor(V(addr,GND)+0.5)==5) ? 0 : V(vhi,GND)
B6 Y6 GND V = (floor(V(addr,GND)+0.5)==6) ? 0 : V(vhi,GND)
B7 Y7 GND V = (floor(V(addr,GND)+0.5)==7) ? 0 : V(vhi,GND)
B8 Y8 GND V = (floor(V(addr,GND)+0.5)==8) ? 0 : V(vhi,GND)
B9 Y9 GND V = (floor(V(addr,GND)+0.5)==9) ? 0 : V(vhi,GND)
.ends HC42_SUB`,

  HC238_SUB: `.subckt HC238_SUB A0 A1 A2 E1 E2 Y0 Y1 Y2 Y3 Y4 Y5 Y6 Y7 VCC GND
* 74HC238 3-to-8 active-high decoder (E1 active-high, E2 active-low)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_en en GND V = (V(E1,GND) > 0.5*V(vhi,GND) && V(E2,GND) < 0.5*V(vhi,GND)) ? 1 : 0
B_addr addr GND V = (V(A2,GND)>0.5*V(vhi,GND)?4:0)+(V(A1,GND)>0.5*V(vhi,GND)?2:0)+(V(A0,GND)>0.5*V(vhi,GND)?1:0)
B0 Y0 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==0) ? V(vhi,GND) : 0
B1 Y1 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==1) ? V(vhi,GND) : 0
B2 Y2 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==2) ? V(vhi,GND) : 0
B3 Y3 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==3) ? V(vhi,GND) : 0
B4 Y4 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==4) ? V(vhi,GND) : 0
B5 Y5 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==5) ? V(vhi,GND) : 0
B6 Y6 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==6) ? V(vhi,GND) : 0
B7 Y7 GND V = (V(en,GND)>0.5 && floor(V(addr,GND)+0.5)==7) ? V(vhi,GND) : 0
.ends HC238_SUB`,

  HC73_SUB: `.subckt HC73_SUB CLK CLR J K Q QBAR VCC GND
* 74HC73 negedge JK flip-flop with active-low async CLR
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_d d_jk GND V = ((V(J,GND)>0.5*V(vhi,GND) && V(Q,GND)<0.5*V(vhi,GND)) || (V(K,GND)<0.5*V(vhi,GND) && V(Q,GND)>0.5*V(vhi,GND))) ? V(vhi,GND) : 0
R_d d_jk GND 1Meg
X_jk d_jk CLK vhi CLR Q QBAR vhi GND DFF_NEG_INT
.ends HC73_SUB`,

  HC76_SUB: `.subckt HC76_SUB CLK PRE CLR J K Q QBAR VCC GND
* 74HC76 negedge JK flip-flop with active-low async PRE and CLR
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_d d_jk GND V = ((V(J,GND)>0.5*V(vhi,GND) && V(Q,GND)<0.5*V(vhi,GND)) || (V(K,GND)<0.5*V(vhi,GND) && V(Q,GND)>0.5*V(vhi,GND))) ? V(vhi,GND) : 0
R_d d_jk GND 1Meg
X_jk d_jk CLK PRE CLR Q QBAR vhi GND DFF_NEG_INT
.ends HC76_SUB`,

  HC174_SUB: `.subckt HC174_SUB MR CP D0 D1 D2 D3 D4 D5 Q0 Q1 Q2 Q3 Q4 Q5 VCC GND
* 74HC174 hex rising-edge D flip-flop with async active-low MR
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
X_0 D0 CP vhi MR Q0 q0b vhi GND DFF_7474
X_1 D1 CP vhi MR Q1 q1b vhi GND DFF_7474
X_2 D2 CP vhi MR Q2 q2b vhi GND DFF_7474
X_3 D3 CP vhi MR Q3 q3b vhi GND DFF_7474
X_4 D4 CP vhi MR Q4 q4b vhi GND DFF_7474
X_5 D5 CP vhi MR Q5 q5b vhi GND DFF_7474
.ends HC174_SUB`,

  HC175_SUB: `.subckt HC175_SUB MR CP D0 D1 D2 D3 Q0 Q0B Q1 Q1B VCC GND
* 74HC175 quad rising-edge D flip-flop (models exposed Q0/Q0B/Q1/Q1B)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
R_d2 D2 GND 10Meg
R_d3 D3 GND 10Meg
X_0 D0 CP vhi MR Q0 Q0B vhi GND DFF_7474
X_1 D1 CP vhi MR Q1 Q1B vhi GND DFF_7474
.ends HC175_SUB`,

  HC273_SUB: `.subckt HC273_SUB MR CP D0 D1 D2 D3 D4 D5 D6 D7 Q0 Q1 Q2 Q3 Q4 Q5 VCC GND
* 74HC273 octal rising-edge D flip-flop (models exposed Q0-Q5 with async MR)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
R_d6 D6 GND 10Meg
R_d7 D7 GND 10Meg
X_0 D0 CP vhi MR Q0 q0b vhi GND DFF_7474
X_1 D1 CP vhi MR Q1 q1b vhi GND DFF_7474
X_2 D2 CP vhi MR Q2 q2b vhi GND DFF_7474
X_3 D3 CP vhi MR Q3 q3b vhi GND DFF_7474
X_4 D4 CP vhi MR Q4 q4b vhi GND DFF_7474
X_5 D5 CP vhi MR Q5 q5b vhi GND DFF_7474
.ends HC273_SUB`,

  HC373_SUB: `.subckt HC373_SUB OE LE D0 D1 D2 D3 D4 D5 Q0 Q1 Q2 Q3 Q4 VCC GND
* 74HC373 transparent latch (models exposed Q0-Q4; LE=1 tracks D, OE active-low 3-state)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
R_d5 D5 GND 10Meg
X_0 D0 LE q0i q0b vhi GND DLATCH_INT
X_1 D1 LE q1i q1b vhi GND DLATCH_INT
X_2 D2 LE q2i q2b vhi GND DLATCH_INT
X_3 D3 LE q3i q3b vhi GND DLATCH_INT
X_4 D4 LE q4i q4b vhi GND DLATCH_INT
B_E0 Q0 GND I = (V(OE,GND)<0.8) ? V(Q0,q0i)/10 : V(Q0,GND)/1e8
B_E1 Q1 GND I = (V(OE,GND)<0.8) ? V(Q1,q1i)/10 : V(Q1,GND)/1e8
B_E2 Q2 GND I = (V(OE,GND)<0.8) ? V(Q2,q2i)/10 : V(Q2,GND)/1e8
B_E3 Q3 GND I = (V(OE,GND)<0.8) ? V(Q3,q3i)/10 : V(Q3,GND)/1e8
B_E4 Q4 GND I = (V(OE,GND)<0.8) ? V(Q4,q4i)/10 : V(Q4,GND)/1e8
R_q0 Q0 GND 100Meg
R_q1 Q1 GND 100Meg
R_q2 Q2 GND 100Meg
R_q3 Q3 GND 100Meg
R_q4 Q4 GND 100Meg
.ends HC373_SUB`,

  HC574_SUB: `.subckt HC574_SUB OE CP D0 D1 D2 D3 D4 D5 Q0 Q1 Q2 Q3 Q4 VCC GND
* 74HC574 rising-edge octal D flip-flop (models exposed Q0-Q4; OE active-low 3-state)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
R_d5 D5 GND 10Meg
X_0 D0 CP vhi vhi q0i q0b vhi GND DFF_7474
X_1 D1 CP vhi vhi q1i q1b vhi GND DFF_7474
X_2 D2 CP vhi vhi q2i q2b vhi GND DFF_7474
X_3 D3 CP vhi vhi q3i q3b vhi GND DFF_7474
X_4 D4 CP vhi vhi q4i q4b vhi GND DFF_7474
B_E0 Q0 GND I = (V(OE,GND)<0.8) ? V(Q0,q0i)/10 : V(Q0,GND)/1e8
B_E1 Q1 GND I = (V(OE,GND)<0.8) ? V(Q1,q1i)/10 : V(Q1,GND)/1e8
B_E2 Q2 GND I = (V(OE,GND)<0.8) ? V(Q2,q2i)/10 : V(Q2,GND)/1e8
B_E3 Q3 GND I = (V(OE,GND)<0.8) ? V(Q3,q3i)/10 : V(Q3,GND)/1e8
B_E4 Q4 GND I = (V(OE,GND)<0.8) ? V(Q4,q4i)/10 : V(Q4,GND)/1e8
R_q0 Q0 GND 100Meg
R_q1 Q1 GND 100Meg
R_q2 Q2 GND 100Meg
R_q3 Q3 GND 100Meg
R_q4 Q4 GND 100Meg
.ends HC574_SUB`,

  HC93_SUB: `.subckt HC93_SUB CP0 CP1 MR1 MR2 Q0 Q1 Q2 Q3 VCC GND
* 74HC93 4-bit ripple binary counter (CP0->Q0, CP1->Q1->Q2->Q3, active-high MR1 & MR2)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_clrb clrb GND V = (V(MR1,GND) > 0.5*V(vhi,GND) && V(MR2,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_clrb clrb GND 1Meg
X_q0 q0b CP0 vhi clrb Q0 q0b vhi GND DFF_NEG_INT
X_q1 q1b CP1 vhi clrb Q1 q1b vhi GND DFF_NEG_INT
X_q2 q2b Q1  vhi clrb Q2 q2b vhi GND DFF_NEG_INT
X_q3 q3b Q2  vhi clrb Q3 q3b vhi GND DFF_NEG_INT
.ends HC93_SUB`,

  HC160_SUB: `.subckt HC160_SUB CP MR PE CEP CET D0 Q0 Q1 Q2 Q3 TC VCC GND
* 74HC160 4-bit synchronous BCD counter (0..9, async active-low MR, sync load PE, enable CEP & CET)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_en en GND V = (V(CEP,GND) > 0.5*V(vhi,GND) && V(CET,GND) > 0.5*V(vhi,GND)) ? 1 : 0
R_en en GND 1Meg
B_pe pe_n GND V = (V(PE,GND) < 0.5*V(vhi,GND)) ? 1 : 0
R_pe pe_n GND 1Meg
B_is9 is9 GND V = (V(Q3,GND) > 0.5*V(vhi,GND) && V(Q2,GND) <= 0.5*V(vhi,GND) && V(Q1,GND) <= 0.5*V(vhi,GND) && V(Q0,GND) > 0.5*V(vhi,GND)) ? 1 : 0
R_is9 is9 GND 1Meg
B_d0 d0n GND V = (V(pe_n,GND) > 0.5) ? V(D0,GND) : ((V(en,GND) > 0.5) ? ((V(Q0,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)) : V(Q0,GND))
B_d1 d1n GND V = (V(pe_n,GND) > 0.5) ? 0 : ((V(en,GND) > 0.5) ? ((V(is9,GND) > 0.5) ? 0 : (((V(Q1,GND) > 0.5*V(vhi,GND)) != (V(Q0,GND) > 0.5*V(vhi,GND))) ? V(vhi,GND) : 0)) : V(Q1,GND))
B_d2 d2n GND V = (V(pe_n,GND) > 0.5) ? 0 : ((V(en,GND) > 0.5) ? ((V(is9,GND) > 0.5) ? 0 : (((V(Q2,GND) > 0.5*V(vhi,GND)) != (V(Q0,GND) > 0.5*V(vhi,GND) && V(Q1,GND) > 0.5*V(vhi,GND))) ? V(vhi,GND) : 0)) : V(Q2,GND))
B_d3 d3n GND V = (V(pe_n,GND) > 0.5) ? 0 : ((V(en,GND) > 0.5) ? ((V(is9,GND) > 0.5) ? 0 : (((V(Q3,GND) > 0.5*V(vhi,GND)) != (V(Q0,GND) > 0.5*V(vhi,GND) && V(Q1,GND) > 0.5*V(vhi,GND) && V(Q2,GND) > 0.5*V(vhi,GND))) ? V(vhi,GND) : 0)) : V(Q3,GND))
${[0, 1, 2, 3].map((i) => `R_d${i} d${i}n GND 1Meg\nX_${i} d${i}n CP vhi MR Q${i} q${i}b vhi GND DFF_7474`).join('\n')}
B_tc TC GND V = (V(is9,GND) > 0.5 && V(CET,GND) > 0.5*V(vhi,GND)) ? V(vhi,GND) : 0
.ends HC160_SUB`,

  HC161_SUB: `.subckt HC161_SUB CP MR PE CEP CET D0 Q0 Q1 Q2 Q3 TC VCC GND
* 74HC161 4-bit synchronous binary counter (async active-low MR, sync load PE, enable CEP & CET)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_en en GND V = (V(CEP,GND) > 0.5*V(vhi,GND) && V(CET,GND) > 0.5*V(vhi,GND)) ? 1 : 0
R_en en GND 1Meg
B_pe pe_n GND V = (V(PE,GND) < 0.5*V(vhi,GND)) ? 1 : 0
R_pe pe_n GND 1Meg
B_d0 d0n GND V = (V(pe_n,GND) > 0.5) ? V(D0,GND) : ((V(en,GND) > 0.5) ? ((V(Q0,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)) : V(Q0,GND))
B_d1 d1n GND V = (V(pe_n,GND) > 0.5) ? 0 : ((V(en,GND) > 0.5) ? (((V(Q1,GND) > 0.5*V(vhi,GND)) != (V(Q0,GND) > 0.5*V(vhi,GND))) ? V(vhi,GND) : 0) : V(Q1,GND))
B_d2 d2n GND V = (V(pe_n,GND) > 0.5) ? 0 : ((V(en,GND) > 0.5) ? (((V(Q2,GND) > 0.5*V(vhi,GND)) != (V(Q0,GND) > 0.5*V(vhi,GND) && V(Q1,GND) > 0.5*V(vhi,GND))) ? V(vhi,GND) : 0) : V(Q2,GND))
B_d3 d3n GND V = (V(pe_n,GND) > 0.5) ? 0 : ((V(en,GND) > 0.5) ? (((V(Q3,GND) > 0.5*V(vhi,GND)) != (V(Q0,GND) > 0.5*V(vhi,GND) && V(Q1,GND) > 0.5*V(vhi,GND) && V(Q2,GND) > 0.5*V(vhi,GND))) ? V(vhi,GND) : 0) : V(Q3,GND))
R_d0 d0n GND 1Meg
R_d1 d1n GND 1Meg
R_d2 d2n GND 1Meg
R_d3 d3n GND 1Meg
X_0 d0n CP vhi MR Q0 q0b vhi GND DFF_7474
X_1 d1n CP vhi MR Q1 q1b vhi GND DFF_7474
X_2 d2n CP vhi MR Q2 q2b vhi GND DFF_7474
X_3 d3n CP vhi MR Q3 q3b vhi GND DFF_7474
B_tc TC GND V = (V(Q0,GND) > 0.5*V(vhi,GND) && V(Q1,GND) > 0.5*V(vhi,GND) && V(Q2,GND) > 0.5*V(vhi,GND) && V(Q3,GND) > 0.5*V(vhi,GND) && V(CET,GND) > 0.5*V(vhi,GND)) ? V(vhi,GND) : 0
.ends HC161_SUB`,

  HC163_SUB: `.subckt HC163_SUB CP SR PE CEP CET D0 Q0 Q1 Q2 Q3 TC VCC GND
* 74HC163 4-bit synchronous binary counter (sync active-low SR, sync load PE, enable CEP & CET)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_en en GND V = (V(CEP,GND) > 0.5*V(vhi,GND) && V(CET,GND) > 0.5*V(vhi,GND)) ? 1 : 0
R_en en GND 1Meg
B_sr sr_n GND V = (V(SR,GND) < 0.5*V(vhi,GND)) ? 1 : 0
R_sr sr_n GND 1Meg
B_pe pe_n GND V = (V(PE,GND) < 0.5*V(vhi,GND)) ? 1 : 0
R_pe pe_n GND 1Meg
B_d0 d0n GND V = (V(sr_n,GND) > 0.5) ? 0 : ((V(pe_n,GND) > 0.5) ? V(D0,GND) : ((V(en,GND) > 0.5) ? ((V(Q0,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)) : V(Q0,GND)))
B_d1 d1n GND V = (V(sr_n,GND) > 0.5) ? 0 : ((V(pe_n,GND) > 0.5) ? 0 : ((V(en,GND) > 0.5) ? (((V(Q1,GND) > 0.5*V(vhi,GND)) != (V(Q0,GND) > 0.5*V(vhi,GND))) ? V(vhi,GND) : 0) : V(Q1,GND)))
B_d2 d2n GND V = (V(sr_n,GND) > 0.5) ? 0 : ((V(pe_n,GND) > 0.5) ? 0 : ((V(en,GND) > 0.5) ? (((V(Q2,GND) > 0.5*V(vhi,GND)) != (V(Q0,GND) > 0.5*V(vhi,GND) && V(Q1,GND) > 0.5*V(vhi,GND))) ? V(vhi,GND) : 0) : V(Q2,GND)))
B_d3 d3n GND V = (V(sr_n,GND) > 0.5) ? 0 : ((V(pe_n,GND) > 0.5) ? 0 : ((V(en,GND) > 0.5) ? (((V(Q3,GND) > 0.5*V(vhi,GND)) != (V(Q0,GND) > 0.5*V(vhi,GND) && V(Q1,GND) > 0.5*V(vhi,GND) && V(Q2,GND) > 0.5*V(vhi,GND))) ? V(vhi,GND) : 0) : V(Q3,GND)))
R_d0 d0n GND 1Meg
R_d1 d1n GND 1Meg
R_d2 d2n GND 1Meg
R_d3 d3n GND 1Meg
X_0 d0n CP vhi vhi Q0 q0b vhi GND DFF_7474
X_1 d1n CP vhi vhi Q1 q1b vhi GND DFF_7474
X_2 d2n CP vhi vhi Q2 q2b vhi GND DFF_7474
X_3 d3n CP vhi vhi Q3 q3b vhi GND DFF_7474
B_tc TC GND V = (V(Q0,GND) > 0.5*V(vhi,GND) && V(Q1,GND) > 0.5*V(vhi,GND) && V(Q2,GND) > 0.5*V(vhi,GND) && V(Q3,GND) > 0.5*V(vhi,GND) && V(CET,GND) > 0.5*V(vhi,GND)) ? V(vhi,GND) : 0
.ends HC163_SUB`,

  HC166_SUB: `.subckt HC166_SUB CP CE PE MR DS D0 Q7 VCC GND
* 74HC166 8-bit sync parallel/serial shift register (async low MR, sync low PE loads D0 into stage 0, rising CP when CE=0)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_clk clk_eff GND V = (V(CE,GND) < 0.5*V(vhi,GND)) ? V(CP,GND) : 0
R_clk clk_eff GND 1Meg
B_pe pe_n GND V = (V(PE,GND) < 0.5*V(vhi,GND)) ? 1 : 0
R_pe pe_n GND 1Meg
B_d0n d0n GND V = (V(pe_n,GND) > 0.5) ? V(D0,GND) : V(DS,GND)
${[1, 2, 3, 4, 5, 6, 7].map((i) => `B_d${i}n d${i}n GND V = (V(pe_n,GND) > 0.5) ? 0 : V(s${i - 1},GND)`).join('\n')}
${Array.from({ length: 8 }, (_, i) => `R_d${i}n d${i}n GND 1Meg\nX_${i} d${i}n clk_eff vhi MR ${i === 7 ? 'Q7' : `s${i}`} qb${i} vhi GND DFF_7474`).join('\n')}
.ends HC166_SUB`,

  HC191_SUB: `.subckt HC191_SUB CP UD CE PL D0 Q0 Q1 Q2 Q3 TC VCC GND
* 74HC191 4-bit sync up/down binary counter (UD=0 up, UD=1 down; async low PL loads D0; enable CE=0)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_clk clk_eff GND V = (V(CE,GND) < 0.5*V(vhi,GND) && V(PL,GND) > 0.5*V(vhi,GND)) ? V(CP,GND) : 0
R_clk clk_eff GND 1Meg
B_dn dn GND V = (V(UD,GND) > 0.5*V(vhi,GND)) ? 1 : 0
R_dn dn GND 1Meg
${[0, 1, 2, 3].map((i) => `B_b${i} b${i} GND V = (V(Q${i},GND) > 0.5*V(vhi,GND)) ? 1 : 0\nR_b${i} b${i} GND 1Meg`).join('\n')}
B_d0 d0n GND V = (V(b0,GND) < 0.5) ? V(vhi,GND) : 0
B_d1 d1n GND V = ((V(dn,GND) < 0.5) ? ((V(b1,GND)>0.5) != (V(b0,GND)>0.5)) : ((V(b1,GND)>0.5) != (V(b0,GND)<0.5))) ? V(vhi,GND) : 0
B_d2 d2n GND V = ((V(dn,GND) < 0.5) ? ((V(b2,GND)>0.5) != (V(b0,GND)>0.5 && V(b1,GND)>0.5)) : ((V(b2,GND)>0.5) != (V(b0,GND)<0.5 && V(b1,GND)<0.5))) ? V(vhi,GND) : 0
B_d3 d3n GND V = ((V(dn,GND) < 0.5) ? ((V(b3,GND)>0.5) != (V(b0,GND)>0.5 && V(b1,GND)>0.5 && V(b2,GND)>0.5)) : ((V(b3,GND)>0.5) != (V(b0,GND)<0.5 && V(b1,GND)<0.5 && V(b2,GND)<0.5))) ? V(vhi,GND) : 0
${[0, 1, 2, 3].map((i) => `R_d${i} d${i}n GND 1Meg`).join('\n')}
B_pre0 p0 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(D0,GND) > 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_clr0 c0 GND V = (V(PL,GND) < 0.5*V(vhi,GND) && V(D0,GND) <= 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
B_clrhi chi GND V = (V(PL,GND) < 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_p0 p0 GND 1Meg
R_c0 c0 GND 1Meg
R_chi chi GND 1Meg
X_0 d0n clk_eff p0  c0  Q0 q0b vhi GND DFF_7474
X_1 d1n clk_eff vhi chi Q1 q1b vhi GND DFF_7474
X_2 d2n clk_eff vhi chi Q2 q2b vhi GND DFF_7474
X_3 d3n clk_eff vhi chi Q3 q3b vhi GND DFF_7474
B_tc TC GND V = ((V(dn,GND)<0.5 && V(b0,GND)>0.5 && V(b1,GND)>0.5 && V(b2,GND)>0.5 && V(b3,GND)>0.5) || (V(dn,GND)>0.5 && V(b0,GND)<0.5 && V(b1,GND)<0.5 && V(b2,GND)<0.5 && V(b3,GND)<0.5)) ? V(vhi,GND) : 0
.ends HC191_SUB`,

  HC192_SUB: buildDualClockCounter(true),

  HC299_SUB: `.subckt HC299_SUB CP MR S0 S1 OE1 OE2 Q0 Q7 VCC GND
* 74HC299 8-bit universal bidirectional shift register (S0/S1 mode, async MR, 3-state OE1/OE2 on Q0/Q7)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_m_r mr_b GND V = (V(MR,GND) < 0.5*V(vhi,GND)) ? 0 : V(vhi,GND)
R_m_r mr_b GND 1Meg
B_sr sr_on GND V = (V(S0,GND) > 0.5*V(vhi,GND) && V(S1,GND) < 0.5*V(vhi,GND)) ? 1 : 0
B_sl sl_on GND V = (V(S0,GND) < 0.5*V(vhi,GND) && V(S1,GND) > 0.5*V(vhi,GND)) ? 1 : 0
B_ld ld_on GND V = (V(S0,GND) > 0.5*V(vhi,GND) && V(S1,GND) > 0.5*V(vhi,GND)) ? 1 : 0
R_sr sr_on GND 1Meg
R_sl sl_on GND 1Meg
R_ld ld_on GND 1Meg
B_d0 d0n GND V = (V(ld_on,GND)>0.5) ? V(Q0,GND) : ((V(sr_on,GND)>0.5) ? V(Q0,GND) : ((V(sl_on,GND)>0.5) ? V(st1,GND) : V(st0,GND)))
${[1, 2, 3, 4, 5, 6].map((i) => `B_d${i} d${i}n GND V = (V(sr_on,GND)>0.5) ? V(st${i - 1},GND) : ((V(sl_on,GND)>0.5) ? V(st${i + 1},GND) : V(st${i},GND))`).join('\n')}
B_d7 d7n GND V = (V(ld_on,GND)>0.5) ? V(Q7,GND) : ((V(sr_on,GND)>0.5) ? V(st6,GND) : ((V(sl_on,GND)>0.5) ? V(Q7,GND) : V(st7,GND)))
${Array.from({ length: 8 }, (_, i) => `R_d${i} d${i}n GND 1Meg\nX_${i} d${i}n CP vhi mr_b st${i} stb${i} vhi GND DFF_7474`).join('\n')}
B_oeen oeen GND V = (V(OE1,GND) < 0.5*V(vhi,GND) && V(OE2,GND) < 0.5*V(vhi,GND) && V(ld_on,GND) < 0.5) ? 1 : 0
R_oeen oeen GND 1Meg
B_eq0 Q0 GND I = (V(oeen,GND) > 0.5 && V(sr_on,GND) < 0.5) ? V(Q0,st0)/10 : V(Q0,GND)/1e8
B_eq7 Q7 GND I = (V(oeen,GND) > 0.5 && V(sl_on,GND) < 0.5) ? V(Q7,st7)/10 : V(Q7,GND)/1e8
R_q0 Q0 GND 100Meg
R_q7 Q7 GND 100Meg
.ends HC299_SUB`,

  HC181_SUB: `.subckt HC181_SUB A0 A1 A2 A3 B0 B1 B2 B3 M F0 F1 F2 F3 AEQB VCC GND
* 74HC181 4-bit ALU model (logic mode + bitwise A==B AEQB comparator)
R_PWR VCC GND 100k
B0 F0 GND V = ((V(M,GND)>2.0) ? (V(A0,GND)*V(B0,GND)/max(V(VCC,GND),1)) : (V(A0,GND)))
B1 F1 GND V = ((V(M,GND)>2.0) ? (V(A1,GND)*V(B1,GND)/max(V(VCC,GND),1)) : (V(A1,GND)))
B2 F2 GND V = ((V(M,GND)>2.0) ? (V(A2,GND)*V(B2,GND)/max(V(VCC,GND),1)) : (V(A2,GND)))
B3 F3 GND V = ((V(M,GND)>2.0) ? (V(A3,GND)*V(B3,GND)/max(V(VCC,GND),1)) : (V(A3,GND)))
B_AEQB AEQB GND V = (((V(A0,GND)>2.0)==(V(B0,GND)>2.0)) && ((V(A1,GND)>2.0)==(V(B1,GND)>2.0)) && ((V(A2,GND)>2.0)==(V(B2,GND)>2.0)) && ((V(A3,GND)>2.0)==(V(B3,GND)>2.0))) ? V(VCC,GND) : 0
.ends HC181_SUB`,

  HC280_SUB: `.subckt HC280_SUB I0 I1 I2 I3 I4 I5 I6 I7 PEVEN PODD VCC GND
* 74HC280 parity generator (PEVEN high for even count of high inputs, PODD high for odd)
B_vhi vhi GND V = max(V(VCC,GND), 3.0)
R_vhi vhi GND 1Meg
B_sum sum GND V = (V(I0,GND)>0.5*V(vhi,GND)?1:0)+(V(I1,GND)>0.5*V(vhi,GND)?1:0)+(V(I2,GND)>0.5*V(vhi,GND)?1:0)+(V(I3,GND)>0.5*V(vhi,GND)?1:0)+(V(I4,GND)>0.5*V(vhi,GND)?1:0)+(V(I5,GND)>0.5*V(vhi,GND)?1:0)+(V(I6,GND)>0.5*V(vhi,GND)?1:0)+(V(I7,GND)>0.5*V(vhi,GND)?1:0)
B_EVEN PEVEN GND V = (floor(V(sum,GND)+0.5) - 2*floor(floor(V(sum,GND)+0.5)/2) < 0.5) ? V(vhi,GND) : 0
B_ODD PODD GND V = (floor(V(sum,GND)+0.5) - 2*floor(floor(V(sum,GND)+0.5)/2) > 0.5) ? V(vhi,GND) : 0
.ends HC280_SUB`,

  HC688_SUB: `.subckt HC688_SUB G P0 P1 Q0 Q1 PEQ VCC GND
* 74HC688 8-bit identity comparator
R_PWR VCC GND 100k
B_PEQ PEQ GND V = ((V(G,GND)<0.8 && ((V(P0,GND)>2.0)==(V(Q0,GND)>2.0)) && ((V(P1,GND)>2.0)==(V(Q1,GND)>2.0))) ? (0) : (V(VCC,GND)))
.ends HC688_SUB`,

  HC126_SUB: `.subckt HC126_SUB A OE Y VCC GND
* 74HC126 quad 3-state buffer (active-high OE)
B_OUT Y GND I = ((V(OE,GND)>2.0) ? V(Y,A)/10 : V(Y,GND)/1e8)
R_PWR VCC GND 100k
.ends HC126_SUB`,

  HC541_SUB: `.subckt HC541_SUB OE1 OE2 A0 A1 A2 A3 Y0 Y1 Y2 Y3 VCC GND
* 74HC541 octal buffer (exposes Y0-Y3; OE1 & OE2 active-low 3-state enable)
R_PWR VCC GND 100k
B0 Y0 GND I = ((V(OE1,GND)<0.8 && V(OE2,GND)<0.8) ? V(Y0,A0)/10 : V(Y0,GND)/1e8)
B1 Y1 GND I = ((V(OE1,GND)<0.8 && V(OE2,GND)<0.8) ? V(Y1,A1)/10 : V(Y1,GND)/1e8)
B2 Y2 GND I = ((V(OE1,GND)<0.8 && V(OE2,GND)<0.8) ? V(Y2,A2)/10 : V(Y2,GND)/1e8)
B3 Y3 GND I = ((V(OE1,GND)<0.8 && V(OE2,GND)<0.8) ? V(Y3,A3)/10 : V(Y3,GND)/1e8)
R0 Y0 GND 100Meg
R1 Y1 GND 100Meg
R2 Y2 GND 100Meg
R3 Y3 GND 100Meg
.ends HC541_SUB`,

  CD4001_SUB: `.subckt CD4001_SUB A B Y VDD VSS
* CD4001 CMOS quad 2-input NOR gate
B_OUT Y VSS V = ((V(A,VSS)<0.3*V(VDD,VSS) && V(B,VSS)<0.3*V(VDD,VSS)) ? (V(VDD,VSS)) : (0))
R_PWR VDD VSS 100k
.ends CD4001_SUB`,

  CD4011_SUB: `.subckt CD4011_SUB A B Y VDD VSS
* CD4011 CMOS quad 2-input NAND gate
B_OUT Y VSS V = ((V(A,VSS)>0.7*V(VDD,VSS) && V(B,VSS)>0.7*V(VDD,VSS)) ? (0) : (V(VDD,VSS)))
R_PWR VDD VSS 100k
.ends CD4011_SUB`,

  CD4012_SUB: `.subckt CD4012_SUB A B C D Y VDD VSS
* CD4012 CMOS dual 4-input NAND gate
B_OUT Y VSS V = ((V(A,VSS)>0.7*V(VDD,VSS) && V(B,VSS)>0.7*V(VDD,VSS) && V(C,VSS)>0.7*V(VDD,VSS) && V(D,VSS)>0.7*V(VDD,VSS)) ? (0) : (V(VDD,VSS)))
R_PWR VDD VSS 100k
.ends CD4012_SUB`,

  CD4023_SUB: `.subckt CD4023_SUB A B C Y VDD VSS
* CD4023 CMOS triple 3-input NAND gate
B_OUT Y VSS V = ((V(A,VSS)>0.7*V(VDD,VSS) && V(B,VSS)>0.7*V(VDD,VSS) && V(C,VSS)>0.7*V(VDD,VSS)) ? (0) : (V(VDD,VSS)))
R_PWR VDD VSS 100k
.ends CD4023_SUB`,

  CD4027_SUB: `.subckt CD4027_SUB J CLK K SET RST Q QBAR VDD VSS
* CD4027 CMOS rising-edge JK flip-flop (active-high async SET/RST)
B_vhi vhi VSS V = max(V(VDD,VSS), 3.0)
R_vhi vhi VSS 1Meg
B_d d_jk VSS V = ((V(J,VSS)>0.5*V(vhi,VSS) && V(Q,VSS)<0.5*V(vhi,VSS)) || (V(K,VSS)<0.5*V(vhi,VSS) && V(Q,VSS)>0.5*V(vhi,VSS))) ? V(vhi,VSS) : 0
R_d d_jk VSS 1Meg
B_preb preb VSS V = (V(SET,VSS)>0.5*V(vhi,VSS)) ? 0 : V(vhi,VSS)
R_preb preb VSS 1Meg
B_clrb clrb VSS V = (V(RST,VSS)>0.5*V(vhi,VSS) && V(SET,VSS)<=0.5*V(vhi,VSS)) ? 0 : V(vhi,VSS)
R_clrb clrb VSS 1Meg
X_jk d_jk CLK preb clrb Q QBAR vhi VSS DFF_7474
.ends CD4027_SUB`,

  CD4028_SUB: `.subckt CD4028_SUB A B C D Y0 Y1 Y2 Y3 Y4 Y5 Y6 Y7 Y8 Y9 VDD VSS
* CD4028 CMOS BCD-to-decimal active-high decoder (all 10 outputs Y0-Y9)
B_vhi vhi VSS V = max(V(VDD,VSS), 3.0)
R_vhi vhi VSS 1Meg
B_addr addr VSS V = (V(D,VSS)>0.5*V(vhi,VSS)?8:0)+(V(C,VSS)>0.5*V(vhi,VSS)?4:0)+(V(B,VSS)>0.5*V(vhi,VSS)?2:0)+(V(A,VSS)>0.5*V(vhi,VSS)?1:0)
B0 Y0 VSS V = (floor(V(addr,VSS)+0.5)==0) ? V(vhi,VSS) : 0
B1 Y1 VSS V = (floor(V(addr,VSS)+0.5)==1) ? V(vhi,VSS) : 0
B2 Y2 VSS V = (floor(V(addr,VSS)+0.5)==2) ? V(vhi,VSS) : 0
B3 Y3 VSS V = (floor(V(addr,VSS)+0.5)==3) ? V(vhi,VSS) : 0
B4 Y4 VSS V = (floor(V(addr,VSS)+0.5)==4) ? V(vhi,VSS) : 0
B5 Y5 VSS V = (floor(V(addr,VSS)+0.5)==5) ? V(vhi,VSS) : 0
B6 Y6 VSS V = (floor(V(addr,VSS)+0.5)==6) ? V(vhi,VSS) : 0
B7 Y7 VSS V = (floor(V(addr,VSS)+0.5)==7) ? V(vhi,VSS) : 0
B8 Y8 VSS V = (floor(V(addr,VSS)+0.5)==8) ? V(vhi,VSS) : 0
B9 Y9 VSS V = (floor(V(addr,VSS)+0.5)==9) ? V(vhi,VSS) : 0
.ends CD4028_SUB`,

  ADC0804_SUB: `* ADC0804 8-Bit SAR ADC Model
.subckt ADC0804_SUB cs rd wr clk vinp vinm vref db7 db6 db5 db4 db3 db2 db1 db0 vcc gnd
R_in vinp vinm 10Meg
E_diff diff 0 vinp vinm 1.0
B_d7 db7 gnd V = (V(diff) >= 2.5) ? 5 : 0
B_d6 db6 gnd V = (((V(diff)) - (2.5) * floor((V(diff)) / (2.5))) >= 1.25) ? 5 : 0
B_d5 db5 gnd V = (((V(diff)) - (1.25) * floor((V(diff)) / (1.25))) >= 0.625) ? 5 : 0
B_d4 db4 gnd V = (((V(diff)) - (0.625) * floor((V(diff)) / (0.625))) >= 0.312) ? 5 : 0
B_d3 db3 gnd V = (((V(diff)) - (0.312) * floor((V(diff)) / (0.312))) >= 0.156) ? 5 : 0
B_d2 db2 gnd V = (((V(diff)) - (0.156) * floor((V(diff)) / (0.156))) >= 0.078) ? 5 : 0
B_d1 db1 gnd V = (((V(diff)) - (0.078) * floor((V(diff)) / (0.078))) >= 0.039) ? 5 : 0
B_d0 db0 gnd V = (((V(diff)) - (0.039) * floor((V(diff)) / (0.039))) >= 0.019) ? 5 : 0
R_cs cs gnd 1Meg
R_rd rd gnd 1Meg
R_wr wr gnd 1Meg
R_clk clk gnd 1Meg
R_ref vref gnd 100k
R_pwr vcc gnd 10Meg
.ends ADC0804_SUB`,

  ADC0808_SUB: `* ADC0808 8-Channel 8-Bit ADC Model
.subckt ADC0808_SUB in0 in1 in2 in3 ale start oe eoc db7 db6 db5 db4 db3 db2 db1 db0 vcc gnd
R_in0 in0 gnd 10Meg
R_in1 in1 gnd 10Meg
R_in2 in2 gnd 10Meg
R_in3 in3 gnd 10Meg
B_eoc eoc gnd V = 5.0
B_d7 db7 gnd V = (V(in0) >= 2.5) ? 5 : 0
B_d6 db6 gnd V = (((V(in0)) - (2.5) * floor((V(in0)) / (2.5))) >= 1.25) ? 5 : 0
B_d5 db5 gnd V = (((V(in0)) - (1.25) * floor((V(in0)) / (1.25))) >= 0.625) ? 5 : 0
B_d4 db4 gnd V = (((V(in0)) - (0.625) * floor((V(in0)) / (0.625))) >= 0.312) ? 5 : 0
B_d3 db3 gnd V = (((V(in0)) - (0.312) * floor((V(in0)) / (0.312))) >= 0.156) ? 5 : 0
B_d2 db2 gnd V = (((V(in0)) - (0.156) * floor((V(in0)) / (0.156))) >= 0.078) ? 5 : 0
B_d1 db1 gnd V = (((V(in0)) - (0.078) * floor((V(in0)) / (0.078))) >= 0.039) ? 5 : 0
B_d0 db0 gnd V = (((V(in0)) - (0.039) * floor((V(in0)) / (0.039))) >= 0.019) ? 5 : 0
R_ale ale gnd 1Meg
R_start start gnd 1Meg
R_oe oe gnd 1Meg
R_pwr vcc gnd 10Meg
.ends ADC0808_SUB`,

  ADS1015_SUB: `* ADS1015 12-Bit I2C ADC Model
.subckt ADS1015_SUB a0 a1 a2 a3 addr sda scl alrt vdd gnd
R_a0 a0 gnd 10Meg
R_a1 a1 gnd 10Meg
R_a2 a2 gnd 10Meg
R_a3 a3 gnd 10Meg
R_addr addr gnd 1Meg
R_sda sda gnd 100k
R_scl scl gnd 100k
B_alrt alrt gnd V = 5.0
R_pwr vdd gnd 10Meg
.ends ADS1015_SUB`,

  MCP3204_SUB: `* MCP3204 4-Channel 12-Bit SPI ADC Model
.subckt MCP3204_SUB ch0 ch1 ch2 ch3 vref cs din dout clk vdd vss
R_ch0 ch0 vss 10Meg
R_ch1 ch1 vss 10Meg
R_ch2 ch2 vss 10Meg
R_ch3 ch3 vss 10Meg
R_ref vref vss 100k
R_cs cs vss 1Meg
R_din din vss 1Meg
R_clk clk vss 1Meg
B_dout dout vss V = (V(cs) < 1.0) ? ((V(ch0) > 1.0) ? 5.0 : 0.0) : 0.0
R_pwr vdd vss 10Meg
.ends MCP3204_SUB`,

  MAX127_SUB: `* MAX127 12-Bit I2C ADC Model
.subckt MAX127_SUB ch0 ch1 ch2 ch3 vref sda scl vdd gnd
R_ch0 ch0 gnd 10Meg
R_ch1 ch1 gnd 10Meg
R_ch2 ch2 gnd 10Meg
R_ch3 ch3 gnd 10Meg
R_ref vref gnd 100k
R_sda sda gnd 100k
R_scl scl gnd 100k
R_pwr vdd gnd 10Meg
.ends MAX127_SUB`,

  LTC1864_SUB: `* LTC1864 16-Bit SPI ADC Model
.subckt LTC1864_SUB vinp vinm vref conv sck sdo vcc gnd
R_in vinp vinm 10Meg
R_ref vref gnd 100k
R_conv conv gnd 1Meg
R_sck sck gnd 1Meg
B_sdo sdo gnd V = (V(vinp) > V(vinm)) ? 5.0 : 0.0
R_pwr vcc gnd 10Meg
.ends LTC1864_SUB`,

  MCP4822_SUB: `* MCP4822 Dual 12-Bit SPI DAC Model
.subckt MCP4822_SUB cs sck sdi ldac vouta voutb vdd vss
R_cs cs vss 1Meg
R_sck sck vss 1Meg
R_sdi sdi vss 1Meg
R_ldac ldac vss 1Meg
B_outa vouta vss V = 2.048
B_outb voutb vss V = 2.048
R_pwr vdd vss 10Meg
.ends MCP4822_SUB`,

  MCP4921_SUB: `* MCP4921 12-Bit SPI DAC Model
.subckt MCP4921_SUB cs sck sdi ldac vref vout vdd vss
R_cs cs vss 1Meg
R_sck sck vss 1Meg
R_sdi sdi vss 1Meg
R_ldac ldac vss 1Meg
R_ref vref vss 100k
B_out vout vss V = 0.5 * V(vref)
R_pwr vdd vss 10Meg
.ends MCP4921_SUB`,

  DAC0800_SUB: `* DAC0800 8-Bit DAC Model
.subckt DAC0800_SUB d7 d6 d5 d4 d3 d2 d1 d0 iout ioutb vrefp vrefm vcc vee
R_d7 d7 0 1Meg
R_d6 d6 0 1Meg
R_d5 d5 0 1Meg
R_d4 d4 0 1Meg
R_d3 d3 0 1Meg
R_d2 d2 0 1Meg
R_d1 d1 0 1Meg
R_d0 d0 0 1Meg
R_ref vrefp vrefm 10k
B_iout iout 0 I = 0.002 * (V(d7)/5.0 * 0.5 + V(d6)/5.0 * 0.25 + 0.1)
B_ioutb ioutb 0 I = 0.002 * (1.0 - (V(d7)/5.0 * 0.5 + V(d6)/5.0 * 0.25 + 0.1))
R_pwr vcc vee 10Meg
.ends DAC0800_SUB`,

  PCF8591_SUB: `* PCF8591 ADC/DAC I2C Model
.subckt PCF8591_SUB ain0 ain1 ain2 ain3 aout sda scl osc vdd vss
R_ain0 ain0 vss 10Meg
R_ain1 ain1 vss 10Meg
R_ain2 ain2 vss 10Meg
R_ain3 ain3 vss 10Meg
B_aout aout vss V = 2.5
R_sda sda vss 100k
R_scl scl vss 100k
R_osc osc vss 1Meg
R_pwr vdd vss 10Meg
.ends PCF8591_SUB`,

  MAX1487_SUB: `* MAX1487 Half-Duplex RS-485 Model
.subckt MAX1487_SUB ro re de di a b vcc gnd
R_re re gnd 1Meg
R_de de gnd 1Meg
R_di di gnd 1Meg
B_diff a b V = (V(de) > 2.0) ? ((V(di) > 2.0) ? 3.3 : -3.3) : 0.0
B_ro ro gnd V = (V(re) < 0.8) ? ((V(a) > V(b)) ? 5.0 : 0.0) : 0.0
R_pwr vcc gnd 10Meg
.ends MAX1487_SUB`,

  SN75176_SUB: `* SN75176 RS-485 Transceiver Model
.subckt SN75176_SUB r re de d a b vcc gnd
R_re re gnd 1Meg
R_de de gnd 1Meg
R_d d gnd 1Meg
B_diff a b V = (V(de) > 2.0) ? ((V(d) > 2.0) ? 3.3 : -3.3) : 0.0
B_r r gnd V = (V(re) < 0.8) ? ((V(a) > V(b)) ? 5.0 : 0.0) : 0.0
R_pwr vcc gnd 10Meg
.ends SN75176_SUB`,

  MAX3232_SUB: `* MAX3232 Dual RS-232 Transceiver Model
.subckt MAX3232_SUB t1in r1out t2in r2out c1p c1m t1out r1in t2out r2in c2p c2m vp vm vcc gnd
R_t1in t1in gnd 1Meg
R_t2in t2in gnd 1Meg
B_t1out t1out gnd V = (V(t1in) > 2.0) ? -6.0 : 6.0
B_t2out t2out gnd V = (V(t2in) > 2.0) ? -6.0 : 6.0
B_r1out r1out gnd V = (V(r1in) < 0.0) ? 5.0 : 0.0
B_r2out r2out gnd V = (V(r2in) < 0.0) ? 5.0 : 0.0
R_c1 c1p c1m 1Meg
R_c2 c2p c2m 1Meg
B_vp vp gnd V = 6.0
B_vm vm gnd V = -6.0
R_pwr vcc gnd 10Meg
.ends MAX3232_SUB`,

  MCP2515_SUB: `* MCP2515 CAN Controller SPI Model
.subckt MCP2515_SUB cs si sck osc1 osc2 so int txcan rxcan vdd vss
R_cs cs vss 1Meg
R_si si vss 1Meg
R_sck sck vss 1Meg
R_osc osc1 osc2 1Meg
B_so so vss V = (V(cs) < 1.0) ? ((V(si) > 2.0) ? 5.0 : 0.0) : 0.0
B_int int vss V = 5.0
B_txcan txcan vss V = (V(si) > 2.0) ? 5.0 : 0.0
R_rxcan rxcan vss 1Meg
R_pwr vdd vss 10Meg
.ends MCP2515_SUB`,

  TJA1050_SUB: `* TJA1050 High-Speed CAN Transceiver Model
.subckt TJA1050_SUB txd rxd s canh canl vref vcc gnd
R_txd txd gnd 1Meg
R_s s gnd 1Meg
B_canh canh gnd V = (V(txd) < 0.8) ? 3.5 : 2.5
B_canl canl gnd V = (V(txd) < 0.8) ? 1.5 : 2.5
B_rxd rxd gnd V = (V(canh) - V(canl) > 0.9) ? 0.0 : 5.0
B_vref vref gnd V = 2.5
R_pwr vcc gnd 10Meg
.ends TJA1050_SUB`,

  CH340G_SUB: `* CH340G USB to Serial Bridge Model
.subckt CH340G_SUB udp udm xi xo txd rxd dtr rts cts vcc gnd
R_udp udp gnd 1Meg
R_udm udm gnd 1Meg
R_xi xi xo 1Meg
B_txd txd gnd V = 5.0
R_rxd rxd gnd 1Meg
B_dtr dtr gnd V = 5.0
B_rts rts gnd V = 5.0
R_cts cts gnd 1Meg
R_pwr vcc gnd 10Meg
.ends CH340G_SUB`,

  FT232RL_SUB: `* FT232RL USB to Serial UART Model
.subckt FT232RL_SUB usbdm usbdp cbus0 cbus1 txd rxd rts cts dtr dsr vcc gnd
R_dm usbdm gnd 1Meg
R_dp usbdp gnd 1Meg
B_cb0 cbus0 gnd V = 0.0
B_cb1 cbus1 gnd V = 0.0
B_txd txd gnd V = 5.0
R_rxd rxd gnd 1Meg
B_rts rts gnd V = 5.0
R_cts cts gnd 1Meg
B_dtr dtr gnd V = 5.0
R_dsr dsr gnd 1Meg
R_pwr vcc gnd 10Meg
.ends FT232RL_SUB`,

  CP2102_SUB: `* CP2102 USB to UART Bridge Model
.subckt CP2102_SUB dp dm susp txd rxd rts cts dtr vdd gnd
R_dp dp gnd 1Meg
R_dm dm gnd 1Meg
B_susp susp gnd V = 0.0
B_txd txd gnd V = 3.3
R_rxd rxd gnd 1Meg
B_rts rts gnd V = 3.3
R_cts cts gnd 1Meg
B_dtr dtr gnd V = 3.3
R_pwr vdd gnd 10Meg
.ends CP2102_SUB`,

  TXB0108_SUB: `* TXB0108 8-Bit Level Translator Model
.subckt TXB0108_SUB oe a1 a2 a3 a4 a5 a6 a7 a8 b1 b2 b3 b4 b5 b6 b7 b8 vcca vccb gnd
R_oe oe gnd 1Meg
B_b1 b1 gnd V = (V(oe) > 1.0) ? (V(a1)/3.3 * 5.0) : 0.0
B_b2 b2 gnd V = (V(oe) > 1.0) ? (V(a2)/3.3 * 5.0) : 0.0
B_b3 b3 gnd V = (V(oe) > 1.0) ? (V(a3)/3.3 * 5.0) : 0.0
B_b4 b4 gnd V = (V(oe) > 1.0) ? (V(a4)/3.3 * 5.0) : 0.0
B_b5 b5 gnd V = (V(oe) > 1.0) ? (V(a5)/3.3 * 5.0) : 0.0
B_b6 b6 gnd V = (V(oe) > 1.0) ? (V(a6)/3.3 * 5.0) : 0.0
B_b7 b7 gnd V = (V(oe) > 1.0) ? (V(a7)/3.3 * 5.0) : 0.0
B_b8 b8 gnd V = (V(oe) > 1.0) ? (V(a8)/3.3 * 5.0) : 0.0
R_pa vcca gnd 10Meg
R_pb vccb gnd 10Meg
.ends TXB0108_SUB`,

  PCA9306_SUB: `* PCA9306 Dual I2C Level Translator Model
.subckt PCA9306_SUB scl1 sda1 vref1 scl2 sda2 vref2 en gnd
R_en en gnd 1Meg
R_scl1 scl1 scl2 10
R_sda1 sda1 sda2 10
R_vr1 vref1 gnd 100k
R_vr2 vref2 gnd 100k
.ends PCA9306_SUB`,

  TM1637_SUB: `* TM1637 LED Display Driver Model
.subckt TM1637_SUB clk dio s1 s2 s3 s4 s5 s6 s7 s8 g1 g2 g3 g4 vcc gnd
R_clk clk gnd 1Meg
R_dio dio gnd 1Meg
B_g1 g1 gnd V = 0.0
B_g2 g2 gnd V = 0.0
B_g3 g3 gnd V = 0.0
B_g4 g4 gnd V = 0.0
B_s1 s1 gnd V = 5.0
B_s2 s2 gnd V = 5.0
B_s3 s3 gnd V = 5.0
B_s4 s4 gnd V = 5.0
B_s5 s5 gnd V = 5.0
B_s6 s6 gnd V = 5.0
B_s7 s7 gnd V = 5.0
B_s8 s8 gnd V = 5.0
R_pwr vcc gnd 10Meg
.ends TM1637_SUB`,

  HT16K33_SUB: `* HT16K33 LED Driver Model
.subckt HT16K33_SUB scl sda a0 a1 a2 r0 r1 r2 r3 c0 c1 c2 c3 vdd vss
R_scl scl vss 100k
R_sda sda vss 100k
R_a0 a0 vss 1Meg
R_a1 a1 vss 1Meg
R_a2 a2 vss 1Meg
B_c0 c0 vss V = 5.0
B_c1 c1 vss V = 5.0
B_c2 c2 vss V = 5.0
B_c3 c3 vss V = 5.0
B_r0 r0 vss V = 0.0
B_r1 r1 vss V = 0.0
B_r2 r2 vss V = 0.0
B_r3 r3 vss V = 0.0
R_pwr vdd vss 10Meg
.ends HT16K33_SUB`,

  PCF8575_SUB: `* PCF8575 16-Bit I2C Expander Model
.subckt PCF8575_SUB sda scl int a0 a1 a2 p0 p1 p2 p3 p4 p5 p6 p7 p10 p11 vdd vss
R_sda sda vss 100k
R_scl scl vss 100k
B_int int vss V = 5.0
R_a0 a0 vss 1Meg
R_a1 a1 vss 1Meg
R_a2 a2 vss 1Meg
B_p0 p0 vss V = 5.0
B_p1 p1 vss V = 5.0
B_p2 p2 vss V = 5.0
B_p3 p3 vss V = 5.0
B_p4 p4 vss V = 5.0
B_p5 p5 vss V = 5.0
B_p6 p6 vss V = 5.0
B_p7 p7 vss V = 5.0
B_p10 p10 vss V = 5.0
B_p11 p11 vss V = 5.0
R_pwr vdd vss 10Meg
.ends PCF8575_SUB`,

  MCP23017_SUB: `* MCP23017 16-Bit I2C Expander Model
.subckt MCP23017_SUB sda scl inta intb reset a0 a1 a2 gpa0 gpa1 gpa2 gpa3 gpb0 gpb1 gpb2 gpb3 vdd vss
R_sda sda vss 100k
R_scl scl vss 100k
B_inta inta vss V = 5.0
B_intb intb vss V = 5.0
R_rst reset vss 1Meg
R_a0 a0 vss 1Meg
R_a1 a1 vss 1Meg
R_a2 a2 vss 1Meg
B_a0 gpa0 vss V = 5.0
B_a1 gpa1 vss V = 5.0
B_a2 gpa2 vss V = 5.0
B_a3 gpa3 vss V = 5.0
B_b0 gpb0 vss V = 5.0
B_b1 gpb1 vss V = 5.0
B_b2 gpb2 vss V = 5.0
B_b3 gpb3 vss V = 5.0
R_pwr vdd vss 10Meg
.ends MCP23017_SUB`,

  MCP23008_SUB: `* MCP23008 8-Bit I2C Expander Model
.subckt MCP23008_SUB scl sda a0 a1 a2 gp0 gp1 gp2 gp3 int vdd vss
R_scl scl vss 100k
R_sda sda vss 100k
R_a0 a0 vss 1Meg
R_a1 a1 vss 1Meg
R_a2 a2 vss 1Meg
B_g0 gp0 vss V = 5.0
B_g1 gp1 vss V = 5.0
B_g2 gp2 vss V = 5.0
B_g3 gp3 vss V = 5.0
B_int int vss V = 5.0
R_pwr vdd vss 10Meg
.ends MCP23008_SUB`,

  LM336_SUB: `* LM336 2.5V Precision Reference Diode Model
.subckt LM336_SUB cathode anode adj
D1 anode cathode D_REF_2V5
.model D_REF_2V5 D(Is=1e-14 Bv=2.49 Ibv=1m Rs=0.5)
R_adj adj cathode 100k
.ends LM336_SUB`,

  AD584_SUB: `* AD584 Precision Multi-Voltage Reference Model
.subckt AD584_SUB vin strobe vout bg gnd
R_in vin gnd 1Meg
R_st strobe gnd 1Meg
B_out vout gnd V = (V(vin,gnd) < 2.5) ? 0 : min(max(V(vin,gnd) - 1.5, 0), 10.0)
B_bg bg gnd V = min(max(V(vin,gnd) - 1.2, 0), 1.215)
.ends AD584_SUB`,

  REF192_SUB: `* REF192 Precision 2.5V Voltage Reference Model
.subckt REF192_SUB vin sleep vout temp gnd
R_in vin gnd 1Meg
R_sl sleep gnd 1Meg
B_out vout gnd V = min(max(V(vin,gnd) - 0.3, 0), 2.5)
B_tmp temp gnd V = (V(vin,gnd) < 1.5) ? 0 : 0.6
.ends REF192_SUB`,

  MAX6126_SUB: `* MAX6126 Ultra-High Precision 2.048V Reference Model
.subckt MAX6126_SUB in trim out nr gnd
R_in in gnd 1Meg
R_tr trim gnd 1Meg
R_nr nr gnd 1Meg
B_out out gnd V = min(max(V(in,gnd) - 0.2, 0), 2.048)
.ends MAX6126_SUB`,

  AD736_SUB: `* AD736 True RMS-to-DC Converter Model
.subckt AD736_SUB vin cav fb vout com vp vn
R_in vin com 1Meg
R_cav cav com 1Meg
R_fb fb vout 1k
B_rms vout com V = sqrt((V(vin,com))*(V(vin,com)))
R_pwr vp vn 10Meg
.ends AD736_SUB`,

  L6203_SUB: `* L6203 DMOS Full Bridge Driver Model
.subckt L6203_SUB en in1 in2 out1 out2 sense vs gnd
R_in1 in1 gnd 1Meg
R_in2 in2 gnd 1Meg
R_en en gnd 1Meg
B_out1 out1 sense V = (V(en) > 2.0) ? ((V(in1) > 2.0) ? V(vs,sense) : 0.0) : 0.0
B_out2 out2 sense V = (V(en) > 2.0) ? ((V(in2) > 2.0) ? V(vs,sense) : 0.0) : 0.0
R_sns sense gnd 0.1
R_pwr vs gnd 10Meg
.ends L6203_SUB`,

  ULN2803_SUB: `* ULN2803 8-Channel Darlington Driver Model
.subckt ULN2803_SUB in1 in2 in3 in4 in5 in6 in7 in8 out1 out2 out3 out4 out5 out6 out7 out8 com gnd
B_o1 out1 gnd I = (V(in1) > 1.4) ? 0.2 : 0.0
B_o2 out2 gnd I = (V(in2) > 1.4) ? 0.2 : 0.0
B_o3 out3 gnd I = (V(in3) > 1.4) ? 0.2 : 0.0
B_o4 out4 gnd I = (V(in4) > 1.4) ? 0.2 : 0.0
B_o5 out5 gnd I = (V(in5) > 1.4) ? 0.2 : 0.0
B_o6 out6 gnd I = (V(in6) > 1.4) ? 0.2 : 0.0
B_o7 out7 gnd I = (V(in7) > 1.4) ? 0.2 : 0.0
B_o8 out8 gnd I = (V(in8) > 1.4) ? 0.2 : 0.0
R_i1 in1 gnd 2.7k
R_i2 in2 gnd 2.7k
R_i3 in3 gnd 2.7k
R_i4 in4 gnd 2.7k
R_i5 in5 gnd 2.7k
R_i6 in6 gnd 2.7k
R_i7 in7 gnd 2.7k
R_i8 in8 gnd 2.7k
R_com com gnd 10Meg
.ends ULN2803_SUB`,

  BTS7960_SUB: `* BTS7960 43A Motor Driver Model
.subckt BTS7960_SUB inPin inh isPin outPin vs gnd
R_in inPin gnd 1Meg
R_inh inh gnd 1Meg
B_out outPin gnd V = (V(inh) > 2.0) ? ((V(inPin) > 2.0) ? V(vs) : 0.0) : 0.0
B_is isPin gnd V = 0.005 * V(vs)
R_pwr vs gnd 10Meg
.ends BTS7960_SUB`,

  A4988_SUB: `* A4988 Stepper Motor Driver Model
.subckt A4988_SUB step dir en ms1 ms2 o1a o1b o2a o2b vmot gnd
R_step step gnd 1Meg
R_dir dir gnd 1Meg
R_en en gnd 1Meg
R_ms1 ms1 gnd 1Meg
R_ms2 ms2 gnd 1Meg
B_o1a o1a gnd V = (V(en) < 0.8) ? (0.5 * V(vmot)) : 0.0
B_o1b o1b gnd V = (V(en) < 0.8) ? (0.2 * V(vmot)) : 0.0
B_o2a o2a gnd V = (V(en) < 0.8) ? (0.5 * V(vmot)) : 0.0
B_o2b o2b gnd V = (V(en) < 0.8) ? (0.2 * V(vmot)) : 0.0
R_pwr vmot gnd 10Meg
.ends A4988_SUB`,

  DRV8825_SUB: `* DRV8825 Stepper Motor Driver Model
.subckt DRV8825_SUB step dir en m0 m1 a1 a2 b1 b2 vmot gnd
R_step step gnd 1Meg
R_dir dir gnd 1Meg
R_en en gnd 1Meg
R_m0 m0 gnd 1Meg
R_m1 m1 gnd 1Meg
B_a1 a1 gnd V = (V(en) < 0.8) ? (0.5 * V(vmot)) : 0.0
B_a2 a2 gnd V = (V(en) < 0.8) ? (0.2 * V(vmot)) : 0.0
B_b1 b1 gnd V = (V(en) < 0.8) ? (0.5 * V(vmot)) : 0.0
B_b2 b2 gnd V = (V(en) < 0.8) ? (0.2 * V(vmot)) : 0.0
R_pwr vmot gnd 10Meg
.ends DRV8825_SUB`,

  DRV8833_SUB: `* DRV8833 Dual H-Bridge Driver Model
.subckt DRV8833_SUB in1 in2 in3 in4 out1 out2 out3 out4 slp vm gnd
R_in1 in1 gnd 1Meg
R_in2 in2 gnd 1Meg
R_in3 in3 gnd 1Meg
R_in4 in4 gnd 1Meg
R_slp slp gnd 1Meg
B_out1 out1 gnd V = (V(slp) > 1.5) ? ((V(in1) > 1.5) ? V(vm) : 0.0) : 0.0
B_out2 out2 gnd V = (V(slp) > 1.5) ? ((V(in2) > 1.5) ? V(vm) : 0.0) : 0.0
B_out3 out3 gnd V = (V(slp) > 1.5) ? ((V(in3) > 1.5) ? V(vm) : 0.0) : 0.0
B_out4 out4 gnd V = (V(slp) > 1.5) ? ((V(in4) > 1.5) ? V(vm) : 0.0) : 0.0
R_pwr vm gnd 10Meg
.ends DRV8833_SUB`,

  TB6612FNG_SUB: `* TB6612FNG Dual DC Motor Driver Model
.subckt TB6612FNG_SUB pwma ain1 ain2 pwmb bin1 bin2 stby ao1 ao2 bo1 bo2 vm vcc gnd
R_pa pwma gnd 1Meg
R_a1 ain1 gnd 1Meg
R_a2 ain2 gnd 1Meg
R_pb pwmb gnd 1Meg
R_b1 bin1 gnd 1Meg
R_b2 bin2 gnd 1Meg
R_stby stby gnd 1Meg
B_ao1 ao1 gnd V = (V(stby) > 1.5) ? ((V(ain1) > 1.5) ? (V(pwma)/5.0 * V(vm)) : 0.0) : 0.0
B_ao2 ao2 gnd V = (V(stby) > 1.5) ? ((V(ain2) > 1.5) ? (V(pwma)/5.0 * V(vm)) : 0.0) : 0.0
B_bo1 bo1 gnd V = (V(stby) > 1.5) ? ((V(bin1) > 1.5) ? (V(pwmb)/5.0 * V(vm)) : 0.0) : 0.0
B_bo2 bo2 gnd V = (V(stby) > 1.5) ? ((V(bin2) > 1.5) ? (V(pwmb)/5.0 * V(vm)) : 0.0) : 0.0
R_vm vm gnd 10Meg
R_vcc vcc gnd 10Meg
.ends TB6612FNG_SUB`,

  MAX31855_SUB: `* MAX31855 Thermocouple Converter Model
.subckt MAX31855_SUB tp tn sck cs so vcc gnd
R_tc tp tn 10Meg
R_sck sck gnd 1Meg
R_cs cs gnd 1Meg
B_so so gnd V = (V(cs) < 0.8) ? 3.3 : 0.0
R_pwr vcc gnd 10Meg
.ends MAX31855_SUB`,

  DHT11_SUB: `* DHT11 Temperature & Humidity Sensor Model
.subckt DHT11_SUB data vcc gnd
R_pull data vcc 10k
B_data data gnd I = 0.0001
R_pwr vcc gnd 10Meg
.ends DHT11_SUB`,

  DHT22_SUB: `* DHT22 Temperature & Humidity Sensor Model
.subckt DHT22_SUB data vcc gnd
R_pull data vcc 10k
B_data data gnd I = 0.0001
R_pwr vcc gnd 10Meg
.ends DHT22_SUB`,

  BME280_SUB: `* BME280 Sensor Model
.subckt BME280_SUB scl sda csb sdo vin gnd
R_scl scl gnd 100k
R_sda sda gnd 100k
R_csb csb gnd 100k
B_sdo sdo gnd V = 3.3
R_pwr vin gnd 10Meg
.ends BME280_SUB`,

  BME680_SUB: `* BME680 Environmental Sensor Model
.subckt BME680_SUB scl sda cs sdo vin gnd
R_scl scl gnd 100k
R_sda sda gnd 100k
R_cs cs gnd 100k
B_sdo sdo gnd V = 3.3
R_pwr vin gnd 10Meg
.ends BME680_SUB`,

  HCSR04_SUB: `* HC-SR04 Ultrasonic Distance Sensor Model
.subckt HCSR04_SUB vcc trig echo gnd
R_trig trig gnd 1Meg
B_echo echo gnd V = (V(trig) > 2.0) ? 5.0 : 0.0
R_pwr vcc gnd 10Meg
.ends HCSR04_SUB`,

  PIR_SUB: `* HC-SR501 PIR Sensor Model
.subckt PIR_SUB outPin vcc gnd
B_out outPin gnd V = 3.3
R_pwr vcc gnd 10Meg
.ends PIR_SUB`,

  MQ2_SUB: `* MQ-2 Gas Sensor Model
.subckt MQ2_SUB aout dout vcc gnd
B_ao aout gnd V = 0.3 * V(vcc)
B_do dout gnd V = (V(aout) > 1.5) ? 5.0 : 0.0
R_pwr vcc gnd 10Meg
.ends MQ2_SUB`,

  MQ3_SUB: `* MQ-3 Alcohol Sensor Model
.subckt MQ3_SUB aout dout vcc gnd
B_ao aout gnd V = 0.25 * V(vcc)
B_do dout gnd V = (V(aout) > 1.5) ? 5.0 : 0.0
R_pwr vcc gnd 10Meg
.ends MQ3_SUB`,

  MQ7_SUB: `* MQ-7 CO Sensor Model
.subckt MQ7_SUB aout dout vcc gnd
B_ao aout gnd V = 0.2 * V(vcc)
B_do dout gnd V = (V(aout) > 1.5) ? 5.0 : 0.0
R_pwr vcc gnd 10Meg
.ends MQ7_SUB`,

  TSL2561_SUB: `* TSL2561 Ambient Light Sensor Model
.subckt TSL2561_SUB scl sda addr intPin vcc gnd
R_scl scl gnd 100k
R_sda sda gnd 100k
R_addr addr gnd 100k
B_int intPin gnd V = 3.3
R_pwr vcc gnd 10Meg
.ends TSL2561_SUB`,

  MAX30102_SUB: `* MAX30102 Pulse Oximeter Model
.subckt MAX30102_SUB scl sda intPin vin gnd
R_scl scl gnd 100k
R_sda sda gnd 100k
B_int intPin gnd V = 3.3
R_pwr vin gnd 10Meg
.ends MAX30102_SUB`,

  ADXL345_SUB: `* ADXL345 3-Axis Accelerometer Model
.subckt ADXL345_SUB cs int1 int2 sdo sda scl vcc gnd
R_cs cs gnd 100k
B_int1 int1 gnd V = 0.0
B_int2 int2 gnd V = 0.0
B_sdo sdo gnd V = 3.3
R_sda sda gnd 100k
R_scl scl gnd 100k
R_pwr vcc gnd 10Meg
.ends ADXL345_SUB`,

  TCS34725_SUB: `* TCS34725 RGB Color Sensor Model
.subckt TCS34725_SUB scl sda led intPin vin gnd
R_scl scl gnd 100k
R_sda sda gnd 100k
R_led led gnd 100k
B_int intPin gnd V = 3.3
R_pwr vin gnd 10Meg
.ends TCS34725_SUB`,

  MLX90614_SUB: `* MLX90614 IR Thermometer Model
.subckt MLX90614_SUB scl sda vin gnd
R_scl scl gnd 100k
R_sda sda gnd 100k
R_pwr vin gnd 10Meg
.ends MLX90614_SUB`,

  VL53L0X_SUB: `* VL53L0X Time of Flight Sensor Model
.subckt VL53L0X_SUB scl sda xshut gpio1 vin gnd
R_scl scl gnd 100k
R_sda sda gnd 100k
R_xsh xshut gnd 100k
B_gp gpio1 gnd V = 2.8
R_pwr vin gnd 10Meg
.ends VL53L0X_SUB`,

  SOIL_SUB: `* Soil Moisture Sensor Model
.subckt SOIL_SUB aout vcc gnd
B_ao aout gnd V = 0.45 * V(vcc)
R_pwr vcc gnd 10Meg
.ends SOIL_SUB`,

  KY038_SUB: `* KY-038 Sound Sensor Model
.subckt KY038_SUB aout dout vcc gnd
B_ao aout gnd V = 0.5 * V(vcc)
B_do dout gnd V = 0.0
R_pwr vcc gnd 10Meg
.ends KY038_SUB`,

  REED_SUB: `* Reed Switch Model
.subckt REED_SUB a b
R_contact a b 0.05
.ends REED_SUB`,

  PIEZO_SUB: `* Piezo Transducer Model
.subckt PIEZO_SUB pos neg
C_piezo pos neg 15n
R_piezo pos neg 10Meg
.ends PIEZO_SUB`,

  ENCODER_SUB: `* Rotary Encoder Model
.subckt ENCODER_SUB clk dt sw vcc gnd
R_clk clk vcc 10k
R_dt dt vcc 10k
R_sw sw vcc 10k
R_pwr vcc gnd 10Meg
.ends ENCODER_SUB`,

  TC4420_SUB: `* TC4420 6A MOSFET Driver Model
.subckt TC4420_SUB inPin outPin vdd gnd
R_in inPin gnd 1Meg
B_out outPin gnd V = (V(inPin) > 2.0) ? V(vdd) : 0.0
R_pwr vdd gnd 10Meg
.ends TC4420_SUB`,

  TC4427_SUB: `* TC4427 Dual 1.5A Driver Model
.subckt TC4427_SUB ina inb outa outb vdd gnd
R_ina ina gnd 1Meg
R_inb inb gnd 1Meg
B_oa outa gnd V = (V(ina) > 2.0) ? V(vdd) : 0.0
B_ob outb gnd V = (V(inb) > 2.0) ? V(vdd) : 0.0
R_pwr vdd gnd 10Meg
.ends TC4427_SUB`,

  CD4049_SUB: `* CD4049 Hex Inverter Model
.subckt CD4049_SUB a1 y1 a2 y2 a3 y3 a4 y4 a5 y5 a6 y6 vdd vss
R_a1 a1 vss 1Meg
R_a2 a2 vss 1Meg
R_a3 a3 vss 1Meg
R_a4 a4 vss 1Meg
R_a5 a5 vss 1Meg
R_a6 a6 vss 1Meg
B_y1 y1 vss V = (V(a1) > 2.5) ? 0.0 : V(vdd)
B_y2 y2 vss V = (V(a2) > 2.5) ? 0.0 : V(vdd)
B_y3 y3 vss V = (V(a3) > 2.5) ? 0.0 : V(vdd)
B_y4 y4 vss V = (V(a4) > 2.5) ? 0.0 : V(vdd)
B_y5 y5 vss V = (V(a5) > 2.5) ? 0.0 : V(vdd)
B_y6 y6 vss V = (V(a6) > 2.5) ? 0.0 : V(vdd)
R_pwr vdd vss 10Meg
.ends CD4049_SUB`,

  CD4050_SUB: `* CD4050 Hex Buffer Model
.subckt CD4050_SUB a1 y1 a2 y2 a3 y3 a4 y4 a5 y5 a6 y6 vdd vss
R_a1 a1 vss 1Meg
R_a2 a2 vss 1Meg
R_a3 a3 vss 1Meg
R_a4 a4 vss 1Meg
R_a5 a5 vss 1Meg
R_a6 a6 vss 1Meg
B_y1 y1 vss V = (V(a1) > 2.5) ? V(vdd) : 0.0
B_y2 y2 vss V = (V(a2) > 2.5) ? V(vdd) : 0.0
B_y3 y3 vss V = (V(a3) > 2.5) ? V(vdd) : 0.0
B_y4 y4 vss V = (V(a4) > 2.5) ? V(vdd) : 0.0
B_y5 y5 vss V = (V(a5) > 2.5) ? V(vdd) : 0.0
B_y6 y6 vss V = (V(a6) > 2.5) ? V(vdd) : 0.0
R_pwr vdd vss 10Meg
.ends CD4050_SUB`,

  CD4052_SUB: `* CD4052 Dual 4:1 Bilateral Analog Mux Model
.subckt CD4052_SUB a b inh comx comy x0 x1 x2 x3 y0 y1 y2 y3 vdd vss
B_ch ch vss V = (V(b,vss)>2.5)*2 + (V(a,vss)>2.5)
B_x0 comx x0 I = V(comx,x0) / ((V(inh,vss)<1.5 && floor(V(ch,vss)+0.5)==0) ? 120 : 1e8)
B_x1 comx x1 I = V(comx,x1) / ((V(inh,vss)<1.5 && floor(V(ch,vss)+0.5)==1) ? 120 : 1e8)
B_x2 comx x2 I = V(comx,x2) / ((V(inh,vss)<1.5 && floor(V(ch,vss)+0.5)==2) ? 120 : 1e8)
B_x3 comx x3 I = V(comx,x3) / ((V(inh,vss)<1.5 && floor(V(ch,vss)+0.5)==3) ? 120 : 1e8)
B_y0 comy y0 I = V(comy,y0) / ((V(inh,vss)<1.5 && floor(V(ch,vss)+0.5)==0) ? 120 : 1e8)
B_y1 comy y1 I = V(comy,y1) / ((V(inh,vss)<1.5 && floor(V(ch,vss)+0.5)==1) ? 120 : 1e8)
B_y2 comy y2 I = V(comy,y2) / ((V(inh,vss)<1.5 && floor(V(ch,vss)+0.5)==2) ? 120 : 1e8)
B_y3 comy y3 I = V(comy,y3) / ((V(inh,vss)<1.5 && floor(V(ch,vss)+0.5)==3) ? 120 : 1e8)
R_a a vss 1Meg
R_b b vss 1Meg
R_inh inh vss 1Meg
R_cx comx vss 100Meg
R_cy comy vss 100Meg
R_x0 x0 vss 100Meg
R_x1 x1 vss 100Meg
R_x2 x2 vss 100Meg
R_x3 x3 vss 100Meg
R_y0 y0 vss 100Meg
R_y1 y1 vss 100Meg
R_y2 y2 vss 100Meg
R_y3 y3 vss 100Meg
R_pwr vdd vss 100k
.ends CD4052_SUB`,

  CD4053_SUB: `* CD4053 Triple 2:1 Bilateral Analog Mux Model
.subckt CD4053_SUB a b c inh x x0 x1 y y0 y1 vdd vss
B_x0 x x0 I = V(x,x0) / ((V(inh,vss)<1.5 && V(a,vss)<1.5) ? 120 : 1e8)
B_x1 x x1 I = V(x,x1) / ((V(inh,vss)<1.5 && V(a,vss)>=1.5) ? 120 : 1e8)
B_y0 y y0 I = V(y,y0) / ((V(inh,vss)<1.5 && V(b,vss)<1.5) ? 120 : 1e8)
B_y1 y y1 I = V(y,y1) / ((V(inh,vss)<1.5 && V(b,vss)>=1.5) ? 120 : 1e8)
R_a a vss 1Meg
R_b b vss 1Meg
R_c c vss 1Meg
R_inh inh vss 1Meg
R_x x vss 100Meg
R_y y vss 100Meg
R_x0 x0 vss 100Meg
R_x1 x1 vss 100Meg
R_y0 y0 vss 100Meg
R_y1 y1 vss 100Meg
R_pwr vdd vss 100k
.ends CD4053_SUB`,

  CD4070_SUB: `* CD4070 Quad XOR Model
.subckt CD4070_SUB a1 b1 y1 a2 b2 y2 vdd vss
R_a1 a1 vss 1Meg
R_b1 b1 vss 1Meg
R_a2 a2 vss 1Meg
R_b2 b2 vss 1Meg
B_y1 y1 vss V = ((V(a1,vss) > 2.5) != (V(b1,vss) > 2.5)) ? V(vdd,vss) : 0.0
B_y2 y2 vss V = ((V(a2,vss) > 2.5) != (V(b2,vss) > 2.5)) ? V(vdd,vss) : 0.0
R_pwr vdd vss 10Meg
.ends CD4070_SUB`,

  CD4071_SUB: `* CD4071 Quad OR Model
.subckt CD4071_SUB a1 b1 y1 a2 b2 y2 vdd vss
R_a1 a1 vss 1Meg
R_b1 b1 vss 1Meg
R_a2 a2 vss 1Meg
R_b2 b2 vss 1Meg
B_y1 y1 vss V = ((V(a1,vss) > 2.5) || (V(b1,vss) > 2.5)) ? V(vdd,vss) : 0.0
B_y2 y2 vss V = ((V(a2,vss) > 2.5) || (V(b2,vss) > 2.5)) ? V(vdd,vss) : 0.0
R_pwr vdd vss 10Meg
.ends CD4071_SUB`,

  CD4073_SUB: `* CD4073 Triple 3-Input AND Model
.subckt CD4073_SUB a1 b1 c1 y1 a2 b2 c2 y2 vdd vss
R_a1 a1 vss 1Meg
R_b1 b1 vss 1Meg
R_c1 c1 vss 1Meg
R_a2 a2 vss 1Meg
R_b2 b2 vss 1Meg
R_c2 c2 vss 1Meg
B_y1 y1 vss V = ((V(a1,vss) > 2.5) && (V(b1,vss) > 2.5) && (V(c1,vss) > 2.5)) ? V(vdd,vss) : 0.0
B_y2 y2 vss V = ((V(a2,vss) > 2.5) && (V(b2,vss) > 2.5) && (V(c2,vss) > 2.5)) ? V(vdd,vss) : 0.0
R_pwr vdd vss 10Meg
.ends CD4073_SUB`,

  CD4077_SUB: `* CD4077 Quad XNOR Model
.subckt CD4077_SUB a1 b1 y1 a2 b2 y2 vdd vss
R_a1 a1 vss 1Meg
R_b1 b1 vss 1Meg
R_a2 a2 vss 1Meg
R_b2 b2 vss 1Meg
B_y1 y1 vss V = ((V(a1,vss) > 2.5) == (V(b1,vss) > 2.5)) ? V(vdd,vss) : 0.0
B_y2 y2 vss V = ((V(a2,vss) > 2.5) == (V(b2,vss) > 2.5)) ? V(vdd,vss) : 0.0
R_pwr vdd vss 10Meg
.ends CD4077_SUB`,

  CD4081_SUB: `* CD4081 Quad AND Model
.subckt CD4081_SUB a1 b1 y1 a2 b2 y2 vdd vss
R_a1 a1 vss 1Meg
R_b1 b1 vss 1Meg
R_a2 a2 vss 1Meg
R_b2 b2 vss 1Meg
B_y1 y1 vss V = ((V(a1,vss) > 2.5) && (V(b1,vss) > 2.5)) ? V(vdd,vss) : 0.0
B_y2 y2 vss V = ((V(a2,vss) > 2.5) && (V(b2,vss) > 2.5)) ? V(vdd,vss) : 0.0
R_pwr vdd vss 10Meg
.ends CD4081_SUB`,

  CD4093_SUB: `* CD4093 Quad NAND Schmitt Trigger Model
.subckt CD4093_SUB a1 b1 y1 a2 b2 y2 vdd vss
R_a1 a1 vss 1Meg
R_b1 b1 vss 1Meg
R_a2 a2 vss 1Meg
R_b2 b2 vss 1Meg
B_y1 y1 vss V = ((V(a1,vss) > 2.7) && (V(b1,vss) > 2.7)) ? 0.0 : V(vdd,vss)
B_y2 y2 vss V = ((V(a2,vss) > 2.7) && (V(b2,vss) > 2.7)) ? 0.0 : V(vdd,vss)
R_pwr vdd vss 10Meg
.ends CD4093_SUB`,

  D1N4007_SUB: `* 1N4007 Diode Model (Vishay/ON Semi full AC/transient parameters)
.subckt D1N4007_SUB a k
D1 a k D1N4007_MOD
.model D1N4007_MOD D(IS=7.027n RS=0.034 N=1.80 BV=1000 IBV=10u CJO=26.5p VJ=0.7 M=0.333 TT=4.32u)
.ends D1N4007_SUB`,

  D1N5819_SUB: `* 1N5819 Schottky Diode Model (ON Semi 40V 1A Schottky)
.subckt D1N5819_SUB a k
D1 a k D1N5819_MOD
.model D1N5819_MOD D(IS=11.5u RS=0.08 N=1.02 BV=40 IBV=1m CJO=110p VJ=0.45 M=0.40 EG=0.69)
.ends D1N5819_SUB`,

  D1N5822_SUB: `* 1N5822 3A Schottky Diode Model
.subckt D1N5822_SUB a k
D1 a k D1N5822_MOD
.model D1N5822_MOD D(Is=50u Rs=0.02 N=1.05 Bv=40 Ibv=2m CJO=250p VJ=0.45 M=0.40 EG=0.69)
.ends D1N5822_SUB`,

  D1N5408_SUB: `* 1N5408 3A Power Diode Model
.subckt D1N5408_SUB a k
D1 a k D1N5408_MOD
.model D1N5408_MOD D(Is=12n Rs=0.015 N=1.7 Bv=1000 Ibv=0.1m CJO=50p TT=5u)
.ends D1N5408_SUB`,

  D1N4733A_SUB: `* 1N4733A 5.1V Zener Model
.subckt D1N4733A_SUB a k
D1 a k D1N4733A_MOD
.model D1N4733A_MOD D(Is=1e-14 Bv=5.1 Ibv=1m Rs=1.5 CJO=140p)
.ends D1N4733A_SUB`,

  D1N4742A_SUB: `* 1N4742A 12V Zener Model
.subckt D1N4742A_SUB a k
D1 a k D1N4742A_MOD
.model D1N4742A_MOD D(Is=1e-14 Bv=12.0 Ibv=1m Rs=2.5 CJO=70p)
.ends D1N4742A_SUB`,

  DBZX55C3V3_SUB: `* BZX55C3V3 3.3V 500mW Zener Model (Philips/Vishay)
.subckt DBZX55C3V3_SUB a k
D1 a k DBZX55C3V3_MOD
.model DBZX55C3V3_MOD D(IS=100f RS=8.0 N=1.2 CJO=250p VJ=0.75 M=0.33 BV=3.3 IBV=5m)
.ends DBZX55C3V3_SUB`,

  DBZX55C4V7_SUB: `* BZX55C4V7 4.7V 500mW Zener Model (Philips/Vishay)
.subckt DBZX55C4V7_SUB a k
D1 a k DBZX55C4V7_MOD
.model DBZX55C4V7_MOD D(IS=100f RS=5.0 N=1.2 CJO=180p VJ=0.75 M=0.33 BV=4.7 IBV=5m)
.ends DBZX55C4V7_SUB`,

  DBZX55C5V1_SUB: `* BZX55C5V1 5.1V 500mW Zener Model (Philips/Vishay)
.subckt DBZX55C5V1_SUB a k
D1 a k DBZX55C5V1_MOD
.model DBZX55C5V1_MOD D(IS=10f RS=2.0 N=1.2 CJO=140p VJ=0.75 M=0.33 BV=5.1 IBV=5m)
.ends DBZX55C5V1_SUB`,

  DBZX55C6V8_SUB: `* BZX55C6V8 6.8V 500mW Zener Model (Philips/Vishay)
.subckt DBZX55C6V8_SUB a k
D1 a k DBZX55C6V8_MOD
.model DBZX55C6V8_MOD D(IS=10f RS=1.5 N=1.15 CJO=110p VJ=0.75 M=0.33 BV=6.8 IBV=5m)
.ends DBZX55C6V8_SUB`,

  DBZX55C9V1_SUB: `* BZX55C9V1 9.1V 500mW Zener Model (Philips/Vishay)
.subckt DBZX55C9V1_SUB a k
D1 a k DBZX55C9V1_MOD
.model DBZX55C9V1_MOD D(IS=10f RS=2.0 N=1.15 CJO=85p VJ=0.75 M=0.33 BV=9.1 IBV=5m)
.ends DBZX55C9V1_SUB`,

  DBZX55C12_SUB: `* BZX55C12 12V 500mW Zener Model (Philips/Vishay)
.subckt DBZX55C12_SUB a k
D1 a k DBZX55C12_MOD
.model DBZX55C12_MOD D(IS=10f RS=3.0 N=1.15 CJO=65p VJ=0.75 M=0.33 BV=12.0 IBV=5m)
.ends DBZX55C12_SUB`,

  BJT_2N2222A_SUB: `.subckt BJT_2N2222A_SUB b c e
Q1 c b e Q2N2222A
.model Q2N2222A NPN(IS=14.34f XTI=3 EG=1.11 VAF=74.03 BF=255.9 NE=1.307 ISE=14.34f IKF=0.2847 XTB=1.5 BR=6.092 NC=2 RC=1 CJC=7.306p MJC=0.3416 VJC=0.75 FC=0.5 CJE=22.01p MJE=0.377 VJE=0.75 TR=46.91n TF=411.1p ITF=0.6 VTF=1.7 XTF=3 RB=10)
.ends BJT_2N2222A_SUB`,

  BJT_2N2907A_SUB: `.subckt BJT_2N2907A_SUB b c e
Q1 c b e Q2N2907A
.model Q2N2907A PNP(IS=650.6e-18 BF=231.7 VAF=115.7 IKF=1.079 BR=3.563 CJC=14.7p CJE=19.82p TF=603.7p TR=111.3n RB=10 RC=0.715)
.ends BJT_2N2907A_SUB`,

  BJT_2N3904_SUB: `.subckt BJT_2N3904_SUB b c e
Q1 c b e Q2N3904
.model Q2N3904 NPN(IS=6.734f XTI=3 EG=1.11 VAF=74.03 BF=416.4 NE=1.259 IKF=66.78m XTB=1.5 BR=0.7371 NC=2 RC=1 CJC=3.638p MJC=0.3085 VJC=0.75 FC=0.5 CJE=4.493p MJE=0.2593 VJE=0.75 TR=239.5n TF=301.2p ITF=0.4 VTF=4 XTF=2 RB=10)
.ends BJT_2N3904_SUB`,

  BJT_2N3906_SUB: `.subckt BJT_2N3906_SUB b c e
Q1 c b e Q2N3906
.model Q2N3906 PNP(IS=1.41f XTI=3 EG=1.11 VAF=18.7 BF=180.7 NE=1.5 IKF=80m XTB=1.5 BR=4.977 NC=2 RC=2.5 CJC=9.728p MJC=0.5776 VJC=0.75 FC=0.5 CJE=8.063p MJE=0.3677 VJE=0.75 TR=33.42n TF=179.3p ITF=0.4 VTF=4 XTF=6 RB=10)
.ends BJT_2N3906_SUB`,

  BJT_BC547_SUB: `.subckt BJT_BC547_SUB b c e
Q1 c b e QBC547
.model QBC547 NPN(IS=20f VAF=50 BF=350 NE=1.3 ISE=9.72f IKF=80m BR=10 NC=2 VAR=10 RB=280 RE=1 RC=40 TR=300n CJE=12p VJE=0.48 MJE=0.5 CJC=6p VJC=0.7 MJC=0.33 TF=500p)
.ends BJT_BC547_SUB`,

  BJT_BC557_SUB: `.subckt BJT_BC557_SUB b c e
Q1 c b e QBC557
.model QBC557 PNP(IS=2.06e-14 BF=270 VAF=45)
.ends BJT_BC557_SUB`,

  BJT_BD139_SUB: `.subckt BJT_BD139_SUB b c e
Q1 c b e QBD139
.model QBD139 NPN(IS=2.3e-13 BF=115 VAF=80 RC=0.15)
.ends BJT_BD139_SUB`,

  BJT_BD140_SUB: `.subckt BJT_BD140_SUB b c e
Q1 c b e QBD140
.model QBD140 PNP(IS=2.3e-13 BF=115 VAF=80 RC=0.15)
.ends BJT_BD140_SUB`,

  BJT_2N3055_SUB: `.subckt BJT_2N3055_SUB b c e
Q1 c b e Q2N3055
.model Q2N3055 NPN(IS=9.74e-13 BF=73 VAF=50 IKF=2.5 RC=0.05)
.ends BJT_2N3055_SUB`,

  BJT_TIP31C_SUB: `.subckt BJT_TIP31C_SUB b c e
Q1 c b e QTIP31C
.model QTIP31C NPN(IS=1e-12 BF=65 VAF=60 IKF=1.2 RC=0.08)
.ends BJT_TIP31C_SUB`,

  BJT_TIP32C_SUB: `.subckt BJT_TIP32C_SUB b c e
Q1 c b e QTIP32C
.model QTIP32C PNP(IS=1e-12 BF=65 VAF=60 IKF=1.2 RC=0.08)
.ends BJT_TIP32C_SUB`,

  BJT_TIP122_SUB: `.subckt BJT_TIP122_SUB b c e
Q1 c b b_mid QTIP122_DRV
Q2 c b_mid e QTIP122_OUT
R_be1 b b_mid 8k
R_be2 b_mid e 120
.model QTIP122_DRV NPN(IS=1e-14 BF=40 VAF=80)
.model QTIP122_OUT NPN(IS=1e-14 BF=40 VAF=80 RC=0.05)
.ends BJT_TIP122_SUB`,

  BJT_TIP127_SUB: `.subckt BJT_TIP127_SUB b c e
Q1 c b b_mid QTIP127_DRV
Q2 c b_mid e QTIP127_OUT
R_be1 b b_mid 8k
R_be2 b_mid e 120
.model QTIP127_DRV PNP(IS=1e-14 BF=40 VAF=80)
.model QTIP127_OUT PNP(IS=1e-14 BF=40 VAF=80 RC=0.05)
.ends BJT_TIP127_SUB`,


  // ==========================================
  // BATCH 18 SUBCIRCUITS
  // ==========================================
  MCU_ATTINY85_SUB: `* ATtiny85 Microcontroller Model
.subckt MCU_ATTINY85_SUB pb5 pb3 pb4 gnd pb0 pb1 pb2 vcc
R_supply vcc gnd 100k
C_bypass vcc gnd 100n
R_pb5 pb5 vcc 50k
R_pb3 pb3 gnd 10Meg
R_pb4 pb4 gnd 10Meg
R_pb0 pb0 gnd 10Meg
R_pb1 pb1 gnd 10Meg
R_pb2 pb2 gnd 10Meg
.ends MCU_ATTINY85_SUB`,

  MCU_PIC16F84A_SUB: `* PIC16F84A Microcontroller Model
.subckt MCU_PIC16F84A_SUB ra2 ra3 ra4 mclr vss rb0 rb1 rb2 rb3 rb4 rb5 rb6 rb7 vdd osc1 osc2 ra0 ra1
R_sup vdd vss 100k
C_sup vdd vss 100n
R_mclr mclr vdd 50k
R_ra0 ra0 vss 10Meg
R_ra1 ra1 vss 10Meg
R_ra2 ra2 vss 10Meg
R_ra3 ra3 vss 10Meg
R_ra4 ra4 vss 10Meg
R_rb0 rb0 vss 10Meg
R_rb1 rb1 vss 10Meg
R_rb2 rb2 vss 10Meg
R_rb3 rb3 vss 10Meg
R_rb4 rb4 vss 10Meg
R_rb5 rb5 vss 10Meg
R_rb6 rb6 vss 10Meg
R_rb7 rb7 vss 10Meg
.ends MCU_PIC16F84A_SUB`,

  MCU_PIC16F877A_SUB: `* PIC16F877A Microcontroller Model
.subckt MCU_PIC16F877A_SUB mclr ra0 ra1 ra2 ra3 vss vdd osc1 osc2 rb0 rb1 rb2 rb3 rc0 rc1 rc2
R_sup vdd vss 100k
C_sup vdd vss 100n
R_mclr mclr vdd 50k
R_ra0 ra0 vss 10Meg
R_ra1 ra1 vss 10Meg
R_ra2 ra2 vss 10Meg
R_ra3 ra3 vss 10Meg
R_rb0 rb0 vss 10Meg
R_rb1 rb1 vss 10Meg
R_rb2 rb2 vss 10Meg
R_rb3 rb3 vss 10Meg
R_rc0 rc0 vss 10Meg
R_rc1 rc1 vss 10Meg
R_rc2 rc2 vss 10Meg
.ends MCU_PIC16F877A_SUB`,

  MCU_STM32F103_SUB: `* STM32F103C8T6 ARM Cortex-M3 Board Model
.subckt MCU_STM32F103_SUB v33 gnd vbat nrst pa0 pa1 pa2 pa3 pc13 pb11 pb10 pb1 pb0 pa10 pa9 pa8
R_sup v33 gnd 80k
C_sup v33 gnd 100n
R_rst nrst v33 40k
R_bat vbat gnd 10Meg
R_pa0 pa0 gnd 10Meg
R_pa1 pa1 gnd 10Meg
R_pa2 pa2 gnd 10Meg
R_pa3 pa3 gnd 10Meg
R_pc13 pc13 gnd 10Meg
R_pb11 pb11 gnd 10Meg
R_pb10 pb10 gnd 10Meg
R_pb1 pb1 gnd 10Meg
R_pb0 pb0 gnd 10Meg
R_pa10 pa10 gnd 10Meg
R_pa9 pa9 gnd 10Meg
R_pa8 pa8 gnd 10Meg
.ends MCU_STM32F103_SUB`,

  MCU_ESP32_WROOM_SUB: `* ESP32-WROOM-32 Wi-Fi / BLE Module Model
.subckt MCU_ESP32_WROOM_SUB v33 en vp vn io34 io35 io32 io33 txd0 gnd io13 io12 io14 io27 io26 io25
R_sup v33 gnd 50k
C_sup v33 gnd 1u
R_en en v33 10k
R_vp vp gnd 10Meg
R_vn vn gnd 10Meg
R_34 io34 gnd 10Meg
R_35 io35 gnd 10Meg
R_32 io32 gnd 10Meg
R_33 io33 gnd 10Meg
R_tx txd0 gnd 10Meg
R_13 io13 gnd 10Meg
R_12 io12 gnd 10Meg
R_14 io14 gnd 10Meg
R_27 io27 gnd 10Meg
R_26 io26 gnd 10Meg
R_25 io25 gnd 10Meg
.ends MCU_ESP32_WROOM_SUB`,

  MCU_RPI_PICO_SUB: `* Raspberry Pi Pico RP2040 Board Model
.subckt MCU_RPI_PICO_SUB gp0 gp1 gnd1 gp2 gp3 gp4 gp5 gnd2 run gp15 gp14 vbus vsys gnd3 v33_en v33
R_gnd1 gnd1 0 0.001
R_gnd2 gnd2 0 0.001
R_gnd3 gnd3 0 0.001
R_sup v33 0 60k
C_sup v33 0 100n
R_vsys vsys v33 10
R_vbus vbus vsys 0.5
R_run run v33 10k
R_gp0 gp0 0 10Meg
R_gp1 gp1 0 10Meg
R_gp2 gp2 0 10Meg
R_gp3 gp3 0 10Meg
R_gp4 gp4 0 10Meg
R_gp5 gp5 0 10Meg
R_gp14 gp14 0 10Meg
R_gp15 gp15 0 10Meg
.ends MCU_RPI_PICO_SUB`,

  OPTO_6N137_SUB: `* 6N137 High-Speed Optocoupler Model
.subckt OPTO_6N137_SUB nc1 a k nc4 gnd vo ve vcc
V_led a a_i DC 0
D_in a_i k D_OPTO
.model D_OPTO D(Is=1e-14 Rs=5 N=1.5)
B_gate ctrl gnd V = (I(V_led) > 0.5m && V(ve,gnd) > 1.5) ? 1 : 0
R_ctrl ctrl gnd 1Meg
B_out vo gnd I = V(ctrl,gnd) * (V(vo,gnd) / 25)
R_leak vo vcc 1Meg
R_sup vcc gnd 50k
R_ve ve vcc 100k
R_nc1 nc1 gnd 100Meg
R_nc4 nc4 gnd 100Meg
.ends OPTO_6N137_SUB`,

  OPTO_MOC3021_SUB: `* MOC3021 Random-Phase Triac Driver Optocoupler Model
.subckt OPTO_MOC3021_SUB a k nc3 mt1 nc5 mt2
D_in a k D_MOC
.model D_MOC D(Is=1e-14 Rs=10 N=1.6)
B_triac mt2 mt1 I = (V(a,k) > 1.1) ? V(mt2,mt1)/10 : V(mt2,mt1)/100Meg
R_leak mt2 mt1 10Meg
.ends OPTO_MOC3021_SUB`,

  OPTO_MOC3041_SUB: `* MOC3041 Zero-Crossing Triac Driver Optocoupler Model
.subckt OPTO_MOC3041_SUB a k nc3 mt1 nc5 mt2
D_in a k D_MOC
.model D_MOC D(Is=1e-14 Rs=10 N=1.6)
B_triac mt2 mt1 I = (V(a,k) > 1.1) ? V(mt2,mt1)/10 : V(mt2,mt1)/100Meg
R_leak mt2 mt1 10Meg
.ends OPTO_MOC3041_SUB`,

  OPTO_4N25_SUB: `* 4N25 General Purpose Optocoupler Model
.subckt OPTO_4N25_SUB a k nc e c b
V_led a a_i DC 0
D_led a_i k D_4N
.model D_4N D(Is=1e-14 Rs=2 N=1.4)
B_ib e b I = 0.5 * max(0, I(V_led) - 0.1m)
R_be b e 100k
R_nc nc 0 100Meg
Q1 c b e NPN_4N
.model NPN_4N NPN(Bf=100 Is=1e-14)
.ends OPTO_4N25_SUB`,

  DISP_ILI9341_SUB: `* ILI9341 2.8in TFT LCD Display Module Model
.subckt DISP_ILI9341_SUB vcc gnd cs rst dc mosi sck led miso
R_pwr vcc gnd 10k
C_pwr vcc gnd 100n
R_cs cs vcc 50k
R_rst rst vcc 50k
R_dc dc gnd 10Meg
R_mosi mosi gnd 10Meg
R_sck sck gnd 10Meg
R_led led gnd 100
R_miso miso gnd 10Meg
.ends DISP_ILI9341_SUB`,

  DISP_ST7789_SUB: `* ST7789 1.3in IPS LCD Display Module Model
.subckt DISP_ST7789_SUB gnd vcc scl sda res dc blk
R_pwr vcc gnd 12k
C_pwr vcc gnd 100n
R_scl scl gnd 10Meg
R_sda sda gnd 10Meg
R_res res vcc 50k
R_dc dc gnd 10Meg
R_blk blk gnd 200
.ends DISP_ST7789_SUB`,

  DISP_SSD1306_SUB: `* SSD1306 128x64 OLED Display Module Model
.subckt DISP_SSD1306_SUB gnd vcc scl sda
R_pwr vcc gnd 5k
C_pwr vcc gnd 100n
R_scl scl vcc 10k
R_sda sda vcc 10k
.ends DISP_SSD1306_SUB`,

  DISP_NOKIA5110_SUB: `* Nokia 5110 / PCD8544 Graphic LCD Display Model
.subckt DISP_NOKIA5110_SUB rst ce dc din clk vcc light gnd
R_pwr vcc gnd 20k
C_pwr vcc gnd 100n
R_rst rst vcc 50k
R_ce ce vcc 50k
R_dc dc gnd 10Meg
R_din din gnd 10Meg
R_clk clk gnd 10Meg
R_light light gnd 150
.ends DISP_NOKIA5110_SUB`,

  DISP_LCD1602_I2C_SUB: `* LCD1602 Character Display with I2C Backpack Model
.subckt DISP_LCD1602_I2C_SUB gnd vcc sda scl
R_pwr vcc gnd 2k
C_pwr vcc gnd 100n
R_sda sda vcc 4.7k
R_scl scl vcc 4.7k
.ends DISP_LCD1602_I2C_SUB`,

  DISP_LCD2004_I2C_SUB: `* LCD2004 Character Display with I2C Backpack Model
.subckt DISP_LCD2004_I2C_SUB gnd vcc sda scl
R_pwr vcc gnd 1.5k
C_pwr vcc gnd 100n
R_sda sda vcc 4.7k
R_scl scl vcc 4.7k
.ends DISP_LCD2004_I2C_SUB`,

  OPAMP_NE5534A_SUB: buildOpampGmcSubckt({
    name: 'OPAMP_NE5534A_SUB',
    comment: 'NE5534A Low Noise Audio Op-Amp GM-C Model',
    ports: 'bal1 inm inp vm bal2 out vp comp',
    vcc: 'vp', vee: 'vm', dropHi: 1.2, rin: '100k', rout: 10,
    channels: [{ idx: 1, inp: 'inp', inn: 'inm', out: 'out' }],
    extraLines: ['R_bal1 bal1 vm 1Meg', 'R_bal2 bal2 vm 1Meg', 'R_comp comp out 1Meg'],
  }),

  OPAMP_OPA134_SUB: buildOpampGmcSubckt({
    name: 'OPAMP_OPA134_SUB',
    comment: 'OPA134 SoundPlus Audio Op-Amp GM-C Model',
    ports: 'nc1 inm inp vm nc5 out vp nc8',
    vcc: 'vp', vee: 'vm', dropHi: 1.5, rout: 10,
    channels: [{ idx: 1, inp: 'inp', inn: 'inm', out: 'out' }],
    extraLines: ['R_nc1 nc1 vm 100Meg', 'R_nc5 nc5 vm 100Meg', 'R_nc8 nc8 vm 100Meg'],
  }),

  OPAMP_OPA627_SUB: buildOpampGmcSubckt({
    name: 'OPAMP_OPA627_SUB',
    comment: 'OPA627 Precision Difet Op-Amp GM-C Model',
    ports: 'trim1 inm inp vm trim2 out vp nc',
    vcc: 'vp', vee: 'vm', dropHi: 1.8, rout: 5,
    channels: [{ idx: 1, inp: 'inp', inn: 'inm', out: 'out' }],
    extraLines: ['R_t1 trim1 vm 1Meg', 'R_t2 trim2 vm 1Meg', 'R_nc nc vm 100Meg'],
  }),

  OPAMP_LT1028_SUB: buildOpampGmcSubckt({
    name: 'OPAMP_LT1028_SUB',
    comment: 'LT1028 Ultralow Noise Op-Amp GM-C Model',
    ports: 'trim1 inm inp vm trim2 out vp decomp',
    vcc: 'vp', vee: 'vm', dropHi: 1.2, rin: '30Meg', rout: 8,
    channels: [{ idx: 1, inp: 'inp', inn: 'inm', out: 'out' }],
    extraLines: ['R_t1 trim1 vm 1Meg', 'R_t2 trim2 vm 1Meg', 'R_dec decomp out 1Meg'],
  }),

  OPAMP_AD823_SUB: buildOpampGmcSubckt({
    name: 'OPAMP_AD823_SUB',
    comment: 'AD823 Dual Rail-to-Rail FET Op-Amp GM-C Model',
    ports: 'out1 in1m in1p vm in2p in2m out2 vp',
    vcc: 'vp', vee: 'vm', dropHi: 0.05, rin: '1e11', rout: 15,
    channels: [
      { idx: 1, inp: 'in1p', inn: 'in1m', out: 'out1' },
      { idx: 2, inp: 'in2p', inn: 'in2m', out: 'out2' },
    ],
  }),

  OPAMP_LM392_SUB: buildOpampGmcSubckt({
    name: 'OPAMP_LM392_SUB',
    comment: 'LM392 Op-Amp & Comparator Dual GM-C Model',
    ports: 'out1 in1m in1p gnd in2p in2m out2 vcc',
    vcc: 'vcc', vee: 'gnd', dropHi: 1.5, dropLo: 0.05, rin: '10Meg', rout: 50,
    channels: [{ idx: 1, inp: 'in1p', inn: 'in1m', out: 'out1' }],
    extraLines: [
      'R_in2 in2p in2m 10Meg',
      'R_in2p in2p 0 100Meg',
      'R_in2m in2m 0 100Meg',
      'B_comp out2 gnd I = (V(in2p) < V(in2m)) ? V(out2,gnd)/20 : V(out2,gnd)/100Meg',
    ],
  }),

  OPAMP_TL062_SUB: buildOpampGmcSubckt({
    name: 'OPAMP_TL062_SUB',
    comment: 'TL062 Low-Power JFET Dual Op-Amp GM-C Model',
    ports: 'out1 in1m in1p vm in2p in2m out2 vp',
    vcc: 'vp', vee: 'vm', dropHi: 1.5, rout: 200,
    channels: [
      { idx: 1, inp: 'in1p', inn: 'in1m', out: 'out1' },
      { idx: 2, inp: 'in2p', inn: 'in2m', out: 'out2' },
    ],
  }),

  OPAMP_TL064_SUB: buildOpampGmcSubckt({
    name: 'OPAMP_TL064_SUB',
    comment: 'TL064 Low-Power JFET Quad Op-Amp GM-C Model',
    ports: 'out1 in1m in1p vp in2p in2m out2 out3 in3m in3p vm in4p in4m out4',
    vcc: 'vp', vee: 'vm', dropHi: 1.5, rout: 200,
    channels: [
      { idx: 1, inp: 'in1p', inn: 'in1m', out: 'out1' },
      { idx: 2, inp: 'in2p', inn: 'in2m', out: 'out2' },
      { idx: 3, inp: 'in3p', inn: 'in3m', out: 'out3' },
      { idx: 4, inp: 'in4p', inn: 'in4m', out: 'out4' },
    ],
  }),

  OPAMP_LM301A_SUB: buildOpampGmcSubckt({
    name: 'OPAMP_LM301A_SUB',
    comment: 'LM301A General Purpose Op-Amp GM-C Model',
    ports: 'bal1 inm inp vm bal2 out vp comp',
    vcc: 'vp', vee: 'vm', dropHi: 1.5, rin: '2Meg', rout: 75,
    channels: [{ idx: 1, inp: 'inp', inn: 'inm', out: 'out' }],
    extraLines: ['R_b1 bal1 vm 1Meg', 'R_b2 bal2 vm 1Meg', 'R_c comp out 1Meg'],
  }),

  OPAMP_LF411_SUB: buildOpampGmcSubckt({
    name: 'OPAMP_LF411_SUB',
    comment: 'LF411 Low Offset JFET Op-Amp GM-C Model',
    ports: 'off1 inm inp vm off2 out vp nc',
    vcc: 'vp', vee: 'vm', dropHi: 1.5, rout: 30,
    channels: [{ idx: 1, inp: 'inp', inn: 'inm', out: 'out' }],
    extraLines: ['R_off1 off1 vm 1Meg', 'R_off2 off2 vm 1Meg', 'R_nc nc vm 100Meg'],
  }),

  DRIVER_MAX6921_SUB: `* MAX6921 20-Output VFD Tube Driver Model
.subckt DRIVER_MAX6921_SUB vbb clk load din blank gnd out0 out1 out2 out3 out4 out5 out6 dout
R_sup vbb gnd 200k
R_in_clk clk gnd 10Meg
R_in_ld load gnd 10Meg
R_in_din din gnd 10Meg
R_in_blk blank gnd 10Meg
B_dout dout gnd V = V(din) > 1.5 ? 3.3 : 0
B_o0 out0 gnd V = (V(blank) < 0.8 && V(din) > 1.5) ? V(vbb) : 0
B_o1 out1 gnd V = (V(blank) < 0.8 && V(din) > 1.5) ? V(vbb) : 0
B_o2 out2 gnd V = (V(blank) < 0.8 && V(din) > 1.5) ? V(vbb) : 0
B_o3 out3 gnd V = (V(blank) < 0.8 && V(din) > 1.5) ? V(vbb) : 0
B_o4 out4 gnd V = (V(blank) < 0.8 && V(din) > 1.5) ? V(vbb) : 0
B_o5 out5 gnd V = (V(blank) < 0.8 && V(din) > 1.5) ? V(vbb) : 0
B_o6 out6 gnd V = (V(blank) < 0.8 && V(din) > 1.5) ? V(vbb) : 0
.ends DRIVER_MAX6921_SUB`,

  DRIVER_ULN2004_SUB: `* ULN2004 7-Channel Darlington Driver Model
.subckt DRIVER_ULN2004_SUB in1 in2 in3 in4 in5 in6 in7 gnd com out7 out6 out5 out4 out3 out2 out1
B_q1 out1 gnd I = V(in1,gnd) > 2.5 ? (V(out1,gnd)/5) : (V(out1,gnd)/10Meg)
B_q2 out2 gnd I = V(in2,gnd) > 2.5 ? (V(out2,gnd)/5) : (V(out2,gnd)/10Meg)
B_q3 out3 gnd I = V(in3,gnd) > 2.5 ? (V(out3,gnd)/5) : (V(out3,gnd)/10Meg)
B_q4 out4 gnd I = V(in4,gnd) > 2.5 ? (V(out4,gnd)/5) : (V(out4,gnd)/10Meg)
B_q5 out5 gnd I = V(in5,gnd) > 2.5 ? (V(out5,gnd)/5) : (V(out5,gnd)/10Meg)
B_q6 out6 gnd I = V(in6,gnd) > 2.5 ? (V(out6,gnd)/5) : (V(out6,gnd)/10Meg)
B_q7 out7 gnd I = V(in7,gnd) > 2.5 ? (V(out7,gnd)/5) : (V(out7,gnd)/10Meg)
R_com com gnd 10Meg
.ends DRIVER_ULN2004_SUB`,

  LOGIC_74LVC245_SUB: `* SN74LVC245 Octal Bus Transceiver Model
.subckt LOGIC_74LVC245_SUB dir a1 a2 a3 a4 a5 a6 a7 a8 gnd b8 b7 b6 b5 b4 b3 b2 b1 oe vcc
R_pwr vcc gnd 100k
B_b1 b1 gnd V = (V(oe,gnd) < 0.8 && V(dir,gnd) > 2.0) ? (V(a1,gnd) > 1.5 ? V(vcc) : 0) : 0
B_b2 b2 gnd V = (V(oe,gnd) < 0.8 && V(dir,gnd) > 2.0) ? (V(a2,gnd) > 1.5 ? V(vcc) : 0) : 0
B_b3 b3 gnd V = (V(oe,gnd) < 0.8 && V(dir,gnd) > 2.0) ? (V(a3,gnd) > 1.5 ? V(vcc) : 0) : 0
B_b4 b4 gnd V = (V(oe,gnd) < 0.8 && V(dir,gnd) > 2.0) ? (V(a4,gnd) > 1.5 ? V(vcc) : 0) : 0
B_b5 b5 gnd V = (V(oe,gnd) < 0.8 && V(dir,gnd) > 2.0) ? (V(a5,gnd) > 1.5 ? V(vcc) : 0) : 0
B_b6 b6 gnd V = (V(oe,gnd) < 0.8 && V(dir,gnd) > 2.0) ? (V(a6,gnd) > 1.5 ? V(vcc) : 0) : 0
B_b7 b7 gnd V = (V(oe,gnd) < 0.8 && V(dir,gnd) > 2.0) ? (V(a7,gnd) > 1.5 ? V(vcc) : 0) : 0
B_b8 b8 gnd V = (V(oe,gnd) < 0.8 && V(dir,gnd) > 2.0) ? (V(a8,gnd) > 1.5 ? V(vcc) : 0) : 0
.ends LOGIC_74LVC245_SUB`,

  LOGIC_CD4511_SUB: `* CD4511 BCD to 7-Segment Decoder Model (with Lamp Test LT & Blanking BL)
.subckt LOGIC_CD4511_SUB b c lt bl le d a vss vdd qa qb qc qd qe qf qg
R_pwr vdd vss 100k
R_le le vss 10Meg
B_val val 0 V = (V(a,vss)>1.5?1:0) + (V(b,vss)>1.5?2:0) + (V(c,vss)>1.5?4:0) + (V(d,vss)>1.5?8:0)
B_qa qa vss V = (V(lt,vss)<1.5) ? V(vdd,vss) : ((V(bl,vss)>1.5 && (V(val)<1 || V(val)==2 || V(val)==3 || V(val)==5 || V(val)==6 || V(val)==7 || V(val)==8 || V(val)==9)) ? V(vdd,vss) : 0)
B_qb qb vss V = (V(lt,vss)<1.5) ? V(vdd,vss) : ((V(bl,vss)>1.5 && (V(val)<5 || (V(val)>=7 && V(val)<=9))) ? V(vdd,vss) : 0)
B_qc qc vss V = (V(lt,vss)<1.5) ? V(vdd,vss) : ((V(bl,vss)>1.5 && (V(val)!=2)) ? V(vdd,vss) : 0)
B_qd qd vss V = (V(lt,vss)<1.5) ? V(vdd,vss) : ((V(bl,vss)>1.5 && (V(val)==0 || V(val)==2 || V(val)==3 || V(val)==5 || V(val)==6 || V(val)==8)) ? V(vdd,vss) : 0)
B_qe qe vss V = (V(lt,vss)<1.5) ? V(vdd,vss) : ((V(bl,vss)>1.5 && (V(val)==0 || V(val)==2 || V(val)==6 || V(val)==8)) ? V(vdd,vss) : 0)
B_qf qf vss V = (V(lt,vss)<1.5) ? V(vdd,vss) : ((V(bl,vss)>1.5 && (V(val)==0 || V(val)==4 || V(val)==5 || V(val)==6 || V(val)==8 || V(val)==9)) ? V(vdd,vss) : 0)
B_qg qg vss V = (V(lt,vss)<1.5) ? V(vdd,vss) : ((V(bl,vss)>1.5 && ((V(val)>=2 && V(val)<=6) || V(val)==8 || V(val)==9)) ? V(vdd,vss) : 0)
.ends LOGIC_CD4511_SUB`,

  NMOS_2N7000_SUB: `* 2N7000 60V 200mA N-Ch MOSFET (Level-1 core + body diode + Ciss/Crss)
.subckt NMOS_2N7000_SUB G D S
R_g G g_i 5
R_d D d_i 0.4
R_s S s_i 0.4
M1 d_i g_i s_i s_i M2N7000_MOD
C_gs g_i s_i 45p
C_gd g_i d_i 12p
D_body s_i D DB_2N7000
.model M2N7000_MOD NMOS(LEVEL=1 VTO=2.1 KP=0.08 LAMBDA=0.01)
.model DB_2N7000 D(IS=10f BV=60 IBV=10u CJO=30p RS=0.5)
.ends NMOS_2N7000_SUB`,

  NMOS_IRF540_SUB: `* IRF540N 100V 28A N-Ch Power MOSFET (Level-1 core + body diode + Ciss/Crss)
.subckt NMOS_IRF540_SUB G D S
R_g G g_i 3.0
R_d D d_i 0.015
R_s S s_i 0.010
M1 d_i g_i s_i s_i MIRF540_MOD
C_gs g_i s_i 1.6n
C_gd g_i d_i 120p
D_body s_i D DB_IRF540
.model MIRF540_MOD NMOS(LEVEL=1 VTO=3.6 KP=9.0 LAMBDA=0.01)
.model DB_IRF540 D(IS=1e-10 BV=100 IBV=25u CJO=450p RS=0.01 N=1.2)
.ends NMOS_IRF540_SUB`,

  PMOS_IRF9540_SUB: `* IRF9540N -100V -19A P-Ch Power MOSFET (Level-1 core + body diode + Ciss/Crss)
.subckt PMOS_IRF9540_SUB G D S
R_g G g_i 5.0
R_d D d_i 0.05
R_s S s_i 0.04
M1 d_i g_i s_i s_i MIRF9540_MOD
C_gs g_i s_i 1.2n
C_gd g_i d_i 150p
D_body D s_i DB_IRF9540
.model MIRF9540_MOD PMOS(LEVEL=1 VTO=-3.8 KP=4.0 LAMBDA=0.01)
.model DB_IRF9540 D(IS=1e-10 BV=100 IBV=25u CJO=400p RS=0.02 N=1.2)
.ends PMOS_IRF9540_SUB`,

  OPAMP_TL072_SUB: `* TL072 Dual Low-Noise JFET Op-Amp GM-C Macromodel (AOL=200k, GBW=3MHz, SR=13V/us, Ib=65p)
.subckt OPAMP_TL072_SUB IN1N IN1P OUT1 IN2P IN2N OUT2 VCC VEE
R_in1 IN1P IN1N 1T
B_ib1p VCC IN1P I = (V(VCC) > V(VEE) + 1.0) ? 65p : 0
B_ib1m VCC IN1N I = (V(VCC) > V(VEE) + 1.0) ? 65p : 0
B_mid1 vmid1 0 V = (max(V(VEE), V(VCC)-1.5) + min(max(V(VEE), V(VCC)-1.5), V(VEE)+1.5)) / 2
B_gm1 0 vc1 I = (V(VCC) > V(VEE) + 1.0) ? (0.065 * tanh((0.094248 * (V(IN1P) - V(IN1N))) / 0.065)) : 0
R_p1 vc1 vmid1 2122065.9
C_c1 vc1 0 5n
B_cl1 vc1 0 I = 0.2 * (max(0, V(vc1) - max(V(VEE), V(VCC) - 1.5)) - max(0, min(max(V(VEE), V(VCC) - 1.5), V(VEE) + 1.5) - V(vc1)))
B_o1 o1_i 0 V = V(vc1)
R_o1 o1_i OUT1 50
R_in2 IN2P IN2N 1T
B_ib2p VCC IN2P I = (V(VCC) > V(VEE) + 1.0) ? 65p : 0
B_ib2m VCC IN2N I = (V(VCC) > V(VEE) + 1.0) ? 65p : 0
B_mid2 vmid2 0 V = (max(V(VEE), V(VCC)-1.5) + min(max(V(VEE), V(VCC)-1.5), V(VEE)+1.5)) / 2
B_gm2 0 vc2 I = (V(VCC) > V(VEE) + 1.0) ? (0.065 * tanh((0.094248 * (V(IN2P) - V(IN2N))) / 0.065)) : 0
R_p2 vc2 vmid2 2122065.9
C_c2 vc2 0 5n
B_cl2 vc2 0 I = 0.2 * (max(0, V(vc2) - max(V(VEE), V(VCC) - 1.5)) - max(0, min(max(V(VEE), V(VCC) - 1.5), V(VEE) + 1.5) - V(vc2)))
B_o2 o2_i 0 V = V(vc2)
R_o2 o2_i OUT2 50
Rvcc VCC 0 100Meg
Rvee VEE 0 100Meg
.ends OPAMP_TL072_SUB`,
};
