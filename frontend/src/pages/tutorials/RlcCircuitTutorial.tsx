import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'rlc-circuit',
  title: 'RLC Circuit Simulator | Resonance, Q Factor & Damping Tutorial — NodeSim',
  description:
    'Analyze series and parallel RLC resonant circuits in ngspice. Compute resonant frequency f0 = 1/(2π√LC), quality factor Q, bandwidth, underdamped ringing vs critically damped transient step response.',
  h1: 'RLC Circuit Tutorial: Resonance, Quality Factor Q & Transient Damping',
  category: 'Second-Order Networks',
  difficulty: 'Intermediate',
  readTime: '12 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'While first-order RC and RL circuits store energy in only one reactive field and never oscillate by themselves, putting an inductor L and capacitor C together turns an ordinary circuit into an electromagnetic oscillator capable of sloshing stored energy back and forth between magnetic flux and electric charge. Every RF bandpass tuner, antenna matching network, ultrasonic transducer, and power-converter EMI filter lives or dies by second-order RLC physics. In this guide you will derive resonant frequency f_0, damping ratio zeta, quality factor Q, −3 dB selectivity bandwidth, and verify both Bode peaks and damped time-domain ringing in NodeSim.',
  diagramCaption:
    'Second-order RLC bandpass/resonant circuit showing impedance cancellation at f0 = 1/(2π√LC) and selective frequency peak.',
  keywords: [
    'RLC circuit tutorial',
    'series RLC resonant frequency formula',
    'RLC quality factor Q bandwidth',
    'underdamped overdamped critically damped RLC',
    'SPICE RLC AC sweep simulator',
    'RLC bandpass resonance',
  ],
  sections: [
    {
      heading: '1. Impedance Cancellation at Resonant Frequency (X_L = X_C)',
      paragraphs: [
        'As AC sinusoidal frequency climbs, inductive reactance X_L = +2·π·f·L grows steadily larger while capacitive reactance X_C = 1 / (2·π·f·C) shrinks steadily smaller. Crucially, voltage across an ideal inductor leads current by +90 degrees while voltage across an ideal capacitor lags current by −90 degrees—meaning their reactive phasors point cleanly 180 degrees opposite in sign (Z_total = R + j(X_L − X_C)).',
        'At one magic crossover frequency f_0 where inductive magnitude equals capacitive magnitude (X_L = X_C), the positive and negative imaginary impedances annihilate each other completely! Across a series RLC branch at resonance, current peaks cleanly at I_max = Vin / R (strictly resistive!), total circuit phase angle touches zero degrees, and surprising resonant voltage magnification can push individual voltage across L or C to Q times higher than source Vin!',
      ],
      formulaBlock: `Complex Series Impedance: Z(jω) = R + j(ωL − 1/(ωC))
Resonance Condition (Im{Z} = 0): ω₀L = 1/(ω₀C)
Resonant Frequency: f₀ = 1 / (2 × π × √(L × C))
Worked Example (L = 10 mH, C = 100 nF):
  f₀ = 1 / (2π × √(0.01 × 1e-7)) = 5,033 Hz (≈ 5.03 kHz)`,
      formulaNote:
        'Check inductor Q in real hardware: physical coil winding resistance r_DC adds directly to series resistor R, lowering realized Q!',
    },
    {
      heading: '2. Quality Factor (Q), Selectivity Bandwidth & Voltage Magnification',
      paragraphs: [
        'Sharpness of resonance is governed by dimensionless Quality Factor Q—defined fundamentally as 2*pi times peak energy stored divided by energy dissipated in R per cycle. For a series RLC loop, Q equals X_L(at f0) / R = (1/R)·√(L/C). Low series resistance produces towering narrow resonance spires (high Q = 20 to 200 for RF filters and crystal receivers), whereas larger R flattens the curve gently across wide frequencies.',
        'Bandwidth (BW = f_high − f_low measured between both −3 dB half-power skirts on either side of f_0) links inversely to Q through the elegant universal identity BW = f_0 / Q. Doubling circuit Q cuts passband width in half—letting a radio front-end separate neighboring stations 10 kHz apart without bleeds.',
      ],
      formulaBlock: `Series RLC Quality Factor: Q = (1 / R) × √(L / C) = (2·π·f₀·L) / R
−3 dB Selectivity Bandwidth: BW = f_H − f_L = f₀ / Q = R / (2 × π × L)
Internal Reactive Voltage Magnifications: |V_L| = |V_C| = Q × Vin (at f₀)`,
      bullets: [
        {
          lead: 'Watch Out for Component Voltage Rating Explosions: ',
          body: 'Driving a Q = 25 series RLC tank with just 10 V RMS puts 250 V RMS across both inductor and capacitor at resonance—easily snapping under-rated MLCC parts!',
        },
        {
          lead: 'Series vs Parallel RLC Duality: ',
          body: 'In a series RLC loop, impedance drops to a MINIMUM (R) and current PEAKS at f0 (raising Q by lowering R). In a parallel RLC tank, total impedance peaks at a MAXIMUM (R_p) at f0 (raising Q by increasing shunt R_p: Q = R_p · √(C/L)).',
        },
      ],
    },
    {
      heading: '3. Transient Step Dynamics: Underdamped Ringing vs Critical Damping',
      paragraphs: [
        'Excite an RLC loop with a sudden step voltage instead of a steady sine sweep, and its second-order characteristic roots split into three classic engineering regimes measured by damping factor zeta = 1 / (2Q):',
        'Underdamped (zeta < 1, i.e., Q > 0.5): Energy sloshes sinusoidally back and forth across L and C before exponentially dying out in R, producing high-frequency damped ringing and overshoot (vital to diagnose PCB trace ringing). Critically Damped (zeta = 1, Q = 0.5, R = 2·√(L/C)): fastest monotonic settling into final voltage with zero overshoot. Overdamped (zeta > 1, Q < 0.5): sluggish slow double-exponential crawl dominated by R.',
      ],
      formulaBlock: `Damping Ratio (Series RLC): ζ = (R / 2) × √(C / L) = 1 / (2Q)
Critical Damping Resistance: R_crit = 2 × √(L / C)
Ringing Damped Frequency (ζ < 1): ω_d = ω₀ × √(1 − ζ²)`,
    },
    {
      heading: '4. Sweeping AC Resonance & Step Ringing in NodeSim',
      paragraphs: [
        'Launch NodeSim\'s pre-wired series RLC bandpass schematic and run AC Sweep (.ac) logarithmically spanning two decades on either side of expected resonance (say 100 Hz to 100 kHz). Measure output taken across R: spot the razor-sharp 0 dB center crest right at f_0 = 1/(2*pi*sqrt(LC)), read both −3 dB half-power frequencies (f_L and f_H) on the gain axis, and verify f_0 / (f_H − f_L) matches Q = √(L/C)/R down to fractional percent.',
        'Switch source to a 100 Hz square pulse, select Transient (.tran), and shrink resistor R down near 50 Ohm: watch clean high-Q decaying sinusoidal oscillations ring after every rising and falling edge.',
      ],
    },
  ],
  bomRows: [
    { part: 'Vin (AC / Pulse Source)', value: '1 Vpk AC or Step', role: 'Excites steady frequency sweep for Bode Q measurement or step ringing' },
    { part: 'L1 (Tank Inductor)', value: '10 mH', role: 'Stores magnetic flux energy and rises linearly in reactance with frequency' },
    { part: 'C1 (Tank Capacitor)', value: '100 nF', role: 'Stores electric energy and crosses inductive reactance cleanly at f0' },
    { part: 'R1 (Load / Damping Resistor)', value: '100 Ohm', role: 'Probed bandpass output node setting circuit Q factor and damping ratio' },
  ],
  waveformRows: [
    { probeNode: 'V(R1) Bandpass Output', analysis: 'AC Sweep (.ac)', expected: 'Narrow peak at f0 = 5.03 kHz; -20 dB/dec skirts', meaning: 'Demonstrates inductive/capacitive reactance cancellation at center frequency' },
    { probeNode: 'Phase(V_R1)', analysis: 'AC Sweep (.ac)', expected: '+90 deg low freq → 0 deg at f0 → -90 deg high freq', meaning: 'Confirms capacitive lead below f0, pure resistance at f0, inductive lag above' },
    { probeNode: 'V_cap (High-Q Step)', analysis: 'Transient (.tran)', expected: 'Damped ~5 kHz ringing decaying smoothly', meaning: 'Classic underdamped second-order step overshoot when R < 2√(L/C)' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Peak seems completely missing or chopped off in AC Bode plot',
      fix: 'High-Q resonances are very narrow! Increase AC sweep density from 10 points/dec to 100 points/dec across a zoomed window around f0 so ngspice doesn\'t step straight over the peak.',
    },
    {
      symptom: 'Resonance peak sits below 0 dB even across a bandpass resistor R',
      fix: 'Remember that series source resistance or parasitic inductor ESR shares voltage with load R cleanly via Vin * R / (R + r_coil), attenuating peak amplitude by R / (R + r_total).',
    },
    {
      symptom: 'Transient ringing looks jagged/polygonal',
      fix: 'Your transient max timestep is too coarse relative to resonant period 1/f0! Set step size <= 1 / (50 * f0) (e.g., <= 4 us for a 5 kHz tank) for crisp sinusoidal resolution.',
    },
  ],
  exercises: [
    'Halve R1 from 100 Ohm to 50 Ohm in NodeSim and confirm AC sweep Q doubles while -3 dB bandpass width cuts cleanly in half.',
    'Replace R1 cleanly with the exact critical damping value R_crit = 2*sqrt(L/C) = 632 Ohm, apply a step pulse in Transient mode, and confirm zero ringing overshoot.',
    'Probe across capacitor C1 directly during AC sweep to observe high-Q resonant voltage multiplication exceeding source Vin above 0 dB.',
  ],
  relatedLinks: [
    { to: '/circuits/rlc-resonance', label: 'RLC Resonance Lab Page' },
    { to: '/tutorials/rc-circuit', label: 'First-Order RC Filters' },
    { to: '/tutorials/colpitts-oscillator', label: 'Colpitts LC Oscillator' },
    { to: '/tutorials/active-filter', label: 'Active Sallen-Key Filter' },
    { to: '/tools/rc-calculator', label: 'Frequency Calculator' },
  ],
};

export default function RlcCircuitTutorial() {
  return <TutorialLayout spec={SPEC} />;
}
