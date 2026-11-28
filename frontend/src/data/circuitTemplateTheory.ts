export interface CircuitRelatedLink {
  to: string;
  label: string;
  badge?: string;
}

export interface CircuitTemplateTheory {
  operatingPrinciple: string;
  designInsights: string;
  equations: readonly string[];
  typicalValues: readonly string[];
  expectedWaveform: string;
  keywords: readonly string[];
  relatedLinks: readonly CircuitRelatedLink[];
}

export const CIRCUIT_TEMPLATE_THEORY: Readonly<Record<string, CircuitTemplateTheory>> = {
  lpf: {
    operatingPrinciple:
      'A passive first-order RC low-pass filter places a resistor in series with the signal path and a capacitor shunted to ground. At low frequencies, capacitive reactance Xc = 1/(2πfC) stays much larger than R, so almost the entire input amplitude reaches the output node with negligible phase shift. As frequency rises past the −3 dB corner frequency fc, Xc falls below R and diverts high-frequency energy into ground, attenuating signals at −20 dB per decade while shifting output phase toward −90 degrees.',
    designInsights:
      'Because reactive loading changes the loaded corner frequency, keep any downstream load resistance at least 10× higher than R or buffer the output through a unity-gain op-amp voltage follower. Decreasing R lowers thermal noise but draws more current from upstream stages; doubling C halves cutoff frequency without raising resistor Johnson noise. Use ceramic NP0/C0G capacitors in audio and ADC anti-aliasing front ends to avoid voltage-coefficient distortion.',
    equations: [
      'fc = 1 / (2 × π × R × C)',
      'H(jω) = 1 / (1 + jωRC),  |H(fc)| = 1/√2 ≈ −3.01 dB',
      'Phase φ(f) = −arctan(f / fc)',
    ],
    typicalValues: [
      'Audio anti-alias (fc ≈ 15.9 kHz): R = 1 kΩ, C = 10 nF',
      '1 kHz voice band LPF (fc ≈ 1.59 kHz): R = 10 kΩ, C = 10 nF',
      'Sub-100 Hz PWM DAC ripple filter: R = 10 kΩ, C = 220 nF',
    ],
    expectedWaveform:
      'In AC Sweep mode from 10 Hz to 1 MHz, magnitude remains flat near 0 dB below fc, hits −3.01 dB and −45° phase lag right at fc, and rolls off linearly at −20 dB/decade at higher frequencies.',
    keywords: ['rc low pass filter spice', 'passive low pass filter simulation', 'bode plot rc filter', 'cutoff frequency calculator'],
    relatedLinks: [
      { to: '/circuits/hpf', label: 'RC High-Pass Filter', badge: 'Filter' },
      { to: '/circuits/rl_lp', label: 'RL Low-Pass Filter', badge: 'Filter' },
      { to: '/circuits/lc_bp', label: 'LC Bandpass Filter', badge: 'RF' },
      { to: '/tutorials/rc-circuit', label: 'RC Circuit Tutorial', badge: 'Guide' },
      { to: '/tools/rc-calculator', label: 'RC Filter Calculator', badge: 'Tool' },
    ],
  },
  hpf: {
    operatingPrinciple:
      'The RC high-pass filter reverses the low-pass topology by placing a capacitor in series between input and output and shunting a resistor from output to ground. Because a capacitor presents infinite impedance at DC (0 Hz), steady DC bias offsets are completely blocked while AC transitions couple across the plates. Below the −3 dB corner frequency fc, output amplitude falls proportionally with frequency (+20 dB/decade upward slope) and leads the input voltage by up to +90 degrees.',
    designInsights:
      'RC high-pass networks serve universally as AC-coupling stages between transistor amplifiers running on different DC quiescent voltages, as hum-blocking audio stages (setting fc around 20 Hz using 1 µF + 8.2 kΩ), and as coarse pulse differentiators when RC is much shorter than the pulse width. Always include the input impedance of the following amplifier stage in parallel with R when computing actual low-frequency roll-off.',
    equations: [
      'fc = 1 / (2 × π × R × C)',
      'H(jω) = jωRC / (1 + jωRC)',
      'Phase φ(f) = +arctan(fc / f)',
    ],
    typicalValues: [
      'Audio DC blocker (fc ≈ 15.9 Hz): C = 1 µF, R = 10 kΩ',
      'General AC lab filter (fc ≈ 1.59 kHz): C = 100 nF, R = 1 kΩ',
      'Ultrasonic / RF coupling: C = 10 nF, R = 50 Ω',
    ],
    expectedWaveform:
      'AC Sweep output starts attenuated (−20 dB per decade below fc) with near +90° phase lead, crosses −3.01 dB with +45° phase shift at fc, and settles at 0 dB flat passband gain above 10× fc.',
    keywords: ['rc high pass filter simulation', 'ac coupling spice', 'dc blocking capacitor', 'high pass bode plot'],
    relatedLinks: [
      { to: '/circuits/rc-low-pass-filter', label: 'RC Low-Pass Filter', badge: 'Filter' },
      { to: '/circuits/rl_lp', label: 'RL Low-Pass Filter', badge: 'Filter' },
      { to: '/circuits/integrator', label: 'RC Integrator', badge: 'Waveform' },
      { to: '/tutorials/rc-circuit', label: 'RC Time Constant Tutorial', badge: 'Guide' },
      { to: '/tutorials/active-filter', label: 'Active Sallen-Key Filter', badge: 'Guide' },
    ],
  },
  rl_lp: {
    operatingPrinciple:
      'An RL low-pass filter inserts an inductor in series with the signal path and connects a load resistor from output to ground. Faraday’s law causes inductive reactance XL = 2πfL to oppose rapid changes in current: at DC and low frequencies the inductor acts almost like a short wire passing full input voltage, whereas at high frequencies XL climbs steeply and drops excess AC ripple across the inductor winding rather than the load.',
    designInsights:
      'Real inductors exhibit winding DC resistance (DCR) and self-resonant parasitic capacitance. Below self-resonance, RL filters excel in high-current power rails (LC/RL choke smoothing) because a series inductor carries DC load current with far less voltage drop and I²R loss than an equivalent-impedance series resistor. Keep PCB return loops tight to minimize magnetic coupling into adjacent sensitive analog nodes.',
    equations: [
      'fc = R / (2 × π × L)',
      'τ = L / R  (Time Constant)',
      'H(jω) = R / (R + jωL)',
    ],
    typicalValues: [
      '15.9 kHz signal RL filter: L = 10 mH, R = 1 kΩ',
      'Switching regulator choke filter: L = 100 µH, R = 10 Ω',
      'Audio speaker woofer crossover: L = 1.6 mH, Rload = 8 Ω',
    ],
    expectedWaveform:
      'AC Sweep magnitude holds near 0 dB across low frequencies until passing fc = R/(2πL), reaching −3.01 dB with −45° phase lag at cutoff and attenuating at −20 dB/decade above fc.',
    keywords: ['rl low pass filter spice', 'inductor resistor filter', 'rl cutoff frequency', 'passive choke filter'],
    relatedLinks: [
      { to: '/circuits/rc-low-pass-filter', label: 'RC Low-Pass Filter', badge: 'Filter' },
      { to: '/circuits/lc_bp', label: 'LC Bandpass Filter', badge: 'RF' },
      { to: '/circuits/buck-converter', label: 'Buck Converter', badge: 'Power' },
      { to: '/tutorials/rlc-circuit', label: 'RLC & Inductive Filters', badge: 'Guide' },
    ],
  },
  lc_bp: {
    operatingPrinciple:
      'A series RLC bandpass filter places an inductor L and capacitor C in series ahead of a resistive load R. Below the resonant frequency f0, capacitive reactance dominates and blocks signal flow; above f0, inductive reactance dominates and attenuates the input. Right at resonance ω0 = 1/√(LC), inductive and capacitive reactances have equal magnitudes and opposite signs, canceling each other out so total impedance collapses to pure resistance R and output amplitude peaks.',
    designInsights:
      'Filter selectivity is governed by quality factor Q = (1/R)√(L/C), which equals the ratio of center frequency f0 to the −3 dB passband bandwidth BW. Lowering load/series resistance R narrows the passband and sharpens the resonant peak without shifting f0. In practical RF stages, inductor winding resistance places an upper bound on achievable Q.',
    equations: [
      'f0 = 1 / (2 × π × √(L × C))',
      'Q = (1 / R) × √(L / C) = ω0·L / R',
      'BW (−3 dB) = f0 / Q = R / (2 × π × L)',
    ],
    typicalValues: [
      '15.9 kHz narrowband lab filter: L = 10 mH, C = 10 nF, R = 100 Ω (Q = 10)',
      '455 kHz AM IF resonant strip: L = 1 mH, C ≈ 122 pF, R = 47 Ω',
      '1 kHz audio notch/bandpass demo: L = 100 mH, C = 250 nF, R = 50 Ω',
    ],
    expectedWaveform:
      'AC Sweep produces a pronounced bell-shaped bandpass peak touching 0 dB right at f0 with zero phase shift, rolling off at ±20 dB/decade on either side across −3 dB points separated by f0/Q.',
    keywords: ['lc bandpass filter', 'series rlc resonance spice', 'quality factor q simulation', 'bandpass bode plot'],
    relatedLinks: [
      { to: '/circuits/rlc-resonance', label: 'RLC Resonance Tank', badge: 'RLC' },
      { to: '/circuits/series_resonant', label: 'Series Resonant Converter', badge: 'Power' },
      { to: '/circuits/hpf', label: 'RC High-Pass Filter', badge: 'Filter' },
      { to: '/tutorials/rlc-circuit', label: 'RLC Resonance Tutorial', badge: 'Guide' },
    ],
  },
  integrator: {
    operatingPrinciple:
      'A passive RC integrator connects a series resistor R driving a grounded capacitor C whose output voltage tracks the accumulated integral of current flowing into the plates over time. When driven by a periodic square wave whose period T is substantially shorter than the time constant τ = RC, current through R stays nearly constant over each half-cycle, charging and discharging C linearly to transform square edges into clean triangular ramps.',
    designInsights:
      'To maintain linear integration error under 5%, choose τ = R × C at least 5× to 10× longer than the square wave half-period (T/2). Increasing τ improves ramp linearity at the cost of reduced peak-to-peak amplitude (approximately Vpp·T/(4τ)). For zero-loss integration across wide amplitude ranges without attenuation, use an op-amp inverting integrator instead.',
    equations: [
      'Vout(t) ≈ (1 / RC) ∫ Vin(t) dt   for T ≪ R·C',
      'τ = R × C  (Choose τ ≥ 5 × T_half for triangle output)',
      'Vcap_step(t) = V_target + (V_init − V_target) × e^(−t / RC)',
    ],
    typicalValues: [
      '1 kHz square-to-triangle shaper: R = 10 kΩ, C = 470 nF (τ = 4.7 ms)',
      '10 kHz PWM averaging DAC: R = 4.7 kΩ, C = 100 nF (τ = 470 µs)',
      'Ramp timing generator: R = 100 kΩ, C = 10 nF (τ = 1 ms)',
    ],
    expectedWaveform:
      'Transient simulation displays a bipolar or unipolar symmetric triangle-like exponential ramp across C that climbs linearly during input HIGH intervals and decays linearly during input LOW intervals.',
    keywords: ['rc integrator spice', 'square to triangle wave circuit', 'passive integrator simulation', 'rc ramp wave'],
    relatedLinks: [
      { to: '/circuits/rc-low-pass-filter', label: 'RC Low-Pass Filter', badge: 'Filter' },
      { to: '/circuits/opamp', label: 'Inverting Op-Amp', badge: 'Op-Amp' },
      { to: '/circuits/555', label: '555 Timer Astable', badge: 'Clock' },
      { to: '/tutorials/rc-circuit', label: 'RC Circuit Tutorial', badge: 'Guide' },
    ],
  },
  half_wave: {
    operatingPrinciple:
      'A half-wave rectifier uses a single PN-junction diode in series between an AC voltage source and a load resistor. Whenever the instantaneous AC input exceeds the diode forward barrier voltage (Vf ≈ 0.7 V for silicon 1N4007 or ~0.3 V for Schottky), the diode conducts and delivers positive half-cycles to the load. On negative half-cycles the diode reverse-biases and blocks current, clamping load voltage near zero.',
    designInsights:
      'Half-wave rectification yields an average DC load voltage of Vdc ≈ (Vpk − Vf)/π (about 0.318 × Vpk) and a fundamental ripple frequency equal to the AC line frequency (50 Hz or 60 Hz), requiring larger smoothing capacitors than full-wave designs. Ensure the chosen diode Peak Inverse Voltage (PIV) exceeds Vpk safely (e.g., 1N4007 handles 1000 V reverse blocking).',
    equations: [
      'Vdc (unfiltered) ≈ (Vpk − Vf) / π',
      'Vrms_load = Vpk / 2  (ideal diode)',
      'PIV_required ≥ Vpk   (Single diode blocks full negative peak)',
    ],
    typicalValues: [
      'Mains / transformer rectifier diode: 1N4007 (1 A, 1000 V)',
      'Low-loss DC blocking / solar diode: 1N5819 Schottky (Vf ≈ 0.32 V)',
      'Lab load resistor: Rload = 1 kΩ, Vin = 12 Vpk 60 Hz',
    ],
    expectedWaveform:
      'Transient output traces clean positive half-sine domes peaking ~0.7 V below Vin peak during every alternating half-cycle and resting flat at 0 V throughout every negative half-cycle.',
    keywords: ['half wave rectifier spice', '1n4007 diode simulation', 'ac to dc converter online', 'diode rectifier waveform'],
    relatedLinks: [
      { to: '/circuits/rectifier', label: 'Full-Wave Bridge Rectifier', badge: 'Power' },
      { to: '/circuits/zener', label: 'Zener Voltage Clipper', badge: 'Protection' },
      { to: '/circuits/transformer', label: 'Step-Down Transformer', badge: 'AC' },
      { to: '/tutorials/diode-rectifier', label: 'Diode Rectifier Tutorial', badge: 'Guide' },
    ],
  },
  rectifier: {
    operatingPrinciple:
      'A full-wave bridge rectifier arranges four diodes in a diamond bridge topology so that both positive and negative half-cycles of an AC input drive current through the load in the same direction. During the positive swing D1 and D4 conduct; during the negative swing D2 and D3 conduct. Adding a parallel reservoir capacitor stores charge at each peak to supply the load between cycles, converting pulsating AC into steady DC.',
    designInsights:
      'Because current flows through two series diodes on every half-cycle, output peak amplitude trails the AC peak by approximately 2 × Vf (~1.4 V for silicon 1N4007). Full-wave rectification doubles ripple frequency to 2 × f_line (100 Hz or 120 Hz), cutting required filter capacitance in half compared to half-wave circuits for the same ripple target ΔV = Iload / (2 × f × C).',
    equations: [
      'Vdc_unfiltered = 2 × (Vpk − 2·Vf) / π',
      'Vripple (pk-pk) ≈ Iload / (2 × f_line × C)',
      'PIV_per_diode ≥ Vpk − Vf',
    ],
    typicalValues: [
      'Bridge diodes: 4 × 1N4007 (or DB107 packaged bridge)',
      'Filter capacitor (500 mA load): C = 470 µF to 2200 µF electrolytic',
      'Bleeder / minimum test load: R = 100 Ω to 470 Ω',
    ],
    expectedWaveform:
      'After initial startup surge during the first quarter-cycle, load voltage locks near Vpk − 1.4 V with a tight 120 Hz sawtooth ripple whose droop narrows visibly when increasing filter capacitance C.',
    keywords: ['full wave bridge rectifier spice', 'capacitor filter ripple calculation', '4 diode bridge simulator', 'ac dc power supply'],
    relatedLinks: [
      { to: '/circuits/half-wave-rectifier', label: 'Half-Wave Rectifier', badge: 'Power' },
      { to: '/circuits/vreg_5v', label: '5V Linear Voltage Regulator', badge: 'Regulator' },
      { to: '/circuits/transformer', label: 'Step-Down Transformer', badge: 'AC' },
      { to: '/tutorials/power-supply', label: 'Linear Power Supply Tutorial', badge: 'Guide' },
    ],
  },
  transformer: {
    operatingPrinciple:
      'An ideal two-winding iron-core transformer couples primary and secondary coils magnetically so time-varying primary current induces an alternating EMF across the secondary winding proportional to the turns ratio n = N1/N2. In a 10:1 step-down power transformer fed by 120 V AC, secondary amplitude steps down tenfold to 12 V while available secondary current scales up tenfold under conservation of power, providing galvanic isolation.',
    designInsights:
      'Always connect the secondary return path to SPICE ground (node 0) or bridge high-value 1 MΩ isolation resistors across windings in SPICE so the secondary loop does not produce a singular matrix floating-node error. Primary magnetization inductance must present high reactance Xm = 2πfL1 at 50/60 Hz to keep no-load magnetizing current small.',
    equations: [
      'V_secondary / V_primary = N2 / N1 = √(L2 / L1)',
      'I_secondary / I_primary ≈ N1 / N2  (ideal coupling k ≈ 1)',
      'Z_reflected = (N1 / N2)² × Z_load',
    ],
    typicalValues: [
      'Mains 120V to 12V lab transformer: N1:N2 = 10:1 (L1 = 100 mH, L2 = 1 mH)',
      '230V to 12V dual rail transformer: N1:N2 ≈ 19:1',
      'Audio impedance matching (600Ω to 8Ω): N1:N2 ≈ 8.66:1',
    ],
    expectedWaveform:
      'Transient waveforms show both primary and secondary sine waves perfectly in-phase (or 180° inverted depending on dot polarity), with secondary peak exactly equal to Vprimary / ratio.',
    keywords: ['transformer spice model', 'step down transformer simulation', 'turns ratio magnetic coupling', 'isolation transformer online'],
    relatedLinks: [
      { to: '/circuits/full-wave-rectifier', label: 'Bridge Rectifier + Filter', badge: 'Power' },
      { to: '/circuits/vreg_5v', label: '5V Linear Voltage Regulator', badge: 'Regulator' },
      { to: '/tutorials/power-supply', label: 'Power Supply Design Tutorial', badge: 'Guide' },
      { to: '/circuits/zener_reg', label: 'Zener Voltage Regulator', badge: 'Power' },
    ],
  },
  opamp: {
    operatingPrinciple:
      'An inverting operational amplifier applies the input signal through input resistor R1 to the inverting input (−) while grounding the non-inverting input (+). High open-loop gain drives the op-amp output to whatever voltage pulls the inverting terminal to 0 V (“virtual ground”) via feedback resistor R2. Because virtually zero current enters the op-amp pin itself, all input current Vin/R1 flows directly through R2, yielding closed-loop gain Av = −R2/R1.',
    designInsights:
      'Input impedance seen by the signal source equals R1, so avoid overly small R1 values (< 1 kΩ) unless buffering low-impedance transducers. Keep feedback resistor R2 within 10 kΩ–100 kΩ to stay clear of both excessive thermal noise (> 1 MΩ) and excessive op-amp output current draw. If peak Vin × |Av| exceeds the op-amp supply rails (±15 V), symmetrical hard clipping occurs.',
    equations: [
      'Av = Vout / Vin = −Rf / Rin',
      'Zin ≈ Rin  (due to virtual ground at IN−)',
      'Bandwidth ≈ GBW / (1 + Rf / Rin)',
    ],
    typicalValues: [
      'Gain Av = −10 amplifier: Rin = 10 kΩ, Rf = 100 kΩ',
      'Unity-gain phase inverter (Av = −1): Rin = 10 kΩ, Rf = 10 kΩ',
      'Low-noise audio preamp (Av = −22): Rin = 1 kΩ, Rf = 22 kΩ',
    ],
    expectedWaveform:
      'Transient output renders an amplified sinusoid strictly 180° out of phase with Vin (peaks match troughs) with exact peak amplitude |Av| × Vpk as long as output remains inside the op-amp rails.',
    keywords: ['inverting op amp simulation', 'virtual ground op amp spice', 'negative feedback gain formula', 'op amp transient waveform'],
    relatedLinks: [
      { to: '/circuits/comparator', label: 'Voltage Comparator', badge: 'Op-Amp' },
      { to: '/circuits/schmitt', label: 'Schmitt Trigger Oscillator', badge: 'Hysteresis' },
      { to: '/circuits/wien', label: 'Wien Bridge Oscillator', badge: 'Sine' },
      { to: '/tutorials/op-amp', label: 'Op-Amp Tutorial', badge: 'Guide' },
      { to: '/tutorials/inverting-op-amp', label: 'Inverting Op-Amp Deep Dive', badge: 'Guide' },
    ],
  },
  ce_amp: {
    operatingPrinciple:
      'A Common-Emitter NPN BJT amplifier uses a resistive base voltage divider (R1, R2) and an emitter resistor Re to establish a rock-solid DC collector quiescent current (Q-point) insensitive to transistor β variations. An AC input coupled through a blocking capacitor modulates Vbe around ~0.65 V, driving amplified inverted current swings across collector resistor Rc. Bypassing Re with a large emitter capacitor Ce restores full small-signal AC gain −gm·(Rc ∥ RL).',
    designInsights:
      'Set divider current roughly 10× greater than DC base current (Ic/β) for stable temperature biasing, and allocate roughly 10% of Vcc across emitter resistor Re for negative DC feedback. Removing bypass capacitor Ce reduces voltage gain sharply to approximately −Rc/Re while raising input impedance and linearizing distortion across larger signals.',
    equations: [
      'Av (bypassed) ≈ −(Rc ∥ Rload) / re,   where re ≈ 26 mV / Ic',
      'Av (unbypassed) ≈ −(Rc ∥ Rload) / (Re + re)',
      'Vb ≈ Vcc × R2 / (R1 + R2),   Ic ≈ (Vb − 0.7 V) / Re',
    ],
    typicalValues: [
      'Class-A small-signal 12V stage: 2N3904, R1 = 47 kΩ, R2 = 10 kΩ, Rc = 2.2 kΩ, Re = 470 Ω',
      'Coupling / bypass electrolytics: Cin = Cout = 10 µF, Ce = 47 µF',
      'Small-signal test input: 20 mVpk @ 1 kHz sine',
    ],
    expectedWaveform:
      'The collector waveform swings smoothly around its quiescent DC bias point (~5–7 V) 180° out of phase with Vin, while AC-coupled load voltage swings symmetrically around 0 V with high voltage gain.',
    keywords: ['common emitter amplifier spice', '2n3904 bjt biasing simulation', 'emitter bypass capacitor gain', 'class a bjt transient'],
    relatedLinks: [
      { to: '/circuits/npn_amp', label: 'NPN Transistor Bias', badge: 'BJT' },
      { to: '/circuits/pnp_amp', label: 'PNP Transistor Amplifier', badge: 'BJT' },
      { to: '/circuits/cb_amp', label: 'Common-Base Amplifier', badge: 'RF' },
      { to: '/tutorials/transistor-amplifier', label: 'BJT Amplifier Tutorial', badge: 'Guide' },
    ],
  },
  npn_amp: {
    operatingPrinciple:
      'This discrete NPN common-emitter stage demonstrates how forward-biasing the base-emitter junction sets an active collector current Ic = β·Ib inside the forward-active region between cutoff and saturation. AC small-signal variations injected into the base cause large collector current excursions through collector resistor Rc, converting tiny millivolt input swings into multi-volt inverted collector voltage excursions.',
    designInsights:
      'Always design the DC operating point near Vce ≈ Vcc/2 so positive and negative AC half-cycles have equal headroom before hitting cutoff (Vce → Vcc) or saturation (Vce → 0.2 V). Overdriving input amplitude past ~25 mVpk reveals exponential BJT transconductance distortion unless local emitter degeneration feedback is added.',
    equations: [
      'Ic = β × Ib  (Forward-Active Region)',
      'Vce = Vcc − Ic × Rc',
      'Av = −gm × Rc,   gm = Ic / VT  (VT ≈ 25.8 mV @ 300 K)',
    ],
    typicalValues: [
      'General NPN transistor: 2N3904 (β ≈ 200–400) or 2N2222',
      'Collector load: Rc = 1 kΩ – 4.7 kΩ @ Vcc = 9 V – 12 V',
      'Base bias current target: Ib ≈ 10 µA – 50 µA',
    ],
    expectedWaveform:
      'Output oscillates in anti-phase relative to the base drive, centered on the DC collector operating voltage (~Vcc/2), demonstrating linear amplification cleanly before soft clipping.',
    keywords: ['npn transistor bias spice', 'bjt q point calculation', '2n3904 spice model', 'active region amplifier'],
    relatedLinks: [
      { to: '/circuits/common-emitter-amplifier', label: 'Common-Emitter Amp', badge: 'BJT' },
      { to: '/circuits/pnp_amp', label: 'PNP Transistor Amplifier', badge: 'BJT' },
      { to: '/circuits/cb_amp', label: 'Common-Base Amplifier', badge: 'BJT' },
      { to: '/tutorials/transistor-amplifier', label: 'Transistor Tutorial', badge: 'Guide' },
    ],
  },
  comparator: {
    operatingPrinciple:
      'An open-loop op-amp or dedicated voltage comparator directly contrasts two analog voltages at its non-inverting (+) and inverting (−) inputs. Because open-loop gain exceeds 100,000, even a few microvolts of difference drives the output solidly against either the positive supply rail (when V+ > V−) or the negative rail (when V+ < V−). This turns analog ramp, triangle, or sine waveforms into sharp digital logic level transitions.',
    designInsights:
      'Unlike linear amplifiers, comparators intentionally operate without negative feedback and should avoid linear-region oscillation caused by noisy inputs near the threshold. Dedicated comparators like LM393 or LM311 switch microseconds faster than general-purpose op-amps (such as LM741) and provide open-collector outputs needing a pull-up resistor to match 3.3 V or 5 V MCU logic rails.',
    equations: [
      'Vout = V_high  if  V(+) > V(−)',
      'Vout = V_low   if  V(+) < V(−)',
      'Duty Cycle = (T_above_ref / T_period) × 100%',
    ],
    typicalValues: [
      'Comparator reference divider: 2 × 10 kΩ (2.5 V from 5 V rail)',
      'Open-collector pull-up (LM393/LM311): Rpu = 2.2 kΩ – 10 kΩ',
      'Small hysteresis anti-chatter feedback: Rfb = 470 kΩ',
    ],
    expectedWaveform:
      'As the sinusoidal or triangular input sweeps past the DC reference threshold, output snaps almost vertically between positive and negative saturation rails, producing a rectangular square waveform.',
    keywords: ['voltage comparator circuit spice', 'zero crossing detector simulation', 'op amp comparator threshold', 'analog to digital comparator'],
    relatedLinks: [
      { to: '/circuits/schmitt', label: 'Schmitt Trigger Oscillator', badge: 'Hysteresis' },
      { to: '/circuits/inverting-op-amp', label: 'Inverting Op-Amp', badge: 'Op-Amp' },
      { to: '/circuits/555-timer-astable', label: '555 Timer Astable', badge: 'Pulse' },
      { to: '/tutorials/op-amp', label: 'Op-Amp Applications Tutorial', badge: 'Guide' },
    ],
  },
  zener: {
    operatingPrinciple:
      'A Zener clipper places a Zener diode (or opposing Zener pair) across the output through a current-limiting series resistor. In forward bias, the Zener clamps at roughly −0.7 V just like a normal silicon diode; in reverse bias, once signal amplitude crosses the calibrated Zener avalanche/Zener voltage Vz (e.g., 5.1 V), the diode enters steep reverse breakdown and shunts excess current away from the load to protect sensitive inputs.',
    designInsights:
      'Size series resistor Rs high enough that peak input current (Vpk − Vz)/Rs stays well inside the Zener power rating Pz = Vz × Iz, yet low enough to stay above the diode knee current Izk (~1–5 mA) so clipping stays flat and crisp. Two Zeners wired cathode-to-cathode (back-to-back) form a symmetrical ±(Vz + 0.7 V) bipolar waveform limiter.',
    equations: [
      'Vout_pos ≤ +Vz  (reverse breakdown clamp)',
      'Vout_neg ≥ −0.7 V  (forward diode clamp, single Zener)',
      'Iz_max = (Vin_peak − Vz) / R_series',
    ],
    typicalValues: [
      '5.1 V logic protection Zener: 1N4733A (1 W, Vz = 5.1 V)',
      '3.3 V MCU ADC input clamp: BZX55C3V3 (500 mW)',
      'Current-limiting series resistor: Rs = 220 Ω – 1 kΩ',
    ],
    expectedWaveform:
      'A tall 10 Vpk sine wave passes unchanged in its center crossing, cleanly slices flat at +5.1 V on positive peaks, and clamps near −0.7 V on negative half-cycles.',
    keywords: ['zener diode clipper spice', 'voltage clamping circuit simulation', 'overvoltage protection diode', '1n4733a spice'],
    relatedLinks: [
      { to: '/circuits/zener_reg', label: 'Zener Voltage Regulator', badge: 'Power' },
      { to: '/circuits/half-wave-rectifier', label: 'Half-Wave Rectifier', badge: 'Diode' },
      { to: '/circuits/vdivider', label: 'Voltage Divider', badge: 'DC' },
      { to: '/tutorials/diode-rectifier', label: 'Diode Circuits Tutorial', badge: 'Guide' },
    ],
  },
  vdivider: {
    operatingPrinciple:
      'A resistive voltage divider connects two series resistors (R1 top, R2 bottom) across a supply Vin and taps the center node. By Ohm’s law, identical current I = Vin/(R1 + R2) passes through both resistors when unloaded, scaling the output node directly by the ratio R2/(R1 + R2). It forms the simplest method for generating ADC reference points, sensor bridges, and BJT/MOSFET bias potentials.',
    designInsights:
      'Any finite load resistance RL connected across Vout parallels R2 (Req = R2 ∥ RL), dragging output voltage down—keep divider resistance at least 10× smaller than load impedance, or buffer Vout with an op-amp voltage follower. Lower resistance pairs reject noise better at the cost of continuous quiescent power dissipation P = Vin²/(R1 + R2).',
    equations: [
      'Vout = Vin × R2 / (R1 + R2)',
      'Rth (Thévenin impedance) = (R1 × R2) / (R1 + R2)',
      'Loaded Vout = Vin × (R2 ∥ RL) / (R1 + (R2 ∥ RL))',
    ],
    typicalValues: [
      '1:2 precision voltage halver: R1 = 10 kΩ, R2 = 10 kΩ',
      '5 V to 3.3 V logic level shifter: R1 = 1.8 kΩ, R2 = 3.3 kΩ',
      '12 V battery sense for 3.3 V ADC: R1 = 30 kΩ, R2 = 10 kΩ',
    ],
    expectedWaveform:
      'DC Sweep ramps input voltage linearly from 0 V to max while Vout climbs as a straight diagonal line whose slope equals R2/(R1 + R2).',
    keywords: ['voltage divider spice simulation', 'resistor divider formula', 'thevenin loading effect', 'voltage divider dc sweep'],
    relatedLinks: [
      { to: '/circuits/zener_reg', label: 'Zener Voltage Regulator', badge: 'Power' },
      { to: '/tools/voltage-divider', label: 'Voltage Divider Calculator', badge: 'Tool' },
      { to: '/tutorials/voltage-divider', label: 'Voltage Divider Tutorial', badge: 'Guide' },
      { to: '/tutorials/wheatstone-bridge', label: 'Wheatstone Bridge Tutorial', badge: 'Guide' },
    ],
  },
  mosfet_sw: {
    operatingPrinciple:
      'An N-channel enhancement MOSFET operates as a voltage-controlled solid-state switch in low-side configuration (load between +Vdd and Drain, Source tied to Ground). Below threshold voltage Vth (~2.1 V for 2N7000 or ~3.6 V for IRF540), no conductive inversion channel exists and drain resistance exceeds megaohms. Raising gate-to-source voltage Vgs cleanly above Vth forms a low-resistance channel Rds(on), pulling the drain node sharply toward 0 V and energizing the load.',
    designInsights:
      'Because the insulated SiO2 gate draws practically zero steady DC current, logic pins easily drive small MOSFETs, though power MOSFETs have substantial gate charge Qg and benefit from low-ohm series gate resistors (10–100 Ω) plus a 10 kΩ gate pull-down resistor to prevent floating turn-on during MCU reset. When switching inductive loads like relays or motors, always fit a flyback diode across the coil.',
    equations: [
      'Id = 0   when  Vgs < Vth  (Cutoff / OFF)',
      'Id ≈ μ·Cox·(W/L)·[(Vgs − Vth)·Vds − Vds²/2]  (Triode / Ohmic ON)',
      'P_conduction = Id² × Rds(on)',
    ],
    typicalValues: [
      'Small signal logic switch: 2N7000 (Vth ≈ 2.1 V, 200 mA)',
      'Medium power motor/LED driver: IRF540N / IRLZ44N',
      'Gate pull-down resistor: Rgs = 10 kΩ – 100 kΩ',
    ],
    expectedWaveform:
      'Sweeping Vgate from 0 V to 5 V holds Vdrain flat at Vdd until Vgate reaches Vth (~2.1 V), at which point Vdrain plunges sharply toward ground as the transistor saturates into conduction.',
    keywords: ['mosfet switch simulation spice', '2n7000 switching curve', 'low side nmos switch', 'threshold voltage vth transfer curve'],
    relatedLinks: [
      { to: '/circuits/mosfet_inv', label: 'MOSFET Inverter (CMOS)', badge: 'Digital' },
      { to: '/circuits/buck-converter', label: 'Buck Converter', badge: 'Power' },
      { to: '/tutorials/mosfet-switch', label: 'MOSFET Switch Tutorial', badge: 'Guide' },
      { to: '/circuits/common-emitter-amplifier', label: 'Common-Emitter Amp', badge: 'Analog' },
    ],
  },
  schmitt: {
    operatingPrinciple:
      'An op-amp relaxation oscillator combines positive feedback hysteresis (Schmitt trigger) with an RC charging network on the inverting input. Because positive feedback splits the switching threshold into an upper trip point VUT and lower trip point VLT, output snaps HIGH and charges capacitor C upward until hitting VUT, then immediately flips LOW and discharges C downward to VLT—creating a self-sustaining square/triangle oscillation without external clocks.',
    designInsights:
      'Setting equal positive-feedback resistors creates symmetric hysteresis thresholds ±Vsat/2, tying oscillation period directly to τ = R·C. True hysteresis makes Schmitt triggers immune to input noise near transition regions, making them essential both for self-starting oscillators and for hardware switch debouncing.',
    equations: [
      'β = R1 / (R1 + R2),   VUT = +β·Vsat,   VLT = −β·Vsat',
      'T_osc = 2 × R × C × ln((1 + β) / (1 − β))',
      'f_osc ≈ 1 / (2.2 × R × C)   when β = 0.5',
    ],
    typicalValues: [
      'Feedback hysteresis divider: R1 = 10 kΩ, R2 = 10 kΩ (β = 0.5)',
      'Timing RC network: Rt = 10 kΩ, Ct = 100 nF',
      'Supply rails: ±5 V or +5 V single-supply with mid-rail reference',
    ],
    expectedWaveform:
      'Output generates crisp square transitions between upper and lower rails while the inverting input oscillates as an exponential triangle ramp bounded precisely between VLT and VUT.',
    keywords: ['schmitt trigger oscillator spice', 'op amp relaxation oscillator', 'hysteresis comparator simulation', 'vut vlt thresholds'],
    relatedLinks: [
      { to: '/circuits/comparator', label: 'Voltage Comparator', badge: 'Op-Amp' },
      { to: '/circuits/555-timer-astable', label: '555 Timer Astable', badge: 'Oscillator' },
      { to: '/circuits/wien', label: 'Wien Bridge Oscillator', badge: 'Sine' },
      { to: '/tutorials/schmitt-trigger', label: 'Schmitt Trigger Tutorial', badge: 'Guide' },
    ],
  },
  mosfet_inv: {
    operatingPrinciple:
      'An NMOS resistive-load inverter forms the foundational digital NOT logic gate at the transistor level. An enhancement-mode N-MOSFET connects between output and ground while a drain pull-up resistor ties the output up to +5 V VDD. Driving the gate LOW (0 V < Vth) cuts off the transistor so the pull-up resistor raises Vout to HIGH (+5 V); driving the gate HIGH (+5 V > Vth) turns the MOSFET solidly ON, pulling Vout LOW (< 0.2 V).',
    designInsights:
      'Notice the speed-power trade-off inherent to resistive-load NMOS logic: lowering pull-up resistor RD charges capacitive loads faster for sharper rising edges, yet increases static DC power dissipation P = VDD²/RD whenever the output sits LOW. CMOS inverters replace RD with a complementary PMOS transistor to eliminate static DC current altogether.',
    equations: [
      'Vin = 0 V (< Vth)  ⇒  M1 OFF  ⇒  Vout = VDD (+5 V)',
      'Vin = +5 V (> Vth) ⇒  M1 ON   ⇒  Vout ≈ VDD × Rds(on) / (RD + Rds(on))',
      'Static Low Power P_low ≈ VDD² / RD',
    ],
    typicalValues: [
      'Switching MOSFET: 2N7000 (Vth ≈ 2.1 V)',
      'Pull-up resistor: RD = 1 kΩ – 10 kΩ @ VDD = 5 V',
      'Clock drive: 0–5 V square wave @ 1 kHz – 50 kHz',
    ],
    expectedWaveform:
      'Transient simulation displays a crisp 0–5 V inverted square wave strictly opposite in phase to the 1 kHz input clock, with sharp fast falling edges and classic RC exponential pull-up rising edges.',
    keywords: ['mosfet inverter spice', 'nmos logic not gate', 'digital transistor switch simulation', '2n7000 inverter'],
    relatedLinks: [
      { to: '/circuits/mosfet-switch', label: 'MOSFET Switch', badge: 'MOSFET' },
      { to: '/tutorials/logic-gates', label: 'Digital Logic Gates Tutorial', badge: 'Guide' },
      { to: '/tutorials/mosfet-switch', label: 'MOSFET Switching Tutorial', badge: 'Guide' },
      { to: '/circuits/common-emitter-amplifier', label: 'Common-Emitter Amp', badge: 'Analog' },
    ],
  },
  '555': {
    operatingPrinciple:
      'In astable (free-running) mode, the 555 timer’s internal voltage divider establishes trigger (1/3 Vcc) and threshold (2/3 Vcc) references for dual comparators driving an internal RS flip-flop. External capacitor C1 charges through R1 + R2 toward Vcc until crossing 2/3 Vcc, turning on the open-collector Discharge pin 7 so C1 discharges through R2 down to 1/3 Vcc. This cyclic charge/discharge produces a self-timed square wave.',
    designInsights:
      'Always bypass control pin 5 (CON) to ground through a 10 nF ceramic capacitor to prevent power-supply noise from jittering the internal 2/3 Vcc comparator threshold. Standard NE555 duty cycles are strictly >50% because charge travels through R1+R2 while discharge flows only through R2; make R2 much larger than R1 (or bypass R2 with a signal diode) for near-50% symmetry.',
    equations: [
      'f = 1.44 / ((R1 + 2 × R2) × C)',
      't_high = 0.693 × (R1 + R2) × C,   t_low = 0.693 × R2 × C',
      'Duty Cycle = (R1 + R2) / (R1 + 2 × R2)',
    ],
    typicalValues: [
      '1 Hz LED flasher: R1 = 10 kΩ, R2 = 100 kΩ, C = 10 µF (f ≈ 0.69 Hz)',
      '~1 kHz audio tone source: R1 = 1 kΩ, R2 = 6.8 kΩ, C = 100 nF',
      'Pin 5 control decoupling: Ccon = 10 nF',
    ],
    expectedWaveform:
      'Pin 3 alternates cleanly between ~0 V and ~Vcc in square pulses while timing capacitor C1 sweeps exponentially back and forth between exact 1/3 Vcc and 2/3 Vcc sawtooth bounds.',
    keywords: ['555 astable oscillator spice', 'ne555 timer simulation', '555 frequency duty cycle', 'free running 555'],
    relatedLinks: [
      { to: '/circuits/555-timer-astable', label: '555 Timer Full Guide', badge: '555' },
      { to: '/tools/555-timer', label: '555 Frequency Calculator', badge: 'Tool' },
      { to: '/tutorials/555-timer', label: '555 Timer Tutorial', badge: 'Guide' },
      { to: '/tutorials/pwm-circuit', label: 'PWM with 555 Timer', badge: 'Guide' },
    ],
  },
  wien: {
    operatingPrinciple:
      'A Wien bridge oscillator pairs a non-inverting op-amp gain stage with a series-parallel RC lead-lag reactive bridge network. At the resonant frequency f0 = 1/(2πRC), the reactive bridge introduces precisely zero phase shift and attenuates the signal by exactly 1/3. Satisfying the Barkhausen oscillation criterion requires closed-loop non-inverting amplifier gain Av = 1 + Rf/Rg ≥ 3 to launch and sustain pure sinusoidal oscillation.',
    designInsights:
      'In practical designs, slightly exceeding gain 3.0 (e.g., Rf = 22 kΩ, Rg = 10 kΩ ⇒ Av = 3.2) guarantees oscillation builds reliably from numeric/thermal startup noise, while slightly exceeding 3.0 without soft automatic gain control eventually clips peaks softly near supply rails. Adding anti-parallel diodes or a JFET AGC stabilizes total harmonic distortion below 1%.',
    equations: [
      'f0 = 1 / (2 × π × R × C)   (when R1 = R2 = R, C1 = C2 = C)',
      'Feedback fraction β(f0) = 1 / 3,   φ(f0) = 0°',
      'Barkhausen condition: Av = 1 + (Rf / Rg) ≥ 3',
    ],
    typicalValues: [
      '1.59 kHz laboratory sine oscillator: R1 = R2 = 10 kΩ, C1 = C2 = 10 nF',
      'Gain bridge resistors: Rf = 22 kΩ, Rg = 10 kΩ (Av = 3.2)',
      'Op-amp supplies: ±15 V dual rail (LM741 / TL072)',
    ],
    expectedWaveform:
      'Following a brief startup buildup envelope over several milliseconds, the op-amp output stabilizes into a continuous, low-distortion sine wave oscillating at f0 = 1/(2πRC).',
    keywords: ['wien bridge oscillator spice', 'sine wave oscillator simulation', 'barkhausen criterion gain 3', 'op amp sine generator'],
    relatedLinks: [
      { to: '/circuits/schmitt', label: 'Schmitt Trigger Oscillator', badge: 'Oscillator' },
      { to: '/circuits/opamp', label: 'Inverting Op-Amp', badge: 'Op-Amp' },
      { to: '/tutorials/wien-bridge-oscillator', label: 'Wien Bridge Oscillator Tutorial', badge: 'Guide' },
      { to: '/tutorials/colpitts-oscillator', label: 'Colpitts LC Oscillator', badge: 'Guide' },
    ],
  },
  pnp_amp: {
    operatingPrinciple:
      'A PNP common-emitter amplifier mirrors the NPN topology with reversed supply polarities and current directions: the emitter connects toward the positive supply rail through Re while the collector sinks current down into Rc toward ground. Biasing the base roughly 0.65 V below the emitter turns the PNP device active; positive-going base excursions decrease forward Veb and raise collector voltage toward ground.',
    designInsights:
      'PNP transistors pair naturally with NPN counterparts in complementary Class-AB push-pull audio amplifiers, current mirrors referenced to VCC, and high-side power switches where loads must stay grounded. When reading PNP bias spreadsheets, always measure Veb (Emitter-to-Base) and Vec rather than Vbe so signs stay intuitive.',
    equations: [
      'Ie = Ib + Ic,   Ic = β × Ib',
      'Veb_active ≈ +0.65 V (Base more negative than Emitter)',
      'Av ≈ −(Rc ∥ RL) / (re + Re_unbypassed)',
    ],
    typicalValues: [
      'Complementary general-purpose PNP: 2N3906 or 2N2907 / BC557',
      'Medium-power complementary PNP: BD140 / TIP32C',
      'Bias divider @ 12 V: Re = 1 kΩ, Rc = 2.2 kΩ',
    ],
    expectedWaveform:
      'Transient output fluctuates cleanly around the DC collector quiescent operating point with inverted AC signal amplification complementary to an NPN stage.',
    keywords: ['pnp transistor amplifier spice', '2n3906 common emitter simulation', 'pnp biasing negative supply', 'complementary bjt'],
    relatedLinks: [
      { to: '/circuits/common-emitter-amplifier', label: 'NPN Common-Emitter Amp', badge: 'BJT' },
      { to: '/circuits/npn_amp', label: 'NPN Transistor Bias', badge: 'BJT' },
      { to: '/circuits/cb_amp', label: 'Common-Base Amplifier', badge: 'RF' },
      { to: '/tutorials/transistor-amplifier', label: 'BJT Amplifier Tutorial', badge: 'Guide' },
    ],
  },
  cb_amp: {
    operatingPrinciple:
      'In the Common-Base BJT configuration, the base terminal is clamped AC-to-ground through a low-impedance bypass capacitor while the input signal drives the emitter and the amplified output is taken from the collector. Because the base isolates collector output from emitter input, the Miller capacitance multiplication disappears, providing exceptional high-frequency stability and zero phase inversion between input and output.',
    designInsights:
      'Common-base stages exhibit very low input impedance (Zin ≈ re ≈ 26 Ω at Ic = 1 mA) alongside high output impedance (~Rc), making them ideal for matching 50 Ω coax RF antennas or forming the upper transistor of a wideband cascode amplifier. Because emitter and collector currents are nearly equal (α ≈ 0.99), current gain is close to unity while voltage gain Av ≈ +Rc/re can exceed 100.',
    equations: [
      'Av ≈ +gm × (Rc ∥ RL) = +(Rc ∥ RL) / re   (Non-inverting!)',
      'Ai = α = β / (β + 1) ≈ 0.99',
      'Zin ≈ re ∥ Re  (Typically 15 Ω – 50 Ω)',
    ],
    typicalValues: [
      'RF / small-signal transistor: 2N3904 or 2N2222',
      'Base AC bypass capacitor: Cb = 10 µF (keeps base firmly at AC 0 V)',
      'Collector load Rc = 2.2 kΩ, emitter bias Re = 1 kΩ',
    ],
    expectedWaveform:
      'Output voltage at the collector swings strongly in-phase (0° phase shift, non-inverted) relative to the small-signal emitter drive.',
    keywords: ['common base bjt amplifier spice', 'non inverting transistor amp', 'rf common base low input impedance', 'cascode stage'],
    relatedLinks: [
      { to: '/circuits/common-emitter-amplifier', label: 'Common-Emitter Amp', badge: 'BJT' },
      { to: '/circuits/pnp_amp', label: 'PNP Transistor Amplifier', badge: 'BJT' },
      { to: '/circuits/lc_bp', label: 'LC Bandpass Filter', badge: 'RF' },
      { to: '/tutorials/transistor-amplifier', label: 'Transistor Circuits Tutorial', badge: 'Guide' },
    ],
  },
  vreg_5v: {
    operatingPrinciple:
      'A fixed +5 V linear regulator (such as the classic 7805 or an equivalent error-amp + pass element subcircuit) monitors its output voltage against an internal bandgap reference and dynamically varies its series pass impedance to hold Vout fixed at +5.00 V despite rising input ripple or varying load currents. Input and output bypass capacitors suppress line transients and guarantee feedback loop stability.',
    designInsights:
      'Standard 7805 linear regulators require at least ~2.0 V of input-to-output dropout headroom (Vin ≥ 7.0 V) to maintain regulation. Any excess voltage (Vin − Vout) × Iload dissipates continuously as heat inside the package; for high input voltages or currents exceeding ~500 mA, consider adding a heatsink or switching to a synchronous Buck DC-DC converter.',
    equations: [
      'Vout = 5.00 V   for  Vin ≥ Vout + V_dropout (≈ 7.0 V)',
      'P_dissipated = (Vin − Vout) × Iload + Vin × Iq',
      'Efficiency η ≈ (Vout / Vin) × 100%',
    ],
    typicalValues: [
      'Regulator IC: LM7805 (+5 V) / AMS1117-3.3 (+3.3 V LDO)',
      'Input stability cap: Cin = 0.33 µF – 10 µF',
      'Output transient cap: Cout = 1 µF – 100 µF',
    ],
    expectedWaveform:
      'DC Sweep shows Vout rising linearly behind Vin − Vdropout during under-voltage startup, then locking completely flat at 5.00 V from Vin ≈ 7 V up to 15 V+.',
    keywords: ['7805 voltage regulator spice', '5v linear regulator circuit', 'dropout voltage curve', 'fixed 5v supply simulation'],
    relatedLinks: [
      { to: '/circuits/zener_reg', label: 'Zener Voltage Regulator', badge: 'Power' },
      { to: '/circuits/full-wave-rectifier', label: 'Bridge Rectifier + Filter', badge: 'Power' },
      { to: '/circuits/buck-converter', label: 'PWM Buck Converter', badge: 'Switching' },
      { to: '/tutorials/power-supply', label: 'Power Supply Design Tutorial', badge: 'Guide' },
    ],
  },
  zener_reg: {
    operatingPrinciple:
      'A Zener shunt regulator connects a current-limiting resistor Rs in series with the unregulated DC input and places a reverse-biased Zener diode in parallel with the load. Whenever input voltage exceeds Vz, the Zener enters reverse avalanche/Zener breakdown and draws whatever shunt current is required to drop (Vin − Vz) across Rs while holding output voltage regulated close to Vz.',
    designInsights:
      'Rs must satisfy two opposite constraints: small enough that under minimum Vin and maximum load current the Zener still receives Iz_min (~2–5 mA) to stay firmly in breakdown, yet large enough that under maximum Vin and zero load (when all current dumps into the diode!) power Pz = Vz × (Vin_max − Vz)/Rs remains safely below the diode wattage limit.',
    equations: [
      'I_total = (Vin − Vz) / Rs = I_zener + I_load',
      'Rs_max = (Vin_min − Vz) / (Iload_max + Iz_min)',
      'Pz_max = Vz × ((Vin_max − Vz) / Rs − Iload_min)',
    ],
    typicalValues: [
      '5.1 V regulator diode: 1N4733A (1 W, Vz = 5.1 V)',
      'Series drop resistor (12 V → 5.1 V): Rs = 220 Ω – 470 Ω',
      'Small load resistor: RL = 470 Ω – 2.2 kΩ',
    ],
    expectedWaveform:
      'Under DC Sweep, output rises proportionally with Vin*(RL/(Rs+RL)) up to the Zener knee around 5.1 V, then flattens firmly across the breakdown plateau with mild slope set by dynamic Zener resistance Rz.',
    keywords: ['zener diode voltage regulator spice', 'shunt regulator design equations', '1n4733a simulation', 'dc sweep zener breakdown'],
    relatedLinks: [
      { to: '/circuits/zener', label: 'Zener Voltage Clipper', badge: 'Protection' },
      { to: '/circuits/vreg_5v', label: '5V Linear Voltage Regulator', badge: 'Regulator' },
      { to: '/circuits/voltage-divider', label: 'Voltage Divider', badge: 'Basic' },
      { to: '/tutorials/power-supply', label: 'Power Supply Tutorial', badge: 'Guide' },
    ],
  },
  series_resonant: {
    operatingPrinciple:
      'A half-bridge Series Resonant Converter (SRC) alternates two power MOSFETs at high frequency (near fr = 1/(2π√(Lr·Cs))) to drive a bipolar square wave into a series LC resonant tank coupled into a full-wave bridge rectifier and filter capacitor. Because current flows sinusoidally around resonance rather than in hard rectangular pulses, transistors achieve Zero-Current Switching (ZCS) or Zero-Voltage Switching (ZVS), slashing switching losses.',
    designInsights:
      'Operating slightly above series resonant frequency fr places the LC tank in inductive lag, guaranteeing ZVS turn-on of the MOSFETs without body-diode reverse-recovery spikes. Vary switching frequency upward above resonance to decrease voltage gain under lighter load conditions, or lock near 1:1 tank ratio for maximum efficiency isolated DC-DC buses.',
    equations: [
      'fr = 1 / (2 × π × √(Lr × Cs))',
      'Z0 (characteristic impedance) = √(Lr / Cs)',
      'Q = Z0 / R_ac,   R_ac = (8 / π²) × Rload',
    ],
    typicalValues: [
      '24 V → 12 V half-bridge tank: Lr = 100 µH, Cs = 47 nF (fr ≈ 73.4 kHz)',
      'Half-bridge switches: 2 × IRF540N / low-Qg power NMOS',
      'Output rectifier & bulk cap: Fast recovery bridge + 47 µF – 220 µF',
    ],
    expectedWaveform:
      'Resonant tank current shapes into clean smooth sinusoids at switching transitions while the output capacitor climbs steadily from 0 V and regulates smoothly near Vdc/2 (~12 V from a 24 V bus).',
    keywords: ['series resonant converter spice', 'llc resonant tank simulation', 'zvs zero voltage switching', 'dc dc resonant converter'],
    relatedLinks: [
      { to: '/circuits/buck-converter', label: 'PWM Buck Converter', badge: 'Power' },
      { to: '/circuits/rlc-resonance', label: 'RLC Resonance Tank', badge: 'RLC' },
      { to: '/circuits/full-wave-rectifier', label: 'Bridge Rectifier + Filter', badge: 'Rectifier' },
      { to: '/tutorials/buck-converter', label: 'DC-DC Buck Converter Tutorial', badge: 'Guide' },
    ],
  },
};
