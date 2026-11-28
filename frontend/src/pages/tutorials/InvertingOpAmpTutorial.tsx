import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'inverting-op-amp',
  title: 'Inverting Op-Amp Tutorial — Virtual Ground, Gain Formula & Clipping | NodeSim',
  description:
    'Learn how an inverting operational amplifier works with SPICE simulation. Derive Av = -Rf/Rin from virtual ground KCL, calculate input impedance, bandwidth limits, and inspect rail clipping in NodeSim.',
  h1: 'Inverting Op-Amp Amplifier Tutorial: Virtual Ground, Gain & Bandwidth',
  category: 'Analog Op-Amps',
  difficulty: 'Beginner',
  readTime: '11 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'The inverting op-amp configuration is the foundational workhorse of analog signal scaling, audio mixing, DAC current-to-voltage conversion, and active filtering. Unlike the non-inverting topology, it can deliver both attenuation (gain magnitude below 1) and clean linear amplification while locking the op-amp common-mode input squarely at ground potential—eliminating nonlinear common-mode distortion inside the differential input stage. In this tutorial you will derive its closed-loop transfer function from virtual-ground KCL, account for real input impedance limitations, predict gain-bandwidth roll-off, and test rail clipping inside NodeSim.',
  diagramCaption:
    'Inverting op-amp schematic with negative feedback Rf across inverting input (−) and Vout alongside 180-degree phase-inverted waveform.',
  keywords: [
    'inverting op amp tutorial',
    'inverting amplifier formula',
    'op amp virtual ground',
    'inverting op amp gain',
    'SPICE inverting op amp simulation',
    'op amp rail clipping slew rate',
  ],
  sections: [
    {
      heading: '1. Negative Feedback & the Virtual Ground Concept',
      paragraphs: [
        'An ideal operational amplifier boasts virtually infinite open-loop differential gain (A_OL typically 10^5 to 10^6 at DC) and near-infinite input impedance at both inputs. When feedback resistor Rf ties output Vout back to the inverting (−) input terminal while the non-inverting (+) terminal sits firmly grounded (V+ = 0 V), negative feedback forces the output to swing whatever voltage is necessary to drive the differential input voltage (V+ − V−) effectively to zero.',
        'Because V+ = 0 V and Vout stays within finite linear rails, the inverting node sits at V− = V+ − Vout / A_OL ≈ 0 V. Engineers call this pin a "virtual ground": it measures 0 V with respect to reference ground, yet unlike a physical ground wire it sinks zero current directly into the silicon op-amp pin. Instead, every microamp flowing inward from Vin through input resistor Rin must turn upward at the summing junction and flow cleanly through feedback resistor Rf toward Vout.',
      ],
      formulaBlock: `Summing Junction Voltage: V− ≈ V+ = 0 V  (Virtual Ground)
Input Current:    I_in = (Vin − V−) / Rin = Vin / Rin
Feedback Current: I_f  = (V− − Vout) / Rf = −Vout / Rf
By KCL (no op-amp input current): I_in = I_f  ⇒  Vin / Rin = −Vout / Rf
Closed-Loop Gain: Av = Vout / Vin = −(Rf / Rin)`,
      formulaNote:
        'Because inverting input sits at virtual ground (0 V), the input source sees a simple load resistance Z_in = Rin directly to 0 V—never infinite like a non-inverting op-amp.',
    },
    {
      heading: '2. Gain Scaling, Inversion Sign & Input Impedance Trade-Offs',
      paragraphs: [
        'Inspecting Av = −(Rf / Rin) highlights two critical design facts. First, the minus sign denotes a 180-degree phase inversion for AC sinusoids (and polarity flip for DC inputs): +1 V in produces −Rf/Rin volts out. Second, unlike a non-inverting gain stage (Av = 1 + Rf/Rin >= 1), an inverting stage can gracefully attenuate high-voltage signals simply by setting Rf < Rin (for example Rin = 20 kOhm, Rf = 10 kOhm gives Av = −0.5 V/V).',
        'Choosing resistor scale matters deeply for noise and source loading. Suppose your sensor has an internal series source impedance Rs = 1 kOhm and you carelessly pick Rin = 1 kOhm and Rf = 10 kOhm targeting Av = −10. Real input current sees Rin + Rs = 2 kOhm total, slashing true gain to −10k / 2k = −5 (50% gain error!). Always make Rin at least 20x to 100x larger than the upstream source impedance Rs—or precede low-Rin stages with a buffer.',
        'Conversely, making Rf too high (1 MOhm+) invites op-amp input bias current offsets (I_bias * Rf) and stray picofarad feedback capacitance poles that destabilize high-frequency response. For classic general-purpose stages, keeping Rin between 2.2 kOhm and 47 kOhm and Rf between 10 kOhm and 220 kOhm keeps thermal noise, loading, and bias offsets balanced.',
      ],
      bullets: [
        {
          lead: 'Bias Current Cancellation Resistor: ',
          body: 'Adding a balancing resistor Rcomp = Rin || Rf between the non-inverting (+) pin and ground equalizes DC voltage drops produced by matched input bias currents on bipolar op-amps.',
        },
        {
          lead: 'Multi-Input Summing Mixer Extension: ',
          body: 'Because the summing node holds steady at virtual ground, attaching multiple input resistors Rin1, Rin2, Rin3 does not cause inputs to bleed into each other—forming an instant clean analog audio or sensor mixer.',
        },
      ],
    },
    {
      heading: '3. Real-World Op-Amp Limits: Rail Clipping, GBWP & Slew Rate',
      paragraphs: [
        'Closed-loop formulas hold strictly while the op-amp stays in linear active operation inside its power rails. If you power an op-amp with +/−12 V supplies and apply a 2 V peak sine wave into a gain −10 stage (Rf = 100 kOhm, Rin = 10 kOhm), ideal equations predict a 20 V peak output swing. Real silicon cannot exceed its supply rails (typically flattening cleanly around +/−10.5 V to +/−11.8 V depending on output headroom), chopping the sinusoidal peaks into a distorted flat-topped square-ish wave.',
        'Bandwidth also shrinks inversely with closed-loop gain. Notice that feedback sees noise gain equal to 1 + Rf/Rin (not merely Rf/Rin!). If a TL072 or LM741 op-amp has a Gain-Bandwidth Product (GBWP) of 1 MHz and you wire Av = −100 (noise gain = 101), the −3 dB small-signal bandwidth collapses to roughly 1 MHz / 101 ≈ 9.9 kHz. Running transient or AC sweeps inside NodeSim reveals both rail saturation and high-frequency gain droop visually before soldering.',
      ],
      formulaBlock: `Noise Gain: G_noise = 1 + (Rf / Rin)
Closed-Loop Bandwidth: f_−3dB ≈ GBWP / G_noise
Full-Power Slew Bandwidth: f_max = SlewRate / (2 × π × V_peak)`,
    },
    {
      heading: '4. Simulating the Inverting Op-Amp in NodeSim',
      paragraphs: [
        'Launch the pre-loaded inverting op-amp testbench in NodeSim via the green CTA button. With dual power rails (+/-15 V), Rin = 10 kOhm, Rf = 100 kOhm (expected gain Av = −10), and a 0.5 V peak 1 kHz sinusoidal source, run Transient (.tran) for 3 ms. Inspect both probes: Vin peeks upward to +0.5 V precisely when Vout drops downward to −5.0 V—confirming both exact −10x scaling and crisp 180-degree phase inversion.',
        'Switch Analysis to AC Sweep (.ac) from 10 Hz to 10 MHz to inspect the Bode plot: notice the flat +20 dB passband rolling off smoothly at −20 dB/decade above the closed-loop gain-bandwidth corner.',
      ],
    },
  ],
  bomRows: [
    { part: 'U1 (Operational Amplifier)', value: 'Universal / LM741 SPICE', role: 'High open-loop differential amplifier enforcing virtual ground via negative feedback' },
    { part: 'Rin (Input Resistor)', value: '10 kOhm', role: 'Sets input current Iin = Vin/Rin and defines circuit input impedance' },
    { part: 'Rf (Feedback Resistor)', value: '100 kOhm', role: 'Routes Iin from summing junction to output, locking closed-loop gain at -10' },
    { part: 'Vin (AC Source)', value: '0.5 Vpk 1 kHz', role: 'Linear test excitation kept inside +/-15 V rail swing margin' },
    { part: 'Vcc / Vee Rails', value: '+15 V / -15 V', role: 'Symmetric dual supplies allowing negative & positive AC output swing' },
  ],
  waveformRows: [
    { probeNode: 'Vin (Input Sine)', analysis: 'Transient (.tran)', expected: '+/-0.50 V at 1 kHz', meaning: 'Reference input sinusoid amplitude and phase' },
    { probeNode: 'V− (Summing Junction)', analysis: 'Transient (.tran)', expected: '~0.00 mV flat line', meaning: 'Confirms negative feedback maintains virtual ground continuously' },
    { probeNode: 'Vout (Amplified)', analysis: 'Transient (.tran)', expected: '-/+5.00 V inverted sine', meaning: 'Exact Av = -10x scaling and 180-degree inversion with zero clipping' },
    { probeNode: 'Vout (Overdriven Vin=2V)', analysis: 'Transient (.tran)', expected: 'Clamped +/-13.5 V flat tops', meaning: 'Visual demonstration of supply rail headroom saturation' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Output slams permanently to +V or −V rail with zero sine swing',
      fix: 'Verify Rf connects to the inverting (−) terminal and NOT the non-inverting (+) terminal (positive feedback creates a latching Schmitt trigger). Also verify both V+ and V− op-amp supplies are wired cleanly.',
    },
    {
      symptom: 'Output clips half of the sine wave at 0 V cleanly',
      fix: 'You used a single-supply 0 V / +12 V setup while grounding the non-inverting (+) pin. Either wire a symmetric negative supply −Vee or bias V+ to Vcc/2 with AC coupling capacitors.',
    },
    {
      symptom: 'Measured gain is noticeably smaller than −Rf/Rin',
      fix: 'Check two culprits: your input signal frequency may exceed GBWP/(1+Rf/Rin), or the signal source has significant series resistance adding directly to Rin.',
    },
  ],
  exercises: [
    'Reduce Rf from 100 kOhm to 47 kOhm and measure the new peak output amplitude to verify proportional scaling Av = -4.7.',
    'Raise Vin amplitude from 0.5 V to 2.0 V in Transient mode and locate the exact output voltage threshold where rail saturation flattens the sine crests.',
    'Wire a second 10 kOhm input resistor from a 200 mV DC source into the same inverting (−) summing junction to build a weighted DC-offsetting summer.',
  ],
  relatedLinks: [
    { to: '/circuits/inverting-op-amp', label: 'Inverting Op-Amp Lab' },
    { to: '/tutorials/op-amp', label: 'Non-Inverting Op-Amp' },
    { to: '/tutorials/voltage-follower', label: 'Voltage Follower Buffer' },
    { to: '/tutorials/differential-amplifier', label: 'Differential Amplifier' },
    { to: '/tutorials/schmitt-trigger', label: 'Schmitt Trigger' },
  ],
};

export default function InvertingOpAmpTutorial() {
  return <TutorialLayout spec={SPEC} />;
}
