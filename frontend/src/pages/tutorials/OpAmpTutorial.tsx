import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'op-amp',
  title: 'Op Amp Circuit Simulator | Inverting & Non-Inverting Amplifier Tutorial — NodeSim',
  description:
    'Complete operational amplifier tutorial with live SPICE simulation. Learn the two golden rules of negative feedback, derive non-inverting Av = 1 + Rf/R1 and inverting gain, input impedance, and GBWP.',
  h1: 'Operational Amplifier (Op-Amp) Tutorial: Golden Rules, Feedback & Gain Design',
  category: 'Analog Op-Amps',
  difficulty: 'Beginner',
  readTime: '11 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'An operational amplifier by itself is an unruly beast: apply even 100 microvolts across its raw open-loop inputs and the output snaps violently against a power rail. Taming that massive ~100,000x open-loop gain with a simple two-resistor negative feedback network transforms the chip into one of the most precise, versatile mathematical building blocks in engineering—capable of exact gain scaling, summing, filtering, buffering, and integrating signals down to microvolt precision. In this tutorial you will master the two golden rules of negative feedback, compare non-inverting vs inverting configurations side-by-side, understand Gain-Bandwidth Product (GBWP), and test real SPICE op-amp models live in NodeSim.',
  diagramCaption:
    'Operational amplifier negative feedback topology enforcing V+ ≈ V− to yield precision closed-loop gain.',
  keywords: [
    'op amp tutorial',
    'operational amplifier circuit simulator',
    'non inverting op amp gain formula',
    'op amp golden rules',
    'negative feedback amplifier',
    'SPICE op amp online simulator',
  ],
  sections: [
    {
      heading: '1. The Two Golden Rules of Negative Feedback',
      paragraphs: [
        'Instead of solving messy internal 20-transistor differential schematics every time you wire an LM741, TL072, or OPA2134, feedback theory boils linear closed-loop behavior down to two deceptively simple axioms—valid strictly while negative feedback dominates and the output sits safely inside linear supply rails.',
        'Golden Rule 1 states that the input pins draw zero current (I+ = I− = 0 A) thanks to high FET/Darlington input stages measured in megaohms to teraohms. Golden Rule 2 states that under negative feedback (a passive path from Vout back into inverting input −), the op-amp drives Vout continuously until both input pins sit at identical voltage (V− = V+). Remember carefully: the op-amp does NOT magically force V− to zero unless V+ is grounded—it forces V− to track whatever signal sits on V+!',
      ],
      formulaBlock: `Rule 1: I+ = 0,   I− = 0   (zero current into differential inputs)
Rule 2: V− = V+           (when negative feedback stabilizes inside rails)
Open-Loop Law: Vout = A_OL × (V+ − V−)   (with A_OL ~ 10^5 to 10^6)
Closed-Loop Error: (V+ − V−) = Vout / A_OL → ~microvolts in linear zone`,
      formulaNote:
        'Always verify a wire leads from Vout to the (−) input! Feedback into (+) turns the circuit into an unstable latch or Schmitt trigger instead.',
    },
    {
      heading: '2. Non-Inverting Amplifier Derivation & Impedance Advantage',
      paragraphs: [
        'Feed signal Vin directly into the high-impedance non-inverting (+) pin, tie feedback resistor Rf between Vout and (−), and drop shunt resistor R1 from (−) down to reference ground. By Golden Rule 2, voltage at pin (−) equals Vin instantaneously. Because Golden Rule 1 forbids current entering the (−) pin, Rf and R1 behave purely as an unloaded voltage divider measuring Vout back to Vin!',
        'Rearranging that simple divider immediately reveals Av = Vout / Vin = 1 + (Rf / R1). Notice three prized engineering attributes of this non-inverting configuration: zero phase inversion (Vout swings strictly in phase with Vin), closed-loop gain always >= 1 (set Rf = 0, R1 = open to build a unity buffer), and ultra-high megaohm input impedance that virtually never loads delicate sensors.',
      ],
      formulaBlock: `Feedback Divider At Pin (−): V− = Vout × R1 / (R1 + Rf)
Apply Rule 2 (V− = V+ = Vin):  Vin = Vout × R1 / (R1 + Rf)
Non-Inverting Closed-Loop Gain: Av = Vout / Vin = 1 + (Rf / R1)
Worked Example (Rf = 10 kΩ, R1 = 10 kΩ): Av = 1 + 10k/10k = +2.00 V/V (+6.02 dB)`,
      bullets: [
        {
          lead: 'Comparison With Inverting Configuration (Av = −Rf / Rin): ',
          body: 'An inverting stage flips signal phase 180 degrees, easily supports attenuation (<1x gain), and locks input impedance equal to Rin—ideal for multi-channel current summing mixers.',
        },
        {
          lead: 'Why Resistor Magnitude Shouldn\'t Exceed Megaohms: ',
          body: 'Using 10 MOhm feedback resistors invites trace capacitance instability and nanoamp bias offset drift; standard analog stages stay between 1 kOhm and 100 kOhm.',
        },
      ],
    },
    {
      heading: '3. Non-Ideal Reality: Gain-Bandwidth Product, Slew Rate & Headroom',
      paragraphs: [
        'Every internally compensated op-amp sacrifices open-loop bandwidth cleanly at −20 dB/decade so closed-loop phase margin stays stable down to unity gain. That trade creates a constant Gain-Bandwidth Product (GBWP): doubling closed-loop gain halves usable −3 dB bandwidth! A classic 1 MHz op-amp wired for gain +10 rolls off cleanly near 100 kHz, whereas gain +100 collapses bandwidth down to 10 kHz.',
        'Large high-frequency swings also hit Slew Rate (SR, typically 0.5 V/us on LM741 or 13 V/us on TL072). Even if small signals stay cleanly inside GBWP, commanding a fast +/-10 V 50 kHz sine wave demands 2*pi*50k*10 = 3.14 V/us—turning an LM741 output into a sharp triangular wave!',
      ],
      formulaBlock: `Small-Signal −3 dB Bandwidth: f_BW = GBWP / G_noise   (G_noise = 1 + Rf/R1)
Maximum Undistorted Peak Sine Freq: f_max = SlewRate / (2 × π × V_peak)`,
    },
    {
      heading: '4. Simulating Gain & Frequency Response in NodeSim',
      paragraphs: [
        'Launch NodeSim\'s pre-wired non-inverting amplifier schematic and run Transient (.tran) across 3 ms with a 1 Vpk 1 kHz sine source. Measure Vin and Vout peaks cleanly with cursor readouts: when Rf = R1 = 10 kOhm, Vout doubles cleanly to +2.00 Vpk in zero-degree phase lock with Vin.',
        'Flip Analysis directly to AC Sweep (.ac) from 10 Hz to 10 MHz to inspect the full Bode plot: observe the flat +6 dB (2x) low-frequency plateau rolling cleanly down at −20 dB/decade past the closed-loop corner frequency.',
      ],
    },
  ],
  bomRows: [
    { part: 'U1 (Op-Amp)', value: 'Universal / LM741 SPICE', role: 'Negative-feedback amplifier core enforcing V− ≈ V+' },
    { part: 'R1 (Shunt Ground Leg)', value: '10 kOhm', role: 'Forms feedback voltage divider setting gain factor 1 + Rf/R1' },
    { part: 'Rf (Feedback Resistor)', value: '10 kOhm', role: 'Returns output fraction to (−) pin (here yields gain = +2)' },
    { part: 'Vin (AC Source)', value: '1 Vpk 1 kHz', role: 'Test excitation driving high-Z non-inverting (+) terminal' },
    { part: '+/-V Supply Rails', value: '+15 V / -15 V', role: 'Dual rails permitting full symmetric positive and negative AC swing' },
  ],
  waveformRows: [
    { probeNode: 'Vin (+ Input)', analysis: 'Transient (.tran)', expected: '+/-1.00 V 1 kHz sine', meaning: 'Reference input drive drawing essentially zero input current' },
    { probeNode: 'Vout (Output)', analysis: 'Transient (.tran)', expected: '+/-2.00 V in-phase sine', meaning: 'Exact non-inverting Av = 1 + 10k/10k = +2.00 V/V amplification' },
    { probeNode: 'V− (Feedback Tap)', analysis: 'Transient (.tran)', expected: '+/-1.00 V matching Vin identically', meaning: 'Empirical confirmation of Golden Rule 2 (V− tracks V+)' },
    { probeNode: 'AC Gain Curve', analysis: 'AC Sweep (.ac)', expected: '+6.02 dB flat passband', meaning: 'Verifies 2x linear gain across audio frequencies until GBWP roll-off' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Output slams instantly to +15 V or -15 V and locks motionless',
      fix: 'Check negative feedback polarity! Feedback MUST route to the (−) input while input or ground sits on (+). Reversing them yields positive-feedback latching.',
    },
    {
      symptom: 'Negative input half-cycle clips squarely right around 0 V',
      fix: 'Verify a true negative supply (−15 V) is wired to the V− power pin (not ground!) OR add a mid-supply DC bias when running single-supply.',
    },
    {
      symptom: 'Output turns into a crisp triangle wave at higher frequency',
      fix: 'You exceeded op-amp Slew Rate! Lower amplitude Vpk or lower frequency, or choose a wider-bandwidth op-amp model.',
    },
  ],
  exercises: [
    'Increase Rf from 10 kOhm to 90 kOhm in NodeSim (gain = +10) and observe both +20 dB gain in AC Sweep AND the 5x narrower −3 dB bandwidth compared to gain = +2.',
    'Remove Rf and replace it with a direct 0 Ohm feedback wire while deleting R1 to configure a Av = +1 Unity-Gain Voltage Follower.',
    'Connect a 50 kOhm resistor in series ahead of (+) input and verify output amplitude barely budges thanks to huge non-inverting input impedance.',
  ],
  relatedLinks: [
    { to: '/tutorials/inverting-op-amp', label: 'Inverting Op-Amp' },
    { to: '/tutorials/voltage-follower', label: 'Voltage Follower Buffer' },
    { to: '/tutorials/differential-amplifier', label: 'Differential Amplifier' },
    { to: '/tutorials/active-filter', label: 'Active Sallen-Key Filter' },
    { to: '/circuits/inverting-op-amp', label: 'Inverting Op-Amp Lab' },
  ],
};

export default function OpAmpTutorial() {
  return <TutorialLayout spec={SPEC} />;
}
