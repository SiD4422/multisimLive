import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'voltage-follower',
  title: 'Voltage Follower (Unity Gain Buffer) Simulator | Impedance Matching Tutorial — NodeSim',
  description:
    'Learn why an op-amp with Gain = 1 is indispensable in analog electronics. Understand high-Z to low-Z impedance buffering, loading sag elimination on voltage dividers & sensors, phase margin stability, and capacitive oscillation fixes.',
  h1: 'Voltage Follower (Unity-Gain Buffer) Tutorial: Impedance Isolation & Stability',
  category: 'Analog Op-Amps',
  difficulty: 'Beginner',
  readTime: '9 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'At first glance, building a circuit whose output voltage copies its input voltage identically (Av = +1.000) sounds utterly pointless—like buying an amplifier that amplifies nothing! Yet experienced analog designers sprinkle voltage followers everywhere: isolating piezo microphones, protecting resistive voltage references from sagging under heavy ADC loads, guarding RC filters from downstream impedance shifts, and scaling CMOS sample-and-hold stages. A unity-gain buffer delivers massive CURRENT and POWER gain by translating megaohm-to-gigaohm source impedance cleanly down into milliohm output stiffness. In this guide you will verify impedance isolation mathematically, guard against capacitive-load phase-margin ringing, and rescue a sagging voltage divider live in NodeSim.',
  diagramCaption:
    'Op-amp unity-gain follower (100% negative feedback Vout directly to inverting pin −) transforming high-Z source to stiff low-Z drive.',
  keywords: [
    'voltage follower tutorial',
    'unity gain buffer op amp',
    'op amp impedance matching',
    'prevent voltage divider sag buffer',
    'SPICE voltage follower simulator',
    'capacitor load op amp oscillation',
  ],
  sections: [
    {
      heading: '1. Zero Voltage Gain, Massive Current & Power Amplification',
      paragraphs: [
        'Take a standard non-inverting amplifier (Av = 1 + Rf/R1) and push limits cleanly to the boundary: drop feedback resistor Rf to a 0 Ohm dead wire directly connecting Output back to Inverting input (−), while deleting ground resistor R1 altogether (R1 = infinity). Substituting those limits yields closed-loop gain Av = 1 + (0 / infinity) = +1.0000.',
        'So what actually transforms across the buffer? Look strictly at impedances! Input signal Vin lands directly on the non-inverting (+) gate or FET differential pair, drawing picoamps to nanoamps at gigaohm input impedance—presenting practically zero load on delicate sensors, electrochemical probes, or megaohm potentiometer wipers. Meanwhile, the op-amp output stage sources tens of milliamps straight off low-ohm power rails while closed-loop feedback holds closed-loop output impedance Z_out = Z_open_loop / (1 + A_OL) down near milliohms across audio frequencies!',
      ],
      formulaBlock: `Closed-Loop Voltage Gain: Av = Vout / Vin = 1 / (1 + 1/A_OL) ≈ 0.99999 V/V
Input Impedance (FET Op-Amp): Z_in > 10^12 Ω  (draws ~pA leakage)
Output Impedance (With Feedback): Z_out ≈ R_o / (1 + A_OL(f)) < 0.1 Ω at DC
Power Gain: G_p = (Vout² / R_load) / (Vin² / Z_in) = Z_in / R_load → > 60 dB!`,
      formulaNote:
        'Because feedback factor beta = 1.0 (100% feedback), the unity-gain follower imposes the hardest stability test on op-amps and achieves maximum closed-loop bandwidth equal to full GBWP!',
    },
    {
      heading: '2. Classic Application: Curing Divider Sag & Multi-Stage Filter Shifts',
      paragraphs: [
        'Imagine deriving a steady 2.50 V mid-supply bias reference from a 5.0 V rail using two low-power 100 kOhm resistors (Thevenin R_th = 50 kOhm). Attach even a modest 10 kOhm op-amp stage directly onto that midpoint without buffering, and Vout plummets overnight from 2.50 V down to 0.42 V—wrecking every downstream DC threshold!',
        'Inserting a single unity-gain op-amp voltage follower cleanly snaps that 50 kOhm Thevenin node back to rock-steady 2.500 V even while sourcing 15 mA straight into heavy loads. Likewise, cascading two identical RC filters in hardware shifts expected poles because Stage 2 loads Stage 1; inserting a simple follower between RC stages keeps independent textbook cutoff equations completely decoupled and crisp.',
      ],
      bullets: [
        {
          lead: 'Check Unity-Gain Stability Rating on Datasheets: ',
          body: 'High-speed "decompensated" op-amps (e.g., some AD/TI RF video parts specified "stable for Gain >= 5") burst into destructive MHz oscillation if wired with a bare feedback wire! Always confirm "Unity-Gain Stable" before building a follower.',
        },
        {
          lead: 'Phase-Reversal Gotcha on Older JFET / Bipolar Parts: ',
          body: 'Exceeding input common-mode limits toward the negative rail on older op-amps (like TL07x/LM358 extremes) can snap Vout cleanly to the opposite rail unless inputs stay comfortably inside datasheet Vicm bounds.',
        },
      ],
    },
    {
      heading: '3. Capacitive Load Oscillation & How an Isolation Resistor Saves It',
      paragraphs: [
        'Hook a voltage follower straight onto a long 2-meter coax test cable or large 1 uF bypass capacitor on its output pin, and suddenly your crisp follower turns into an ultrasonic sine-wave oscillator! Why? Op-amp open-loop output resistance R_o (roughly 50–150 Ohm internally) forms an extra low-pass RC pole alongside capacitive load C_load right inside the feedback loop—consuming critical 90-degree phase margin near the unity-gain crossover frequency.',
        'The cure takes one tiny 22 Ohm to 100 Ohm "snubber/isolation resistor" (R_iso) wired strictly OUTSIDE the feedback junction right in series with capacitive load C_load (feedback taps BEFORE R_iso, or uses a small dual-path feedback zero) to recover generous >45-degree phase stability cleanly.',
      ],
      formulaBlock: `Open-Loop Capacitive Pole: f_p_load = 1 / (2 × π × R_out_open × C_load)
Remedy: Place R_iso (22 Ω – 100 Ω) in series between V_out_pin and C_load.`,
    },
    {
      heading: '4. Proving Loading Immunity Inside NodeSim',
      paragraphs: [
        'Launch NodeSim\'s pre-wired unity-gain voltage follower testbench and inspect both probes cleanly in Transient (.tran) mode: input Vin and output Vout overlap trace-for-trace down to microvolts across heavy load resistors. Observe AC Sweep (.ac) bandwidth too: notice that because beta = 1, the follower preserves flat 0 dB gain all the way out to the full op-amp Gain-Bandwidth Product corner—wider than any +10x amplifier!',
        'Try an instructive experiment right in NodeSim: place a 47 kOhm resistor cleanly in series ahead of Vin (+) simulating a weak pH electrode or stiff resistive sensor, then connect a 1 kOhm heavy load cleanly onto Vout. Compare what happens with the follower installed vs wiring the 47 kOhm sensor directly to the 1 kOhm load!',
      ],
    },
  ],
  bomRows: [
    { part: 'U1 (Op-Amp)', value: 'Unity-Gain Stable SPICE', role: 'Wired with direct pin-to-pin Vout → V− negative feedback bridge' },
    { part: 'Vin (Weak Source + Rs)', value: '1 Vpk + High-Z Source', role: 'Models sensor/divider signal sensitive to tiny nanoamp loading currents' },
    { part: 'RL (Heavy Load)', value: '1 kOhm', role: 'Proves output stage drives heavy milliamp current with zero input sag' },
    { part: '+/-V Supply Rails', value: '+15 V / -15 V', role: 'Ensures input common-mode and output swing remain far away from saturation limits' },
  ],
  waveformRows: [
    { probeNode: 'Vin vs Vout (Buffer)', analysis: 'Transient (.tran)', expected: 'Identical overlapping sine waves (ratio = 1.000)', meaning: 'Demonstrates exact unity voltage tracking even driving 1 kOhm heavy loads' },
    { probeNode: 'I(Vin) vs I(RL)', analysis: 'DC / Transient', expected: '~nA input draw vs ~1 mA output current', meaning: 'Quantifies >1,000,000x current & impedance gain across the buffer' },
    { probeNode: 'AC Gain Curve', analysis: 'AC Sweep (.ac)', expected: '0.00 dB plateau out to full op-amp GBWP', meaning: 'Verifies maximum closed-loop bandwidth at minimum noise gain (G=1)' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Output tracks Vin smoothly up to +3.5 V then flattens dead on a +5 V single supply',
      fix: 'Non-rail-to-rail op-amps (like LM741 or LM358) lose linear output or input common-mode headroom 1.5 V–2 V shy of Vcc! Either raise rail supplies or select a rail-to-rail IO model.',
    },
    {
      symptom: 'Unexpected high-frequency ringing on square-wave steps',
      fix: 'Large unisolated load capacitance attached directly to Vout erodes unity-gain phase margin! Insert a 47 Ohm isolation resistor between Vout pin and the capacitive load.',
    },
    {
      symptom: 'Direct output clip when input Vin stays completely floating',
      fix: 'Even unity buffers need a DC bias return path for micro-picoamp bias currents! Include a 1 MOhm bias resistor from (+) input to GND if AC-coupled with a series capacitor.',
    },
  ],
  exercises: [
    'Wire a 100 kOhm / 100 kOhm 10 V resistive divider into a 1 kOhm load directly (observing massive collapse to ~0.19 V!), then slip NodeSim\'s Voltage Follower in between and restore clean 5.00 V.',
    'Run AC Sweep (.ac) on the unity follower and compare its -3 dB corner frequency directly against an Av = +10 non-inverting amplifier using the identical op-amp model.',
    'Place a large 1 uF load capacitor straight onto Vout and inspect step-response ringing before adding a 47 Ohm isolation snubber resistor cleanly.',
  ],
  relatedLinks: [
    { to: '/tutorials/voltage-divider', label: 'Voltage Divider Loading' },
    { to: '/tutorials/op-amp', label: 'Op-Amp Fundamentals' },
    { to: '/tutorials/inverting-op-amp', label: 'Inverting Op-Amp' },
    { to: '/tutorials/wheatstone-bridge', label: 'Wheatstone Sensor Buffer' },
    { to: '/tutorials/active-filter', label: 'Sallen-Key Unity Buffer Filter' },
  ],
};

export default function VoltageFollowerTutorial() {
  return <TutorialLayout spec={SPEC} />;
}
