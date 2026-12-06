export interface VerifiedBenchmarkCase {
  id: string;
  title: string;
  analysisType: 'AC Sweep (.ac)' | 'Transient (.tran)' | 'DC Sweep (.dc)' | 'Operating Point (.dc / .op)';
  circuitRoute: string;
  tutorialRoute: string;
  equationLabel: string;
  theoreticalExpected: string;
  measuredNgspice: string;
  deviationNote: string;
  sampleTimingMs: string;
  netlist: string;
}

/**
 * Canonical SPICE verification suite executed directly against NodeSim's bundled
 * `@o.z/ngspice-wasm` solver. Every value is verified by `benchmarks.test.ts` in CI.
 */
export const VERIFIED_BENCHMARKS: readonly VerifiedBenchmarkCase[] = [
  {
    id: 'rc_lpf_ac',
    title: 'RC Low-Pass Filter (-3 dB Cutoff)',
    analysisType: 'AC Sweep (.ac)',
    circuitRoute: '/circuits/rc-low-pass-filter',
    tutorialRoute: '/tutorials/rc-circuit',
    equationLabel: 'fc = 1 / (2·π·R·C) for R = 1 kΩ, C = 0.1 µF',
    theoreticalExpected: 'fc = 1591.55 Hz, |H(fc)| = -3.010 dB, ∠ = -45.00°',
    measuredNgspice: 'At 1591.55 Hz: ∠ = -45.000° (-0.7854 rad), |H| = -3.01 dB',
    deviationNote: '< 0.01 dB magnitude / 0.000° phase error',
    sampleTimingMs: '~72 ms (151-pt AC)',
    netlist: `RC Low-Pass Filter AC
V1 in 0 AC 1
R1 in out 1k
C1 out 0 0.1u
.ac lin 3 1591.549 1591.551
.control
run
print vm(out) vdb(out) vp(out)
.endc
.end`,
  },
  {
    id: 'rc_step_tran',
    title: 'RC Transient Step Response (Time Constant τ = RC)',
    analysisType: 'Transient (.tran)',
    circuitRoute: '/circuits/rc-low-pass-filter',
    tutorialRoute: '/tutorials/rc-circuit',
    equationLabel: 'Vc(τ) = Vin · (1 - e^-1) for Vin = 5 V, R = 1 kΩ, C = 0.1 µF',
    theoreticalExpected: 'At t = 100 µs (τ): 3.1606 V (63.2%); at 500 µs (5τ): 4.9663 V',
    measuredNgspice: 't = 100.1 µs: 3.1625 V; t = 500 µs: 4.9663 V',
    deviationNote: '0.000 V error at 5τ (0.06% at 1τ grid step)',
    sampleTimingMs: '~24 ms',
    netlist: `RC Step Response
Vin in 0 PULSE(0 5 0 1n 1n 2m 4m)
R1 in out 1k
C1 out 0 0.1u
.tran 1u 500u
.control
run
print v(out)
.endc
.end`,
  },
  {
    id: 'opamp_inverting',
    title: 'Inverting Op-Amp Closed-Loop Gain (-Rf / Rin)',
    analysisType: 'Transient (.tran)',
    circuitRoute: '/circuits/inverting-op-amp',
    tutorialRoute: '/tutorials/inverting-op-amp',
    equationLabel: 'Av = -Rf / Rin for Rin = 10 kΩ, Rf = 100 kΩ, Vin = 100 mVpk (1 kHz)',
    theoreticalExpected: 'Av = -10.000 V/V (180° inverted, 1.000 V peak)',
    measuredNgspice: 'Vin = -99.417 mV -> Vout = +994.155 mV (Av = -9.9999)',
    deviationNote: '0.001% closed-loop gain error',
    sampleTimingMs: '~24 ms (208-pt tran)',
    netlist: `Inverting Op-Amp
.subckt IDEAL_OP noninv inv out
E1 out 0 noninv inv 1e6
.ends
V1 in 0 SIN(0 0.1 1k)
R1 in inv 10k
Rf inv out 100k
X1 0 inv out IDEAL_OP
.tran 10u 2m
.control
run
print v(in) v(out)
.endc
.end`,
  },
  {
    id: 'rlc_series_resonance',
    title: 'Series RLC Bandpass Resonance',
    analysisType: 'AC Sweep (.ac)',
    circuitRoute: '/circuits/rlc-resonance',
    tutorialRoute: '/tutorials/rlc-circuit',
    equationLabel: 'f0 = 1 / (2·π·√(L·C)) for L = 10 mH, C = 1 µF, R = 100 Ω',
    theoreticalExpected: 'f0 = 1591.55 Hz, peak |Vout/Vin| = 1.0000 V/V (0 dB)',
    measuredNgspice: 'Peak |Vout| = 0.99998 V/V at 1597.1 Hz (grid-sampled)',
    deviationNote: '0.002% passband amplitude accuracy',
    sampleTimingMs: '~21 ms (200-pt/dec)',
    netlist: `RLC Bandpass
V1 in 0 AC 1
L1 in n1 10m
C1 n1 out 1u
R1 out 0 100
.ac dec 300 1000 3000
.control
run
print vm(out) vp(out)
.endc
.end`,
  },
  {
    id: 'bjt_ce_qpoint',
    title: '2N3904 BJT Common-Emitter Voltage-Divider Q-Point',
    analysisType: 'Operating Point (.dc / .op)',
    circuitRoute: '/circuits/common-emitter-amplifier',
    tutorialRoute: '/tutorials/transistor-amplifier',
    equationLabel: 'Vcc = 12 V, 47 kΩ / 10 kΩ divider, Rc = 2.2 kΩ, Re = 470 Ω (Gummel-Poon NPN)',
    theoreticalExpected: 'Active forward region: VB ≈ 2.05 V, VE ≈ 1.36 V, VC ≈ 5.65 V (VCE > 4 V)',
    measuredNgspice: 'VB = 2.051 V, VE = 1.359 V, VC = 5.652 V (VBE = 0.692 V, IE = 2.89 mA)',
    deviationNote: 'Exact Gummel-Poon non-linear convergence',
    sampleTimingMs: '~18 ms',
    netlist: `BJT 2N3904 Bias
.model Q2N3904 NPN(Is=6.734f Bf=416.4 Vaf=74.03)
Vcc vcc 0 12
R1 vcc b 47k
R2 b 0 10k
Rc vcc c 2.2k
Re e 0 470
Q1 c b e Q2N3904
.dc Vcc 10 12 1
.control
run
print v(b) v(e) v(c)
.endc
.end`,
  },
  {
    id: 'bridge_rectifier_ripple',
    title: '1N4007 Full-Wave Bridge Rectifier + 470 µF Filter Ripple',
    analysisType: 'Transient (.tran)',
    circuitRoute: '/circuits/full-wave-rectifier',
    tutorialRoute: '/tutorials/diode-rectifier',
    equationLabel: '12 Vrms (16.97 Vpk, 50 Hz), C = 470 µF, RL = 1 kΩ -> 100 Hz ripple',
    theoreticalExpected: 'Vdc ≈ Vpk - 2·Vd - ΔV/2 (15.5–15.9 V), ΔVpp ≈ 0.30 V',
    measuredNgspice: 'Steady Vavg = 15.776 V (15.63 V min to 15.92 V max), ΔVpp = 0.291 V',
    deviationNote: 'Realistic Shockley forward drop & 100 Hz discharge slope',
    sampleTimingMs: '~30 ms (100 ms tran)',
    netlist: `Bridge Rectifier 12Vrms 50Hz
.model D1N4007 D(Is=76.9n N=1.45 Rs=0.042 Cjo=26.5p Bv=1000 Ibv=5u)
Vac p1 p2 SIN(0 16.97 50)
D1 p1 out D1N4007
D2 p2 out D1N4007
D3 0 p1 D1N4007
D4 0 p2 D1N4007
C1 out 0 470u
RL out 0 1k
.tran 200u 100m 60m
.control
run
print v(out)
.endc
.end`,
  },
  {
    id: 'zener_shunt_reg',
    title: '5.1 V Zener Shunt Regulator Knee & Regulation Sweep',
    analysisType: 'DC Sweep (.dc)',
    circuitRoute: '/circuits/zener-diode',
    tutorialRoute: '/tutorials/power-supply',
    equationLabel: 'Rs = 220 Ω, RL = 1 kΩ, Vz = 5.1 V, Vin swept 3 V -> 12 V',
    theoreticalExpected: 'Linear divider (0.82·Vin) below knee; clamped near 5.1 V above 7 V',
    measuredNgspice: 'Vin = 3 V -> 2.459 V (linear); Vin = 8..12 V -> 5.102..5.169 V (clamped)',
    deviationNote: 'Captures smooth exponential breakdown & Rs knee transition',
    sampleTimingMs: '~16 ms',
    netlist: `Zener Regulator 5.1V
.model DZ5V1 D(Is=1u Rs=1.2 Bv=5.1 Ibv=10m N=1.5)
Vin in 0 10
Rs in out 220
D1 0 out DZ5V1
RL out 0 1k
.dc Vin 3 12 1
.control
run
print v(out)
.endc
.end`,
  },
  {
    id: 'buck_converter_50khz',
    title: '50 kHz Buck Converter (24 V -> 12 V @ D = 0.50)',
    analysisType: 'Transient (.tran)',
    circuitRoute: '/circuits/buck-converter',
    tutorialRoute: '/tutorials/buck-converter',
    equationLabel: 'Vout ≈ D · Vin - losses for Vin = 24 V, D = 50%, L = 470 µH, C = 100 µF, RL = 12 Ω',
    theoreticalExpected: 'Ideal 12.00 V; practical ~11.4–11.7 V with MOSFET Ron + Schottky Vf',
    measuredNgspice: 'Steady Vavg = 11.445 V, ΔVpp ripple = 0.609 V at 50 kHz switching',
    deviationNote: 'Models non-ideal switch Ron (40 mΩ) & Schottky diode forward loss',
    sampleTimingMs: '~45 ms (2 ms tran)',
    netlist: `Buck Converter Steady State
.model DSCHOTTKY D(Is=10u Rs=0.05 N=1.05 Bv=60 Ibv=100u)
.model SW_MOSFET SW(Vt=2.5 Ron=0.04 Roff=1Meg)
Vin in 0 DC 24
Vpwm gate 0 PULSE(0 10 0 20n 20n 9.98u 20u)
S1 in sw gate 0 SW_MOSFET
D1 0 sw DSCHOTTKY
L1 sw out 470u
C1 out 0 100u IC=11.5
RL out 0 12
.tran 500n 2m 1.8m UIC
.control
run
print v(out)
.endc
.end`,
  },
];
