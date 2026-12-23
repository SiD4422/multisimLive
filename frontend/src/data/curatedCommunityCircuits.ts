import LZString from 'lz-string';
import type { CommunityCircuit } from '../lib/firebase';
import {
  CURATED_AUTHOR_NAME,
  CURATED_AUTHOR_UID,
  CURATED_COMMUNITY_CATEGORIES,
  CURATED_SEED_PREFIX,
  isSeededCommunityCircuitId,
  type CuratedCategorySlug,
} from '../utils/communityCatalog';
import {
  SchematicBuilder,
  type AcAnalysisSettings,
  type DcAnalysisSettings,
  type SchematicAnalysisMode,
  type TransientAnalysisSettings,
} from '../utils/schematicBuilder';

export {
  CURATED_AUTHOR_NAME,
  CURATED_AUTHOR_UID,
  CURATED_COMMUNITY_CATEGORIES,
  CURATED_SEED_PREFIX,
  isSeededCommunityCircuitId,
  type CuratedCategorySlug,
};

const CURATED_CREATED_AT = new Date('2026-01-15T00:00:00Z');

interface BuildOptions {
  analysisMode?: SchematicAnalysisMode;
  transientSettings?: TransientAnalysisSettings;
  acSettings?: AcAnalysisSettings;
  dcSettings?: DcAnalysisSettings;
}

function makeEntry(
  slug: string,
  name: string,
  category: CuratedCategorySlug,
  description: string,
  builder: SchematicBuilder,
  options: BuildOptions = {},
): CommunityCircuit {
  const payload = builder.build(options);

  return {
    id: `${CURATED_SEED_PREFIX}${slug}`,
    name,
    description,
    category,
    authorName: CURATED_AUTHOR_NAME,
    authorUid: CURATED_AUTHOR_UID,
    componentCount: builder.componentCount(),
    circuitData: LZString.compressToEncodedURIComponent(JSON.stringify(payload)),
    views: 0,
    createdAt: CURATED_CREATED_AT,
  };
}

// ============================================================================
// 1. BASIC & RLC LAB (9 circuits)
// ============================================================================
function buildBasicCircuits(): CommunityCircuit[] {
  const tran5m: BuildOptions = {
    analysisMode: 'transient',
    transientSettings: { endTime: '5m', step: '0.05m' },
  };
  const acAudio: BuildOptions = {
    analysisMode: 'ac',
    acSettings: { fStart: '10', fStop: '1Meg', points: '50' },
  };

  // 1. Unloaded Resistive Voltage Divider
  const divUnloaded = new SchematicBuilder()
    .add('V1', 'DCSource', 120, 140, '10V', 90)
    .add('R1', 'Resistor', 260, 100, '10k', 90)
    .add('R2', 'Resistor', 260, 230, '10k', 90)
    .gndPin('V1', '2', 140)
    .gndPin('R2', '2', 40)
    .connect('V1', '1', 'R1', '1', 'vh')
    .connect('R1', '2', 'R2', '1')
    .probeV('R2', '1');

  // 2. Loaded Voltage Divider
  const divLoaded = new SchematicBuilder()
    .add('V1', 'DCSource', 120, 140, '12V', 90)
    .add('R1', 'Resistor', 260, 100, '1k', 90)
    .add('R2', 'Resistor', 260, 230, '1k', 90)
    .add('RL', 'Resistor', 390, 230, '2.2k', 90)
    .gndPin('V1', '2', 140)
    .gndPin('R2', '2', 40)
    .gndPin('RL', '2', 40)
    .connect('V1', '1', 'R1', '1', 'vh')
    .connect('R1', '2', 'R2', '1')
    .connect('R2', '1', 'RL', '1', 'hv')
    .probeV('RL', '1');

  // 3. Balanced Wheatstone Bridge
  const bridgeBalanced = new SchematicBuilder()
    .add('V1', 'DCSource', 100, 180, '10V', 90)
    .add('R1', 'Resistor', 240, 100, '10k', 90)
    .add('R2', 'Resistor', 240, 240, '10k', 90)
    .add('R3', 'Resistor', 420, 100, '10k', 90)
    .add('R4', 'Resistor', 420, 240, '10k', 90)
    .add('Rbridge', 'Resistor', 290, 200, '100k', 0)
    .gndPin('V1', '2', 100)
    .gndPin('R2', '2', 40)
    .gndPin('R4', '2', 40)
    .connect('V1', '1', 'R1', '1', 'vh')
    .connect('R1', '1', 'R3', '1', 'hv')
    .connect('R1', '2', 'R2', '1')
    .connect('R3', '2', 'R4', '1')
    .connect('R2', '1', 'Rbridge', '1', 'vh')
    .connect('Rbridge', '2', 'R4', '1', 'hv')
    .probeV('R2', '1')
    .probeV('R4', '1');

  // 4. Unbalanced Wheatstone Strain Bridge
  const bridgeUnbalanced = new SchematicBuilder()
    .add('V1', 'DCSource', 100, 180, '10V', 90)
    .add('R1', 'Resistor', 240, 100, '10k', 90)
    .add('R2', 'Resistor', 240, 240, '10k', 90)
    .add('R3', 'Resistor', 420, 100, '10k', 90)
    .add('Rsensor', 'Resistor', 420, 240, '12k', 90)
    .add('Rmeter', 'Resistor', 290, 200, '100k', 0)
    .gndPin('V1', '2', 100)
    .gndPin('R2', '2', 40)
    .gndPin('Rsensor', '2', 40)
    .connect('V1', '1', 'R1', '1', 'vh')
    .connect('R1', '1', 'R3', '1', 'hv')
    .connect('R1', '2', 'R2', '1')
    .connect('R3', '2', 'Rsensor', '1')
    .connect('R2', '1', 'Rmeter', '1', 'vh')
    .connect('Rmeter', '2', 'Rsensor', '1', 'hv')
    .probeV('R2', '1')
    .probeV('Rsensor', '1');

  // 5. First-Order RC Low-Pass Filter (fc ~ 1.59 kHz)
  const rcLpf = new SchematicBuilder()
    .add('V1', 'ACSource', 120, 180, '1V 1kHz', 90)
    .add('R1', 'Resistor', 240, 180, '1k', 0)
    .add('C1', 'Capacitor', 400, 180, '100n', 90)
    .gndPin('V1', '2', 40)
    .gndPin('C1', '2', 40)
    .connect('V1', '1', 'R1', '1')
    .connect('R1', '2', 'C1', '1')
    .probeV('C1', '1');

  // 6. First-Order RC High-Pass Filter (fc ~ 1.59 kHz)
  const rcHpf = new SchematicBuilder()
    .add('V1', 'ACSource', 120, 180, '1V 1kHz', 90)
    .add('C1', 'Capacitor', 240, 180, '100n', 0)
    .add('R1', 'Resistor', 400, 180, '1k', 90)
    .gndPin('V1', '2', 40)
    .gndPin('R1', '2', 40)
    .connect('V1', '1', 'C1', '1')
    .connect('C1', '2', 'R1', '1')
    .probeV('R1', '1');

  // 7. First-Order RL Low-Pass Filter (fc ~ 15.9 kHz)
  const rlLpf = new SchematicBuilder()
    .add('V1', 'ACSource', 120, 180, '1V 1kHz', 90)
    .add('L1', 'Inductor', 240, 180, '10mH', 0)
    .add('R1', 'Resistor', 400, 180, '1k', 90)
    .gndPin('V1', '2', 40)
    .gndPin('R1', '2', 40)
    .connect('V1', '1', 'L1', '1')
    .connect('L1', '2', 'R1', '1')
    .probeV('R1', '1');

  // 8. First-Order RL High-Pass Filter (fc ~ 15.9 kHz)
  const rlHpf = new SchematicBuilder()
    .add('V1', 'ACSource', 120, 180, '1V 1kHz', 90)
    .add('R1', 'Resistor', 240, 180, '1k', 0)
    .add('L1', 'Inductor', 400, 180, '10mH', 90)
    .gndPin('V1', '2', 40)
    .gndPin('L1', '2', 40)
    .connect('V1', '1', 'R1', '1')
    .connect('R1', '2', 'L1', '1')
    .probeV('L1', '1');

  // 9. Series RLC Bandpass Resonant Circuit (f0 ~ 15.9 kHz, Q ~ 10)
  const rlcBandpass = new SchematicBuilder()
    .add('V1', 'ACSource', 120, 180, '1V 15.9kHz', 90)
    .add('L1', 'Inductor', 230, 180, '10mH', 0)
    .add('C1', 'Capacitor', 360, 180, '10n', 0)
    .add('R1', 'Resistor', 500, 180, '100', 90)
    .gndPin('V1', '2', 40)
    .gndPin('R1', '2', 40)
    .connect('V1', '1', 'L1', '1')
    .connect('L1', '2', 'C1', '1')
    .connect('C1', '2', 'R1', '1')
    .probeV('R1', '1');

  return [
    makeEntry(
      'unloaded-voltage-divider',
      'Resistive Voltage Divider (1:2)',
      'basic',
      'Classic two-resistor DC voltage divider stepping 10V down to 5.0V across matched 10kΩ arms under DC sweep.',
      divUnloaded,
      { analysisMode: 'dc', dcSettings: { source: 'V1', start: '0', stop: '10', step: '1' } },
    ),
    makeEntry(
      'loaded-voltage-divider',
      'Loaded Voltage Divider & Loading Effect',
      'basic',
      '1kΩ/1kΩ voltage divider feeding a 2.2kΩ load resistor demonstrating Thévenin equivalent loading drop.',
      divLoaded,
      { analysisMode: 'dc', dcSettings: { source: 'V1', start: '0', stop: '12', step: '1' } },
    ),
    makeEntry(
      'balanced-wheatstone-bridge',
      'Balanced Wheatstone Bridge',
      'basic',
      'Four matched 10kΩ bridge arms excited at 10V demonstrating zero differential bridge voltage at balance.',
      bridgeBalanced,
      tran5m,
    ),
    makeEntry(
      'unbalanced-wheatstone-bridge',
      'Unbalanced Wheatstone Strain Bridge',
      'basic',
      'Wheatstone bridge with a 12kΩ transducer arm producing a differential bridge voltage offset under 10V excitation.',
      bridgeUnbalanced,
      tran5m,
    ),
    makeEntry(
      'rc-low-pass-filter',
      'First-Order RC Low-Pass Filter',
      'basic',
      'Passive RC low-pass network (1kΩ + 100nF) with -3dB cutoff at 1.59kHz and -20dB/decade roll-off.',
      rcLpf,
      acAudio,
    ),
    makeEntry(
      'rc-high-pass-filter',
      'First-Order RC High-Pass Filter',
      'basic',
      'Passive RC high-pass network (100nF + 1kΩ) blocking DC and passing frequencies above 1.59kHz.',
      rcHpf,
      acAudio,
    ),
    makeEntry(
      'rl-low-pass-filter',
      'First-Order RL Low-Pass Filter',
      'basic',
      'Inductive RL low-pass filter (10mH + 1kΩ) attenuating high frequencies above 15.9kHz.',
      rlLpf,
      { analysisMode: 'ac', acSettings: { fStart: '100', fStop: '10Meg', points: '50' } },
    ),
    makeEntry(
      'rl-high-pass-filter',
      'First-Order RL High-Pass Filter',
      'basic',
      'Inductive RL high-pass network (1kΩ + 10mH) acting as a passive differentiator below 15.9kHz.',
      rlHpf,
      { analysisMode: 'ac', acSettings: { fStart: '100', fStop: '10Meg', points: '50' } },
    ),
    makeEntry(
      'series-rlc-bandpass',
      'Series RLC Bandpass Resonant Filter',
      'basic',
      'Series resonant RLC bandpass filter (10mH, 10nF, 100Ω) peaking at f₀ ≈ 15.9kHz with quality factor Q ≈ 10.',
      rlcBandpass,
      { analysisMode: 'ac', acSettings: { fStart: '100', fStop: '1Meg', points: '80' } },
    ),
  ];
}

// ============================================================================
// 2. ANALOG & TRANSISTOR LAB (9 circuits)
// ============================================================================
function buildAnalogCircuits(): CommunityCircuit[] {
  const tran5m: BuildOptions = {
    analysisMode: 'transient',
    transientSettings: { endTime: '5m', step: '20u' },
  };

  // 10. Common Emitter Voltage-Divider Bias Amplifier
  const ceAmp = new SchematicBuilder()
    .add('Vcc', 'DCSource', 200, 60, '12V', 0)
    .add('Vin', 'ACSource', 60, 230, '0.02V 1kHz', 90)
    .add('Cin', 'Capacitor', 140, 230, '10u', 0)
    .add('R1', 'Resistor', 270, 90, '47k', 90)
    .add('R2', 'Resistor', 270, 270, '10k', 90)
    .add('Rc', 'Resistor', 430, 90, '2.2k', 90)
    .add('Q1', 'TransistorNPN', 370, 230, '2N3904', 0)
    .add('Re', 'Resistor', 430, 290, '470', 90)
    .add('Ce', 'Capacitor', 510, 290, '47u', 90)
    .add('Cout', 'Capacitor', 480, 185, '10u', 0)
    .add('RL', 'Resistor', 610, 230, '10k', 90)
    .gndPin('Vcc', '2', 0)
    .gndPin('Vin', '2', 0)
    .gndPin('R2', '2', 30)
    .gndPin('Re', '2', 30)
    .gndPin('Ce', '2', 30)
    .gndPin('RL', '2', 30)
    .connectViaY('Vcc', '1', 'R1', '1', 30)
    .connect('R1', '1', 'Rc', '1', 'hv')
    .connect('Vin', '1', 'Cin', '1')
    .connect('Cin', '2', 'Q1', '1', 'hv')
    .connect('R1', '2', 'Q1', '1', 'vh')
    .connect('R2', '1', 'Q1', '1', 'vh')
    .connect('Rc', '2', 'Q1', '2')
    .connect('Q1', '3', 'Re', '1', 'hv')
    .connect('Re', '1', 'Ce', '1', 'hv')
    .connect('Q1', '2', 'Cout', '1', 'vh')
    .connect('Cout', '2', 'RL', '1', 'hv')
    .probeV('Vin', '1')
    .probeV('RL', '1');

  // 11. Emitter Follower (Common Collector) Buffer
  const emitterFollower = new SchematicBuilder()
    .add('Vcc', 'DCSource', 200, 60, '12V', 0)
    .add('Vin', 'ACSource', 60, 230, '0.5V 1kHz', 90)
    .add('Cin', 'Capacitor', 140, 230, '10u', 0)
    .add('R1', 'Resistor', 270, 90, '22k', 90)
    .add('R2', 'Resistor', 270, 270, '22k', 90)
    .add('Q1', 'TransistorNPN', 370, 230, '2N2222', 0)
    .add('Re', 'Resistor', 430, 290, '1k', 90)
    .add('Cout', 'Capacitor', 490, 275, '10u', 0)
    .add('RL', 'Resistor', 620, 290, '1k', 90)
    .gndPin('Vcc', '2', 0)
    .gndPin('Vin', '2', 0)
    .gndPin('R2', '2', 30)
    .gndPin('Re', '2', 30)
    .gndPin('RL', '2', 30)
    .connectViaY('Vcc', '1', 'R1', '1', 30)
    .connect('R1', '1', 'Q1', '2', 'hv')
    .connect('Vin', '1', 'Cin', '1')
    .connect('Cin', '2', 'Q1', '1', 'hv')
    .connect('R1', '2', 'Q1', '1', 'vh')
    .connect('R2', '1', 'Q1', '1', 'vh')
    .connect('Q1', '3', 'Re', '1', 'hv')
    .connect('Re', '1', 'Cout', '1', 'hv')
    .connect('Cout', '2', 'RL', '1', 'hv')
    .probeV('Vin', '1')
    .probeV('RL', '1');

  // 12. Common Base Amplifier
  const commonBase = new SchematicBuilder()
    .add('Vcc', 'DCSource', 160, 50, '12V', 0)
    .add('R1', 'Resistor', 220, 90, '33k', 90)
    .add('R2', 'Resistor', 220, 240, '10k', 90)
    .add('Cb', 'Capacitor', 140, 240, '10u', 90)
    .add('Q1', 'TransistorNPN', 360, 210, '2N3904', 0)
    .add('Rc', 'Resistor', 420, 90, '2.2k', 90)
    .add('Re', 'Resistor', 420, 280, '1k', 90)
    .add('Ce', 'Capacitor', 480, 255, '10u', 0)
    .add('Vin', 'ACSource', 620, 280, '0.02V 1kHz', 90)
    .add('Cout', 'Capacitor', 490, 165, '10u', 0)
    .add('RL', 'Resistor', 620, 135, '10k', 90)
    .gndPin('Vcc', '2', 0)
    .gndPin('R2', '2', 30)
    .gndPin('Cb', '2', 30)
    .gndPin('Re', '2', 30)
    .gndPin('Vin', '2', 0)
    .gndPin('RL', '2', 0)
    .connectViaY('Vcc', '1', 'R1', '1', 30)
    .connect('R1', '1', 'Rc', '1', 'hv')
    .connect('R1', '2', 'Q1', '1', 'vh')
    .connect('R2', '1', 'Q1', '1', 'vh')
    .connect('Cb', '1', 'Q1', '1', 'hv')
    .connect('Rc', '2', 'Q1', '2')
    .connect('Q1', '3', 'Re', '1', 'hv')
    .connect('Q1', '3', 'Ce', '1', 'vh')
    .connect('Ce', '2', 'Vin', '1', 'hv')
    .connect('Q1', '2', 'Cout', '1', 'vh')
    .connect('Cout', '2', 'RL', '1', 'hv')
    .probeV('Vin', '1')
    .probeV('RL', '1');

  // 13. Matched BJT Differential Pair
  const diffPair = new SchematicBuilder()
    .add('Vcc', 'DCSource', 80, 110, '12V', 90)
    .add('V1', 'ACSource', 140, 230, '0.02V 1kHz', 90)
    .add('Vbias', 'DCSource', 140, 380, '3V', 90)
    .add('Rc1', 'Resistor', 320, 90, '4.7k', 90)
    .add('Rc2', 'Resistor', 520, 90, '4.7k', 90)
    .add('Q1', 'TransistorNPN', 260, 230, '2N3904', 0)
    .add('Q2', 'TransistorNPN', 460, 230, '2N3904', 0)
    .add('Rtail', 'Resistor', 390, 310, '4.7k', 90)
    .gndPin('Vcc', '2', 0)
    .gndPin('Vbias', '2', 0)
    .gndPin('Rtail', '2', 0)
    .connect('Vcc', '1', 'Rc1', '1', 'vh')
    .connect('Rc1', '1', 'Rc2', '1', 'hv')
    .connect('Vbias', '1', 'V1', '2', 'hv')
    .connect('V1', '1', 'Q1', '1', 'hv')
    .connectViaY('Vbias', '1', 'Q2', '1', 435)
    .connect('Rc1', '2', 'Q1', '2')
    .connect('Rc2', '2', 'Q2', '2')
    .connect('Q1', '3', 'Rtail', '1', 'vh')
    .connect('Q2', '3', 'Rtail', '1', 'vh')
    .probeV('Q1', '2')
    .probeV('Q2', '2');

  // 14. Wien Bridge Sine Wave Oscillator (Opamp5 +/-15V)
  const wienOsc = new SchematicBuilder()
    .add('Vp', 'DCSource', 520, 60, '15V', 90)
    .add('Vn', 'DCSource', 520, 270, '15V', 90)
    .add('U1', 'Opamp5', 300, 200, 'LM741', 0)
    .add('Rf', 'Resistor', 300, 260, '22k', 0)
    .add('Rg', 'Resistor', 260, 290, '10k', 90)
    .add('R1', 'Resistor', 310, 100, '10k', 0)
    .add('C1', 'Capacitor', 200, 100, '10nF', 0)
    .add('R2', 'Resistor', 200, 250, '10k', 90)
    .add('C2', 'Capacitor', 140, 250, '10nF', 90)
    .gndPin('Vp', '2', 0)
    .gndPin('Vn', '1', 0)
    .gndPin('Rg', '2', 30)
    .gndPin('R2', '2', 30)
    .gndPin('C2', '2', 30)
    .connectViaY('U1', 'V+', 'Vp', '1', 40)
    .connect('U1', 'V-', 'Vn', '2', 'vh')
    .connect('U1', 'OUT', 'Rf', '2', 'vh')
    .connect('Rf', '1', 'U1', 'IN-', 'hv')
    .connect('Rf', '1', 'Rg', '1')
    .connect('U1', 'OUT', 'R1', '2', 'vh')
    .connect('R1', '1', 'C1', '2')
    .connect('C1', '1', 'U1', 'IN+', 'vh')
    .connect('U1', 'IN+', 'R2', '1', 'hv')
    .connect('U1', 'IN+', 'C2', '1', 'hv')
    .probeV('U1', 'OUT');

  // 15. RC Phase-Shift Oscillator (BJT 2N3904)
  const rcPhaseOsc = new SchematicBuilder()
    .add('Vcc', 'DCSource', 80, 100, '12V', 90)
    .add('R1', 'Resistor', 200, 90, '100k', 90)
    .add('R2', 'Resistor', 200, 250, '22k', 90)
    .add('Rc', 'Resistor', 320, 90, '4.7k', 90)
    .add('Q1', 'TransistorNPN', 260, 210, '2N3904', 0)
    .add('Re', 'Resistor', 320, 280, '470', 90)
    .add('Ce', 'Capacitor', 390, 280, '47u', 90)
    .add('C1', 'Capacitor', 420, 165, '10n', 0)
    .add('Rs1', 'Resistor', 520, 180, '4.7k', 90)
    .add('C2', 'Capacitor', 530, 165, '10n', 0)
    .add('Rs2', 'Resistor', 630, 180, '4.7k', 90)
    .add('C3', 'Capacitor', 640, 165, '10n', 0)
    .gndPin('Vcc', '2', 30)
    .gndPin('R2', '2', 30)
    .gndPin('Re', '2', 30)
    .gndPin('Ce', '2', 30)
    .gndPin('Rs1', '2', 30)
    .gndPin('Rs2', '2', 30)
    .connect('Vcc', '1', 'R1', '1', 'vh')
    .connect('R1', '1', 'Rc', '1', 'hv')
    .connect('R1', '2', 'Q1', '1', 'vh')
    .connect('R2', '1', 'Q1', '1', 'vh')
    .connect('Rc', '2', 'Q1', '2')
    .connect('Q1', '3', 'Re', '1', 'hv')
    .connect('Re', '1', 'Ce', '1', 'hv')
    .connect('Q1', '2', 'C1', '1', 'hv')
    .connect('C1', '2', 'Rs1', '1', 'hv')
    .connect('C1', '2', 'C2', '1')
    .connect('C2', '2', 'Rs2', '1', 'hv')
    .connect('C2', '2', 'C3', '1')
    .netLabel('C3', '2', 'BASE_FB', 20, 0)
    .netLabel('Q1', '1', 'BASE_FB', 0, -10)
    .probeV('Q1', '2');

  // 16. NPN BJT Current Mirror
  const currentMirror = new SchematicBuilder()
    .add('Vcc', 'DCSource', 80, 120, '10V', 90)
    .add('Rref', 'Resistor', 240, 100, '4.7k', 90)
    .add('Rload', 'Resistor', 420, 100, '2.2k', 90)
    .add('Q1', 'TransistorNPN', 190, 230, '2N3904', 0)
    .add('Q2', 'TransistorNPN', 370, 230, '2N3904', 0)
    .gndPin('Vcc', '2', 30)
    .gndPin('Q1', '3', 40)
    .gndPin('Q2', '3', 40)
    .connect('Vcc', '1', 'Rref', '1', 'vh')
    .connect('Rref', '1', 'Rload', '1', 'hv')
    .connect('Rref', '2', 'Q1', '2')
    .connect('Q1', '2', 'Q1', '1', 'vh')
    .connect('Q1', '1', 'Q2', '1', 'hv')
    .connect('Rload', '2', 'Q2', '2')
    .probeV('Q1', '2')
    .probeV('Q2', '2');

  // 17. NMOS Common-Source Amplifier
  const nmosAmp = new SchematicBuilder()
    .add('Vdd', 'DCSource', 200, 50, '12V', 0)
    .add('Vin', 'ACSource', 60, 220, '0.1V 1kHz', 90)
    .add('Cin', 'Capacitor', 140, 220, '10u', 0)
    .add('R1', 'Resistor', 270, 90, '100k', 90)
    .add('R2', 'Resistor', 270, 260, '47k', 90)
    .add('Rd', 'Resistor', 430, 90, '1k', 90)
    .add('M1', 'MosfetN', 370, 220, '2N7000', 0)
    .add('Cout', 'Capacitor', 480, 175, '10u', 0)
    .add('RL', 'Resistor', 610, 220, '10k', 90)
    .gndPin('Vdd', '2', 0)
    .gndPin('Vin', '2', 0)
    .gndPin('R2', '2', 30)
    .gndPin('M1', '3', 40)
    .gndPin('RL', '2', 30)
    .connectViaY('Vdd', '1', 'R1', '1', 30)
    .connect('R1', '1', 'Rd', '1', 'hv')
    .connect('Vin', '1', 'Cin', '1')
    .connect('Cin', '2', 'M1', '1', 'hv')
    .connect('R1', '2', 'M1', '1', 'vh')
    .connect('R2', '1', 'M1', '1', 'vh')
    .connect('Rd', '2', 'M1', '2')
    .connect('M1', '2', 'Cout', '1', 'vh')
    .connect('Cout', '2', 'RL', '1', 'hv')
    .probeV('Vin', '1')
    .probeV('RL', '1');

  // 18. BJT Class-AB Push-Pull Output Stage
  const classAB = new SchematicBuilder()
    .add('Vp', 'DCSource', 80, 90, '9V', 90)
    .add('Vn', 'DCSource', 80, 320, '9V', 90)
    .add('Rbias1', 'Resistor', 230, 90, '2.2k', 90)
    .add('D1', 'Diode', 230, 190, '1N4148', 90)
    .add('D2', 'Diode', 230, 285, '1N4148', 90)
    .add('Rbias2', 'Resistor', 230, 380, '2.2k', 90)
    .add('Vin', 'ACSource', 40, 200, '2V 1kHz', 90)
    .add('Cin', 'Capacitor', 100, 200, '10u', 0)
    .add('Q1', 'TransistorNPN', 390, 180, '2N3904', 0)
    .add('Q2', 'TransistorPNP', 390, 310, '2N3906', 0)
    .add('RL', 'Resistor', 540, 245, '100', 90)
    .gndPin('Vp', '2', 0)
    .gndPin('Vn', '1', 0)
    .gndPin('Vin', '2', 0)
    .gndPin('RL', '2', 30)
    .connect('Vp', '1', 'Rbias1', '1', 'hv')
    .connect('Rbias1', '1', 'Q1', '2', 'hv')
    .connect('Rbias1', '2', 'D1', '1')
    .connect('D1', '2', 'D2', '1')
    .connect('D2', '2', 'Rbias2', '1')
    .connect('Vn', '2', 'Rbias2', '2', 'hv')
    .connectViaX('Vn', '2', 'Q2', '2', 340)
    .connect('Vin', '1', 'Cin', '1')
    .connect('Cin', '2', 'D1', '2', 'vh')
    .connect('D1', '1', 'Q1', '1', 'hv')
    .connect('D2', '2', 'Q2', '1', 'hv')
    .connectViaX('Q1', '3', 'Q2', '3', 495)
    .connect('Q1', '3', 'RL', '1', 'hv')
    .probeV('Vin', '1')
    .probeV('RL', '1');

  // 18b. PTM 180nm NMOS Current Mirror (BSIM3)
  const ptmCurrentMirror = new SchematicBuilder()
    .add('Vdd', 'DCSource', 80, 100, '1.8V', 90)
    .add('Rref', 'Resistor', 300, 100, '1.5k', 90)
    .add('M1', 'MosfetN4', 240, 250, 'PTM_180NM_NMOS', 0, { props: { w: '2u', l: '360n' } })
    .add('Rload', 'Resistor', 520, 100, '500', 90)
    .add('M2', 'MosfetN4', 460, 250, 'PTM_180NM_NMOS', 0, { props: { w: '4u', l: '360n' } })
    .gndPin('Vdd', '2', 20)
    .gndPin('M1', '3', 30)
    .gndPin('M2', '3', 30)
    .connectNet({ x: 300, y: 60 }, ['Vdd', '1'], ['Rref', '1'], ['Rload', '1'])
    .connect('Rref', '2', 'M1', '2')
    .connect('Rload', '2', 'M2', '2')
    .wirePts({ x: 240, y: 250 }, { x: 200, y: 250 }, { x: 200, y: 190 }, { x: 300, y: 190 })
    .wirePts({ x: 460, y: 250 }, { x: 400, y: 250 }, { x: 400, y: 190 }, { x: 300, y: 190 })
    .connectViaX('M1', '4', 'M1', '3', 350)
    .connectViaX('M2', '4', 'M2', '3', 570)
    .probeV('M1', '2')
    .probeV('M2', '2');

  return [
    makeEntry(
      'common-emitter-amplifier',
      'Common Emitter BJT Amplifier',
      'analog',
      'Voltage-divider biased 2N3904 common-emitter stage with bypassed emitter degeneration delivering inverted AC voltage gain.',
      ceAmp,
      tran5m,
    ),
    makeEntry(
      'emitter-follower-buffer',
      'Emitter Follower (Common Collector)',
      'analog',
      '2N2222 common-collector unity-gain buffer offering high input impedance and low output impedance drive.',
      emitterFollower,
      tran5m,
    ),
    makeEntry(
      'common-base-amplifier',
      'Common Base BJT Amplifier',
      'analog',
      '2N3904 non-inverting common-base amplifier with AC-grounded base, low input impedance, and wide bandwidth.',
      commonBase,
      tran5m,
    ),
    makeEntry(
      'bjt-differential-pair',
      'Matched BJT Differential Pair',
      'analog',
      'Emitter-coupled 2N3904 long-tailed differential amplifier producing balanced anti-phase collector outputs.',
      diffPair,
      tran5m,
    ),
    makeEntry(
      'wien-bridge-oscillator',
      'Wien Bridge Sine Oscillator',
      'analog',
      'LM741 op-amp oscillator with series/parallel RC lead-lag Wien feedback generating sustained sine waves.',
      wienOsc,
      { analysisMode: 'transient', transientSettings: { endTime: '20m', step: '20u' } },
    ),
    makeEntry(
      'rc-phase-shift-oscillator',
      'RC Phase-Shift Oscillator',
      'analog',
      'Single-transistor 2N3904 inverting amplifier cascading three RC lead networks for 180° phase shift oscillation.',
      rcPhaseOsc,
      { analysisMode: 'transient', transientSettings: { endTime: '15m', step: '20u' } },
    ),
    makeEntry(
      'bjt-current-mirror',
      'NPN BJT Current Mirror',
      'analog',
      'Two matched 2N3904 transistors replicating an input reference branch current (~2mA) into the collector load.',
      currentMirror,
      { analysisMode: 'dc', dcSettings: { source: 'Vcc', start: '0', stop: '10', step: '0.5' } },
    ),
    makeEntry(
      'nmos-common-source-amp',
      'NMOS Common-Source Amplifier',
      'analog',
      'Biased 2N7000 N-channel MOSFET inverting small-signal amplifier with 1kΩ drain load resistor.',
      nmosAmp,
      tran5m,
    ),
    makeEntry(
      'bjt-class-ab-push-pull',
      'Class-AB Push-Pull Output Stage',
      'analog',
      'Complementary 2N3904/2N3906 emitter-follower stage with 1N4148 VBE diode biasing eliminating crossover distortion.',
      classAB,
      tran5m,
    ),
    makeEntry(
      'ptm-180nm-cmos-current-mirror',
      'PTM 180nm NMOS Current Mirror (BSIM3)',
      'analog',
      '4-terminal BSIM3v3 180nm Widlar/basic current mirror (M2 W=4u vs M1 W=2u, L=360n) with explicit Substrate Bulk ties mirroring 2x reference current.',
      ptmCurrentMirror,
      { analysisMode: 'dc', dcSettings: { source: 'Vdd', start: '0', stop: '1.8', step: '0.05' } },
    ),
  ];
}

// ============================================================================
// 3. DIGITAL LOGIC & SEQUENTIAL LAB (9 circuits)
// ============================================================================
function buildDigitalCircuits(): CommunityCircuit[] {
  const tran4m: BuildOptions = {
    analysisMode: 'transient',
    transientSettings: { endTime: '4m', step: '10u' },
  };
  const tran8m: BuildOptions = {
    analysisMode: 'transient',
    transientSettings: { endTime: '8m', step: '10u' },
  };

  // 19. NMOS Digital Logic Inverter
  const nmosInv = new SchematicBuilder()
    .add('Vdd', 'DCSource', 80, 100, '5V', 90)
    .add('Rd', 'Resistor', 320, 90, '10k', 90)
    .add('M1', 'MosfetN', 263, 250, '2N7000', 0)
    .add('Vin', 'ClockVoltage', 80, 250, '5V', 90)
    .gndPin('Vdd', '2', 30)
    .gndPin('Vin', '2', 30)
    .gndPin('M1', '3', 40)
    .connect('Vdd', '1', 'Rd', '1', 'vh')
    .connect('Rd', '2', 'M1', '2')
    .connect('Vin', '1', 'M1', '1', 'hv')
    .probeV('Vin', '1')
    .probeV('M1', '2');

  // 19b. PTM 45nm Complementary CMOS Inverter (BSIM4)
  const ptmCmosInv = new SchematicBuilder()
    .add('Vdd', 'DCSource', 80, 100, '1V', 90)
    .add('Vin', 'PulseVoltage', 80, 250, '0 1.0 0 5n 5n 0.5u 1u', 90)
    .add('MP', 'MosfetP4', 250, 140, 'PTM_45NM_PMOS', 0, { props: { w: '2u', l: '45n' } })
    .add('MN', 'MosfetN4', 250, 260, 'PTM_45NM_NMOS', 0, { props: { w: '1u', l: '45n' } })
    .add('Cl', 'Capacitor', 430, 180, '20f', 90)
    .gndPin('Vdd', '2', 0)
    .gndPin('Vin', '2', 0)
    .gndPin('MN', '3', 30)
    .gndPin('Cl', '2', 20)
    .connectNet({ x: 310, y: 70 }, ['Vdd', '1'], ['MP', '3'])
    .connectViaX('MP', '4', 'MP', '3', 360)
    .connectViaX('MN', '4', 'MN', '3', 360)
    .connectViaX('Vin', '1', 'MP', '1', 180)
    .connectViaX('Vin', '1', 'MN', '1', 180)
    .connect('MP', '2', 'MN', '2')
    .wirePts({ x: 310, y: 200 }, { x: 430, y: 200 }, { x: 430, y: 180 })
    .probeV('Vin', '1')
    .probeV('Cl', '1');

  // 19c. PTM 45nm CMOS 2-Input NAND Gate (BSIM4, 4-Terminal Body-Biased Stack)
  const ptmCmosNand2 = new SchematicBuilder()
    .add('Vdd', 'DCSource', 60, 100, '1V', 90)
    .add('VA', 'PulseVoltage', 60, 240, '0 1.0 0 5n 5n 0.4u 0.8u', 90)
    .add('VB', 'PulseVoltage', 60, 380, '0 1.0 0 5n 5n 0.8u 1.6u', 90)
    .add('MpA', 'MosfetP4', 240, 140, 'PTM_45NM_PMOS', 0, { props: { w: '2u', l: '45n' } })
    .add('MpB', 'MosfetP4', 410, 140, 'PTM_45NM_PMOS', 0, { props: { w: '2u', l: '45n' } })
    .add('MnA', 'MosfetN4', 240, 270, 'PTM_45NM_NMOS', 0, { props: { w: '2u', l: '45n' } })
    .add('MnB', 'MosfetN4', 240, 370, 'PTM_45NM_NMOS', 0, { props: { w: '2u', l: '45n' } })
    .add('Cl', 'Capacitor', 560, 190, '20f', 90)
    .gndPin('Vdd', '2', 0)
    .gndPin('VA', '2', 0)
    .gndPin('VB', '2', 0)
    .gndPin('MnB', '3', 30)
    .gndPin('Cl', '2', 20)
    .connectNet({ x: 300, y: 70 }, ['Vdd', '1'], ['MpA', '3'], ['MpB', '3'])
    .connectViaX('MpA', '4', 'MpA', '3', 350)
    .connectViaX('MpB', '4', 'MpB', '3', 520)
    .connect('MnA', '3', 'MnB', '2')
    .wirePts({ x: 300, y: 270 }, { x: 360, y: 270 }, { x: 360, y: 400 }, { x: 300, y: 400 })
    .connectViaX('MnB', '4', 'MnB', '3', 350)
    .connectViaX('MpA', '2', 'MnA', '2', 300)
    .wirePts({ x: 300, y: 200 }, { x: 470, y: 200 }, { x: 470, y: 170 })
    .wirePts({ x: 470, y: 200 }, { x: 560, y: 200 }, { x: 560, y: 190 })
    .netLabel('VA', '1', 'IN_A', 20, 0)
    .netLabel('MpA', '1', 'IN_A', -20, 0)
    .netLabel('MnA', '1', 'IN_A', -20, 0)
    .netLabel('VB', '1', 'IN_B', 20, 0)
    .netLabel('MpB', '1', 'IN_B', -20, 0)
    .netLabel('MnB', '1', 'IN_B', -20, 0)
    .probeV('Cl', '1');

  // 20. Combinational AND & OR Logic Gates
  const andOrGates = new SchematicBuilder()
    .add('VA', 'ClockVoltage', 60, 100, '5V', 90)
    .add('VB', 'PulseVoltage', 140, 100, '0 5 0 1n 1n 1m 2m', 90)
    .add('U_AND', 'GateAND', 280, 140, '', 0)
    .add('U_OR', 'GateOR', 280, 280, '', 0)
    .add('R_AND', 'Resistor', 430, 140, '10k', 0)
    .add('R_OR', 'Resistor', 430, 280, '10k', 0)
    .gndPin('VA', '2', 0)
    .gndPin('VB', '2', 0)
    .gndPin('R_AND', '2', 0)
    .gndPin('R_OR', '2', 0)
    .netLabel('VA', '1', 'SIG_A', 0, -15)
    .netLabel('VB', '1', 'SIG_B', 0, -15)
    .netLabel('U_AND', 'A', 'SIG_A', -20, 0)
    .netLabel('U_AND', 'B', 'SIG_B', -20, 0)
    .netLabel('U_OR', 'A', 'SIG_A', -20, 0)
    .netLabel('U_OR', 'B', 'SIG_B', -20, 0)
    .connect('U_AND', 'Y', 'R_AND', '1')
    .connect('U_OR', 'Y', 'R_OR', '1')
    .probeV('U_AND', 'Y')
    .probeV('U_OR', 'Y');

  // 21. Universal NAND & NOR Logic Gates
  const nandNorGates = new SchematicBuilder()
    .add('VA', 'ClockVoltage', 60, 100, '5V', 90)
    .add('VB', 'PulseVoltage', 140, 100, '0 5 0 1n 1n 1m 2m', 90)
    .add('U_NAND', 'GateNAND', 280, 140, '', 0)
    .add('U_NOR', 'GateNOR', 280, 280, '', 0)
    .add('R_NAND', 'Resistor', 430, 140, '10k', 0)
    .add('R_NOR', 'Resistor', 430, 280, '10k', 0)
    .gndPin('VA', '2', 0)
    .gndPin('VB', '2', 0)
    .gndPin('R_NAND', '2', 0)
    .gndPin('R_NOR', '2', 0)
    .netLabel('VA', '1', 'SIG_A', 0, -15)
    .netLabel('VB', '1', 'SIG_B', 0, -15)
    .netLabel('U_NAND', 'A', 'SIG_A', -20, 0)
    .netLabel('U_NAND', 'B', 'SIG_B', -20, 0)
    .netLabel('U_NOR', 'A', 'SIG_A', -20, 0)
    .netLabel('U_NOR', 'B', 'SIG_B', -20, 0)
    .connect('U_NAND', 'Y', 'R_NAND', '1')
    .connect('U_NOR', 'Y', 'R_NOR', '1')
    .probeV('U_NAND', 'Y')
    .probeV('U_NOR', 'Y');

  // 22. Half Adder (XOR Sum + AND Carry)
  const halfAdder = new SchematicBuilder()
    .add('VA', 'PulseVoltage', 60, 100, '0 5 0 1n 1n 0.5m 1m', 90)
    .add('VB', 'PulseVoltage', 140, 100, '0 5 0 1n 1n 1m 2m', 90)
    .add('U_SUM', 'GateXOR', 280, 140, '', 0)
    .add('U_CRY', 'GateAND', 280, 280, '', 0)
    .add('R_S', 'Resistor', 430, 140, '10k', 0)
    .add('R_C', 'Resistor', 430, 280, '10k', 0)
    .gndPin('VA', '2', 0)
    .gndPin('VB', '2', 0)
    .gndPin('R_S', '2', 0)
    .gndPin('R_C', '2', 0)
    .netLabel('VA', '1', 'BIT_A', 0, -15)
    .netLabel('VB', '1', 'BIT_B', 0, -15)
    .netLabel('U_SUM', 'A', 'BIT_A', -20, 0)
    .netLabel('U_SUM', 'B', 'BIT_B', -20, 0)
    .netLabel('U_CRY', 'A', 'BIT_A', -20, 0)
    .netLabel('U_CRY', 'B', 'BIT_B', -20, 0)
    .connect('U_SUM', 'Y', 'R_S', '1')
    .connect('U_CRY', 'Y', 'R_C', '1')
    .probeV('U_SUM', 'Y')
    .probeV('U_CRY', 'Y');

  // 23. Full Adder (2 XOR + 2 AND + 1 OR)
  const fullAdder = new SchematicBuilder()
    .add('VA', 'PulseVoltage', 60, 80, '0 5 0 1n 1n 0.5m 1m', 90)
    .add('VB', 'PulseVoltage', 120, 80, '0 5 0 1n 1n 1m 2m', 90)
    .add('VCin', 'PulseVoltage', 180, 80, '0 5 0 1n 1n 2m 4m', 90)
    .add('X1', 'GateXOR', 280, 120, '', 0)
    .add('A1', 'GateAND', 280, 260, '', 0)
    .add('X2', 'GateXOR', 470, 120, '', 0)
    .add('A2', 'GateAND', 470, 220, '', 0)
    .add('O1', 'GateOR', 660, 240, '', 0)
    .add('Rs', 'Resistor', 620, 120, '10k', 0)
    .add('Rc', 'Resistor', 800, 240, '10k', 0)
    .gndPin('VA', '2', 0)
    .gndPin('VB', '2', 0)
    .gndPin('VCin', '2', 0)
    .gndPin('Rs', '2', 0)
    .gndPin('Rc', '2', 0)
    .netLabel('VA', '1', 'FA_A', 0, -15)
    .netLabel('VB', '1', 'FA_B', 0, -15)
    .netLabel('VCin', '1', 'FA_CIN', 0, -15)
    .netLabel('X1', 'A', 'FA_A', -20, 0)
    .netLabel('X1', 'B', 'FA_B', -20, 0)
    .netLabel('A1', 'A', 'FA_A', -20, 0)
    .netLabel('A1', 'B', 'FA_B', -20, 0)
    .netLabel('X1', 'Y', 'P_NODE', 15, 0)
    .netLabel('X2', 'A', 'P_NODE', -20, 0)
    .netLabel('X2', 'B', 'FA_CIN', -20, 0)
    .netLabel('A2', 'A', 'P_NODE', -20, 0)
    .netLabel('A2', 'B', 'FA_CIN', -20, 0)
    .connectViaX('A2', 'Y', 'O1', 'A', 600)
    .connectViaX('A1', 'Y', 'O1', 'B', 600)
    .connect('X2', 'Y', 'Rs', '1')
    .connect('O1', 'Y', 'Rc', '1')
    .probeV('X2', 'Y')
    .probeV('O1', 'Y');

  // 24. Cross-Coupled NOR SR Latch (GateNOR pair with RC loop decoupling & t=0 Reset)
  const norSrLatch = new SchematicBuilder()
    .add('Vreset', 'PulseVoltage', 80, 105, '5 0 0 10n 10n 0.3m 4m', 90)
    .add('Vset', 'PulseVoltage', 80, 295, '0 5 1m 10n 10n 0.4m 4m', 90)
    .add('N1', 'GateNOR', 280, 120, '', 0)
    .add('N2', 'GateNOR', 280, 280, '', 0)
    .add('Rfb1', 'Resistor', 420, 120, '1k', 0)
    .add('Cq', 'Capacitor', 530, 120, '100p', 90)
    .add('Rfb2', 'Resistor', 420, 280, '1k', 0)
    .add('Cqb', 'Capacitor', 530, 280, '100p', 90)
    .gndPin('Vreset', '2', 0)
    .gndPin('Vset', '2', 0)
    .gndPin('Cq', '2', 0)
    .gndPin('Cqb', '2', 0)
    .connect('Vreset', '1', 'N1', 'A')
    .connect('Vset', '1', 'N2', 'B')
    .connect('N1', 'Y', 'Rfb1', '1')
    .connect('Rfb1', '2', 'Cq', '1')
    .netLabel('Cq', '1', 'Q_FB', 15, 0)
    .netLabel('N2', 'A', 'Q_FB', -25, 0)
    .connect('N2', 'Y', 'Rfb2', '1')
    .connect('Rfb2', '2', 'Cqb', '1')
    .netLabel('Cqb', '1', 'QB_FB', 15, 0)
    .netLabel('N1', 'B', 'QB_FB', -25, 0)
    .probeV('N1', 'Y')
    .probeV('N2', 'Y');

  // 25. SR Flip-Flop Bistable Latch Component
  const srFlipFlop = new SchematicBuilder()
    .add('VS', 'PulseVoltage', 80, 120, '5 0 0 10n 10n 0.3m 4m', 90)
    .add('VR', 'PulseVoltage', 140, 260, '0 5 1.5m 10n 10n 0.4m 4m', 90)
    .add('U1', 'SRFlipFlop', 280, 195, '', 0)
    .add('Rq', 'Resistor', 450, 150, '10k', 0)
    .add('Rqb', 'Resistor', 450, 240, '10k', 0)
    .gndPin('VS', '2', 0)
    .gndPin('VR', '2', 0)
    .gndPin('Rq', '2', 0)
    .gndPin('Rqb', '2', 0)
    .connect('VS', '1', 'U1', 'S', 'vh')
    .connect('VR', '1', 'U1', 'R', 'vh')
    .connect('U1', 'Q', 'Rq', '1', 'hv')
    .connect('U1', 'Q_bar', 'Rqb', '1', 'hv')
    .probeV('U1', 'Q')
    .probeV('U1', 'Q_bar');

  // 26. D Flip-Flop Synchronous Data Latch
  const dff7474 = new SchematicBuilder()
    .add('VD', 'PulseVoltage', 80, 100, '0 5 0.2m 10n 10n 1.2m 3m', 90)
    .add('VClk', 'PulseVoltage', 160, 260, '0 5 0.5m 10n 10n 0.5m 1m', 90)
    .add('U1', 'DFlipFlop', 320, 195, '', 0)
    .add('Rq', 'Resistor', 490, 150, '10k', 0)
    .add('Rqb', 'Resistor', 490, 240, '10k', 0)
    .gndPin('VD', '2', 0)
    .gndPin('VClk', '2', 0)
    .gndPin('Rq', '2', 0)
    .gndPin('Rqb', '2', 0)
    .connect('VD', '1', 'U1', 'D', 'vh')
    .connect('VClk', '1', 'U1', 'CLK', 'vh')
    .connect('U1', 'Q', 'Rq', '1', 'hv')
    .connect('U1', 'Q_bar', 'Rqb', '1', 'hv')
    .probeV('U1', 'D')
    .probeV('U1', 'Q')
    .probeV('U1', 'Q_bar');

  // 27. 4-Bit Asynchronous Counter (7490)
  const bit4Counter = new SchematicBuilder()
    .add('Vcc', 'DCSource', 200, 50, '5V', 0)
    .add('VClk', 'PulseVoltage', 60, 100, '0 5 0 10n 10n 0.5m 1m', 90)
    .add('U1', 'ic_7490', 340, 220, '7490', 0)
    .add('Rqa', 'Resistor', 610, 90, '10k', 0)
    .add('Rqb', 'Resistor', 610, 165, '10k', 0)
    .add('Rqc', 'Resistor', 610, 250, '10k', 0)
    .add('Rqd', 'Resistor', 610, 325, '10k', 0)
    .gndPin('Vcc', '2', 0)
    .gndPin('VClk', '2', 0)
    .gndPin('U1', 'GND', 0)
    .gndPin('Rqa', '2', 0)
    .gndPin('Rqb', '2', 0)
    .gndPin('Rqc', '2', 0)
    .gndPin('Rqd', '2', 0)
    .netLabel('Vcc', '1', 'VCC5', 0, -15)
    .netLabel('U1', 'VCC', 'VCC5', 0, -20)
    .netLabel('U1', 'R01', 'GND_R', -25, 0)
    .netLabel('U1', 'R02', 'GND_R', -25, 0)
    .netLabel('U1', 'GND', 'GND_R', 0, 20)
    .netLabel('VClk', '1', 'CLK_7490', 0, -15)
    .netLabel('U1', 'CLKA', 'CLK_7490', -25, 0)
    .netLabel('U1', 'QA', 'QA_NET', 0, 0)
    .netLabel('U1', 'CLKB', 'QA_NET', -25, 0)
    .connectViaX('U1', 'QA', 'Rqa', '1', 490)
    .connectViaX('U1', 'QB', 'Rqb', '1', 540)
    .connectViaX('U1', 'QC', 'Rqc', '1', 540)
    .connectViaX('U1', 'QD', 'Rqd', '1', 490)
    .probeV('U1', 'CLKA')
    .probeV('U1', 'QA')
    .probeV('U1', 'QB')
    .probeV('U1', 'QC')
    .probeV('U1', 'QD');

  return [
    makeEntry(
      'nmos-digital-inverter',
      'NMOS Digital Logic Inverter',
      'digital',
      '2N7000 N-channel MOSFET configured with a 10kΩ pull-up resistor inverting a 0-5V clock waveform.',
      nmosInv,
      tran4m,
    ),
    makeEntry(
      'and-or-logic-gates',
      '2-Input AND & OR Logic Gates',
      'digital',
      'Dual combinational logic demonstration comparing AND and OR truth-table outputs under staggered clock inputs.',
      andOrGates,
      tran4m,
    ),
    makeEntry(
      'nand-nor-universal-gates',
      'Universal NAND & NOR Logic Gates',
      'digital',
      'Universal 2-input NAND and NOR gate truth-table verification driven by orthogonal 1ms and 2ms square pulses.',
      nandNorGates,
      tran4m,
    ),
    makeEntry(
      'half-adder-circuit',
      'Combinational Half Adder',
      'digital',
      'Single-bit binary Half Adder built from a GateXOR Sum output and GateAND Carry output stepping through 00-11.',
      halfAdder,
      tran4m,
    ),
    makeEntry(
      'full-adder-circuit',
      '3-Input Combinational Full Adder',
      'digital',
      'Complete 3-bit Full Adder (A, B, Cin -> Sum, Cout) built from two XOR gates, two AND gates, and an OR carry combine.',
      fullAdder,
      tran8m,
    ),
    makeEntry(
      'sr-latch-cross-coupled-nor',
      'Cross-Coupled NOR SR Latch',
      'digital',
      'Bistable active-high Set/Reset latch constructed from cross-coupled 2-input NOR gates retaining output state.',
      norSrLatch,
      tran4m,
    ),
    makeEntry(
      'sr-flip-flop-latch',
      'SR Flip-Flop Memory Element',
      'digital',
      'Bistable SRFlipFlop driven by alternating Set and Reset pulses showing complementary Q and /Q switching.',
      srFlipFlop,
      tran4m,
    ),
    makeEntry(
      'd-flip-flop-7474',
      '7474 Rising-Edge D Flip-Flop',
      'digital',
      '74LS74 positive-edge-triggered D flip-flop latching input D onto Q at each rising CLK edge.',
      dff7474,
      tran8m,
    ),
    makeEntry(
      '4-bit-ripple-counter',
      '4-Bit Ripple Counter (7490)',
      'digital',
      '4-bit asynchronous decade/binary counter (7490) dividing the input clock across QA-QD outputs.',
      bit4Counter,
      tran8m,
    ),
    makeEntry(
      'ptm-45nm-cmos-inverter',
      'PTM 45nm CMOS Inverter (BSIM4)',
      'digital',
      '4-terminal BSIM4 45nm complementary CMOS inverter (PMOS W=2u, NMOS W=1u, L=45n) with separate N-Well and P-Substrate bulk ties.',
      ptmCmosInv,
      { analysisMode: 'transient', transientSettings: { endTime: '2.5u', step: '5n' } },
    ),
    makeEntry(
      'ptm-45nm-cmos-nand2',
      'PTM 45nm CMOS 2-Input NAND Gate',
      'digital',
      'Transistor-level 45nm BSIM4 2-input CMOS NAND gate demonstrating parallel PMOS pull-ups and series NMOS pull-downs with shared substrate bulk.',
      ptmCmosNand2,
      { analysisMode: 'transient', transientSettings: { endTime: '3.2u', step: '5n' } },
    ),
  ];
}

// ============================================================================
// 4. POWER ELECTRONICS & CONVERSION LAB (9 circuits)
// ============================================================================
function buildPowerCircuits(): CommunityCircuit[] {
  const tran50m: BuildOptions = {
    analysisMode: 'transient',
    transientSettings: { endTime: '50m', step: '0.1m' },
  };
  const tran2mSw: BuildOptions = {
    analysisMode: 'transient',
    transientSettings: { endTime: '2m', step: '2u' },
  };

  // 28. Half-Wave Diode Rectifier
  const halfWave = new SchematicBuilder()
    .add('V1', 'ACSource', 120, 180, '12V 60Hz', 90)
    .add('D1', 'Diode', 240, 180, '1N4007', 0)
    .add('RL', 'Resistor', 420, 180, '1k', 90)
    .gndPin('V1', '2', 40)
    .gndPin('RL', '2', 40)
    .connect('V1', '1', 'D1', '1')
    .connect('D1', '2', 'RL', '1')
    .probeV('V1', '1')
    .probeV('RL', '1');

  // 29. Full-Wave Bridge Rectifier with Capacitor Filter
  const bridgeFilter = new SchematicBuilder()
    .add('V1', 'ACSource', 140, 50, '15V 60Hz', 90)
    .add('BR1', 'BridgeRectifier', 290, 200, '1N4007', 0)
    .add('C1', 'Capacitor', 530, 110, '470u', 90)
    .add('RL', 'Resistor', 640, 110, '220', 90)
    .gndPin('BR1', '4', 0)
    .gndPin('C1', '2', 0)
    .gndPin('RL', '2', 0)
    .connect('V1', '2', 'BR1', '1', 'vh')
    .connectViaY('V1', '1', 'BR1', '2', 40)
    .connect('BR1', '3', 'C1', '1', 'vh')
    .connect('C1', '1', 'RL', '1', 'hv')
    .probeV('V1', '1')
    .probeV('RL', '1');

  // 30. DC-DC Buck Step-Down Converter (20kHz PWM via IRF9540 PMOS high-side + 1N5819)
  const buckConv = new SchematicBuilder()
    .add('Vin', 'DCSource', 80, 110, '12V', 90)
    .add('Vpwm', 'PulseVoltage', 170, 220, '0 12 0 50n 50n 30u 50u', 90)
    .add('M1', 'MosfetP', 240, 120, 'IRF9540', 90)
    .add('D1', 'DiodeSchottky', 360, 250, '1N5819', 270)
    .add('L1', 'Inductor', 420, 120, '100uH', 0)
    .add('C1', 'Capacitor', 560, 120, '47u', 90)
    .add('RL', 'Resistor', 660, 120, '22', 90)
    .gndPin('Vin', '2', 0)
    .gndPin('Vpwm', '2', 0)
    .gndPin('D1', '1', 0)
    .gndPin('C1', '2', 0)
    .gndPin('RL', '2', 0)
    .connect('Vin', '1', 'M1', '3', 'vh')
    .connect('Vpwm', '1', 'M1', '1', 'hv')
    .connect('M1', '2', 'L1', '1', 'hv')
    .connect('D1', '2', 'L1', '1', 'vh')
    .connect('L1', '2', 'C1', '1')
    .connect('C1', '1', 'RL', '1')
    .probeV('L1', '1')
    .probeV('RL', '1');

  // 31. DC-DC Boost Step-Up Converter (5V -> ~9V)
  const boostConv = new SchematicBuilder()
    .add('Vin', 'DCSource', 80, 120, '5V', 90)
    .add('L1', 'Inductor', 190, 120, '100uH', 0)
    .add('M1', 'MosfetN', 280, 220, 'IRF540', 0)
    .add('Vpwm', 'PulseVoltage', 140, 290, '0 10 0 20n 20n 25u 50u', 90)
    .add('D1', 'DiodeSchottky', 410, 120, '1N5819', 0)
    .add('C1', 'Capacitor', 560, 120, '47u', 90)
    .add('RL', 'Resistor', 660, 120, '100', 90)
    .gndPin('Vin', '2', 30)
    .gndPin('Vpwm', '2', 30)
    .gndPin('M1', '3', 40)
    .gndPin('C1', '2', 30)
    .gndPin('RL', '2', 30)
    .connect('Vin', '1', 'L1', '1')
    .connect('L1', '2', 'M1', '2', 'vh')
    .connect('Vpwm', '1', 'M1', '1', 'vh')
    .connect('L1', '2', 'D1', '1')
    .connect('D1', '2', 'C1', '1')
    .connect('C1', '1', 'RL', '1')
    .probeV('L1', '2')
    .probeV('RL', '1');

  // 32. Half-Wave Voltage Doubler (Cockcroft-Walton 1-stage)
  const vDoubler = new SchematicBuilder()
    .add('V1', 'ACSource', 100, 180, '10V 60Hz', 90)
    .add('C1', 'Capacitor', 200, 180, '100u', 0)
    .add('D1', 'Diode', 330, 270, '1N4007', 270)
    .add('D2', 'Diode', 370, 180, '1N4007', 0)
    .add('C2', 'Capacitor', 510, 180, '100u', 90)
    .add('RL', 'Resistor', 620, 180, '10k', 90)
    .gndPin('V1', '2', 0)
    .gndPin('D1', '1', 0)
    .gndPin('C2', '2', 0)
    .gndPin('RL', '2', 0)
    .connect('V1', '1', 'C1', '1')
    .connect('C1', '2', 'D1', '2')
    .connect('D1', '2', 'D2', '1')
    .connect('D2', '2', 'C2', '1')
    .connect('C2', '1', 'RL', '1')
    .probeV('V1', '1')
    .probeV('RL', '1');

  // 33. Zener Diode Shunt Regulator (5.1V)
  const zenerReg = new SchematicBuilder()
    .add('Vin', 'DCSource', 120, 160, '12V', 90)
    .add('Rs', 'Resistor', 240, 160, '220', 0)
    .add('DZ', 'DiodeZener', 400, 250, '1N4733A', 270)
    .add('RL', 'Resistor', 530, 160, '1k', 90)
    .gndPin('Vin', '2', 0)
    .gndPin('DZ', '1', 0)
    .gndPin('RL', '2', 0)
    .connect('Vin', '1', 'Rs', '1')
    .connect('Rs', '2', 'DZ', '2')
    .connect('DZ', '2', 'RL', '1')
    .probeV('RL', '1');

  // 34. 7805 +5V Linear Voltage Regulator
  const reg7805 = new SchematicBuilder()
    .add('Vin', 'DCSource', 100, 140, '12V', 90)
    .add('Cin', 'Capacitor', 200, 140, '10u', 90)
    .add('U1', 'VoltageRegulator7805', 290, 140, '7805', 0)
    .add('Cout', 'Capacitor', 440, 140, '100u', 90)
    .add('RL', 'Resistor', 550, 140, '100', 90)
    .gndPin('Vin', '2', 30)
    .gndPin('Cin', '2', 30)
    .gndPin('U1', 'GND', 40)
    .gndPin('Cout', '2', 30)
    .gndPin('RL', '2', 30)
    .connect('Vin', '1', 'Cin', '1')
    .connect('Cin', '1', 'U1', 'IN')
    .connect('U1', 'OUT', 'Cout', '1')
    .connect('Cout', '1', 'RL', '1')
    .probeV('U1', 'OUT');

  // 35. LM317 Adjustable Linear Regulator (6.0V)
  const regLm317 = new SchematicBuilder()
    .add('Vin', 'DCSource', 100, 140, '12V', 90)
    .add('U1', 'VoltageRegulatorLM317', 260, 140, 'LM317', 0)
    .add('R1', 'Resistor', 350, 140, '240', 90)
    .add('R2', 'Resistor', 350, 260, '910', 90)
    .add('Cout', 'Capacitor', 480, 140, '10u', 90)
    .add('RL', 'Resistor', 590, 140, '220', 90)
    .gndPin('Vin', '2', 30)
    .gndPin('R2', '2', 30)
    .gndPin('Cout', '2', 30)
    .gndPin('RL', '2', 30)
    .connect('Vin', '1', 'U1', 'IN')
    .connect('U1', 'OUT', 'R1', '1', 'hv')
    .connect('R1', '2', 'U1', 'GND', 'hv')
    .connect('R1', '2', 'R2', '1')
    .connect('U1', 'OUT', 'Cout', '1')
    .connect('Cout', '1', 'RL', '1')
    .probeV('U1', 'OUT');

  // 36. BJT Series-Pass Zener Voltage Regulator
  const seriesPassReg = new SchematicBuilder()
    .add('Vin', 'DCSource', 100, 120, '15V', 90)
    .add('Rbias', 'Resistor', 250, 120, '1k', 90)
    .add('DZ', 'DiodeZener', 250, 240, '1N4733A', 270)
    .add('Q1', 'TransistorNPN', 360, 190, '2N2222', 0)
    .add('RL', 'Resistor', 520, 240, '220', 90)
    .gndPin('Vin', '2', 30)
    .gndPin('DZ', '1', 40)
    .gndPin('RL', '2', 40)
    .connect('Vin', '1', 'Rbias', '1', 'hv')
    .connect('Vin', '1', 'Q1', '2', 'hv')
    .connect('Rbias', '2', 'Q1', '1', 'vh')
    .connect('Rbias', '2', 'DZ', '2', 'hv')
    .connect('Q1', '3', 'RL', '1', 'hv')
    .probeV('RL', '1');

  return [
    makeEntry(
      'half-wave-diode-rectifier',
      'Half-Wave Diode Rectifier',
      'power',
      '1N4007 silicon diode half-wave rectifier passing positive 60Hz half-cycles into a 1kΩ load.',
      halfWave,
      tran50m,
    ),
    makeEntry(
      'full-wave-bridge-rectifier-filter',
      'Full-Wave Bridge Rectifier & Filter',
      'power',
      '4-diode 1N4007 bridge rectifier smoothed by a 470µF reservoir capacitor delivering low-ripple DC.',
      bridgeFilter,
      tran50m,
    ),
    makeEntry(
      'dc-dc-buck-converter',
      'DC-DC Buck Step-Down Converter',
      'power',
      '20kHz PWM P-MOSFET buck chopper with 1N5819 freewheeling Schottky diode and LC filter stepping 12V down.',
      buckConv,
      tran2mSw,
    ),
    makeEntry(
      'dc-dc-boost-converter',
      'DC-DC Boost Step-Up Converter',
      'power',
      'IRF540 low-side switching boost converter stepping a 5V DC supply above 9V across a 100Ω load.',
      boostConv,
      tran2mSw,
    ),
    makeEntry(
      'cockcroft-walton-voltage-doubler',
      'Half-Wave Voltage Doubler',
      'power',
      'Two-diode Villard/Cockcroft-Walton voltage multiplier charging an output capacitor near 2× AC peak.',
      vDoubler,
      { analysisMode: 'transient', transientSettings: { endTime: '120m', step: '0.2m' } },
    ),
    makeEntry(
      'zener-shunt-regulator',
      'Zener Diode Shunt Regulator (5.1V)',
      'power',
      '1N4733A 5.1V reverse-breakdown shunt regulator clamping load voltage across a 0-15V DC input sweep.',
      zenerReg,
      { analysisMode: 'dc', dcSettings: { source: 'Vin', start: '0', stop: '15', step: '0.5' } },
    ),
    makeEntry(
      'lm7805-5v-regulator',
      '7805 +5V Linear Regulator',
      'power',
      'Classic 7805 three-terminal linear regulator with bypass capacitors holding a steady 5.0V rail above dropout.',
      reg7805,
      { analysisMode: 'dc', dcSettings: { source: 'Vin', start: '0', stop: '15', step: '0.5' } },
    ),
    makeEntry(
      'lm317-adjustable-regulator',
      'LM317 Adjustable Voltage Regulator',
      'power',
      'Programmable LM317 linear regulator using 240Ω/910Ω feedback divider to generate 6.0V DC.',
      regLm317,
      { analysisMode: 'transient', transientSettings: { endTime: '5m', step: '50u' } },
    ),
    makeEntry(
      'bjt-series-pass-regulator',
      'BJT Series-Pass Linear Regulator',
      'power',
      'Discrete Zener-referenced 2N2222 series-pass voltage regulator buffering a 5.1V reference into a 220Ω load.',
      seriesPassReg,
      { analysisMode: 'transient', transientSettings: { endTime: '5m', step: '50u' } },
    ),
  ];
}

// ============================================================================
// 5. 555 TIMER IC LAB (9 circuits)
// ============================================================================
function buildTimer555Circuits(): CommunityCircuit[] {
  const tran10m: BuildOptions = {
    analysisMode: 'transient',
    transientSettings: { endTime: '10m', step: '20u' },
  };

  // Helper building standard 555 astable wiring with zero overlapping pin corridors
  const make555Astable = (ra: string, rb: string, cap: string, vcc = '5V') =>
    new SchematicBuilder()
      .add('V1', 'DCSource', 80, 95, vcc, 90)
      .add('U1', 'Timer555', 420, 200, '', 0)
      .add('Ra', 'Resistor', 220, 95, ra, 90)
      .add('Rb', 'Resistor', 220, 200, rb, 90)
      .add('C1', 'Capacitor', 220, 310, cap, 90)
      .add('Ccon', 'Capacitor', 390, 310, '10n', 90)
      .gndPin('V1', '2', 0)
      .gndPin('C1', '2', 0)
      .gndPin('U1', 'GND', 0)
      .gndPin('Ccon', '2', 0)
      .connect('V1', '1', 'Ra', '1')
      .connect('Ra', '1', 'U1', 'VCC')
      .connect('U1', 'VCC', 'U1', 'RST', 'vh')
      .connect('Ra', '2', 'Rb', '1')
      .connectViaX('Rb', '1', 'U1', 'DIS', 310)
      .connect('Rb', '2', 'C1', '1')
      .connectViaX('C1', '1', 'U1', 'THR', 330)
      .wirePts({ x: 330, y: 200 }, { x: 330, y: 230 })
      .wirePts({ x: 330, y: 230 }, { x: 390, y: 230 })
      .connect('U1', 'CON', 'Ccon', '1')
      .probeV('U1', 'OUT')
      .probeV('U1', 'THR');

  // 37. 555 Astable Multivibrator (~685 Hz)
  const astable685 = make555Astable('1k', '10k', '100n');

  // 38. 555 50% Duty-Cycle Square Oscillator (steering diode across Rb)
  const astable50 = new SchematicBuilder()
    .add('V1', 'DCSource', 80, 95, '5V', 90)
    .add('U1', 'Timer555', 420, 200, '', 0)
    .add('Ra', 'Resistor', 220, 95, '10k', 90)
    .add('Rb', 'Resistor', 220, 200, '10k', 90)
    .add('D1', 'Diode', 160, 200, '1N4148', 90)
    .add('C1', 'Capacitor', 220, 310, '100n', 90)
    .add('Ccon', 'Capacitor', 390, 310, '10n', 90)
    .gndPin('V1', '2', 0)
    .gndPin('C1', '2', 0)
    .gndPin('U1', 'GND', 0)
    .gndPin('Ccon', '2', 0)
    .connect('V1', '1', 'Ra', '1')
    .connect('Ra', '1', 'U1', 'VCC')
    .connect('U1', 'VCC', 'U1', 'RST', 'vh')
    .connect('Ra', '2', 'Rb', '1')
    .connect('Rb', '1', 'D1', '1', 'hv')
    .connect('Rb', '2', 'D1', '2', 'hv')
    .connectViaX('Rb', '1', 'U1', 'DIS', 310)
    .connect('Rb', '2', 'C1', '1')
    .connectViaX('C1', '1', 'U1', 'THR', 330)
    .wirePts({ x: 330, y: 200 }, { x: 330, y: 230 })
    .wirePts({ x: 330, y: 230 }, { x: 390, y: 230 })
    .connect('U1', 'CON', 'Ccon', '1')
    .probeV('U1', 'OUT');

  // 39. 555 Monostable One-Shot Pulse Generator (tw = 1.1 * 10k * 220n = 2.42ms)
  const monostable = new SchematicBuilder()
    .add('V1', 'DCSource', 80, 95, '5V', 90)
    .add('U1', 'Timer555', 420, 200, '', 0)
    .add('R1', 'Resistor', 220, 95, '10k', 90)
    .add('C1', 'Capacitor', 220, 220, '220n', 90)
    .add('Vtrig', 'PulseVoltage', 140, 240, '5 0 1m 10n 10n 150u 10m', 90)
    .add('Ccon', 'Capacitor', 390, 310, '10n', 90)
    .gndPin('V1', '2', 0)
    .gndPin('C1', '2', 0)
    .gndPin('Vtrig', '2', 0)
    .gndPin('U1', 'GND', 0)
    .gndPin('Ccon', '2', 0)
    .connect('V1', '1', 'R1', '1')
    .connect('R1', '1', 'U1', 'VCC')
    .connect('U1', 'VCC', 'U1', 'RST', 'vh')
    .connectViaX('R1', '2', 'U1', 'DIS', 310)
    .connectViaX('R1', '2', 'U1', 'THR', 330)
    .connect('R1', '2', 'C1', '1')
    .connectViaX('Vtrig', '1', 'U1', 'TRI', 290)
    .connect('U1', 'CON', 'Ccon', '1')
    .probeV('U1', 'TRI')
    .probeV('U1', 'OUT');

  // 40. 555 PWM Generator via CON Control Voltage Modulation
  const pwm555 = new SchematicBuilder()
    .add('V1', 'DCSource', 80, 95, '5V', 90)
    .add('U1', 'Timer555', 420, 200, '', 0)
    .add('Ra', 'Resistor', 220, 95, '1k', 90)
    .add('Rb', 'Resistor', 220, 200, '2.2k', 90)
    .add('C1', 'Capacitor', 220, 310, '47n', 90)
    .add('Vdc_mod', 'DCSource', 140, 460, '3.3V', 90)
    .add('Vmod', 'ACSource', 260, 460, '1.2V 200Hz', 0)
    .gndPin('V1', '2', 0)
    .gndPin('C1', '2', 0)
    .gndPin('Vdc_mod', '2', 0)
    .gndPin('U1', 'GND', 0)
    .connect('V1', '1', 'Ra', '1')
    .connect('Ra', '1', 'U1', 'VCC')
    .connect('U1', 'VCC', 'U1', 'RST', 'vh')
    .connect('Ra', '2', 'Rb', '1')
    .connectViaX('Rb', '1', 'U1', 'DIS', 310)
    .connect('Rb', '2', 'C1', '1')
    .connectViaX('C1', '1', 'U1', 'THR', 330)
    .wirePts({ x: 330, y: 200 }, { x: 330, y: 230 })
    .wirePts({ x: 330, y: 230 }, { x: 390, y: 230 })
    .connect('Vdc_mod', '1', 'Vmod', '1')
    .connectViaX('Vmod', '2', 'U1', 'CON', 360)
    .probeV('U1', 'CON')
    .probeV('U1', 'OUT');

  // 41. 555 1Hz LED Flasher Circuit
  const ledFlasher555 = new SchematicBuilder()
    .add('V1', 'DCSource', 80, 95, '9V', 90)
    .add('U1', 'Timer555', 420, 200, '', 0)
    .add('Ra', 'Resistor', 220, 95, '4.7k', 90)
    .add('Rb', 'Resistor', 220, 200, '68k', 90)
    .add('C1', 'Capacitor', 220, 310, '10u', 90)
    .add('Ccon', 'Capacitor', 390, 310, '10n', 90)
    .add('Rled', 'Resistor', 600, 170, '330', 0)
    .add('LED1', 'LED', 710, 170, '', 90)
    .gndPin('V1', '2', 0)
    .gndPin('C1', '2', 0)
    .gndPin('U1', 'GND', 0)
    .gndPin('Ccon', '2', 0)
    .gndPin('LED1', '2', 0)
    .connect('V1', '1', 'Ra', '1')
    .connect('Ra', '1', 'U1', 'VCC')
    .connect('U1', 'VCC', 'U1', 'RST', 'vh')
    .connect('Ra', '2', 'Rb', '1')
    .connectViaX('Rb', '1', 'U1', 'DIS', 310)
    .connect('Rb', '2', 'C1', '1')
    .connectViaX('C1', '1', 'U1', 'THR', 330)
    .wirePts({ x: 330, y: 200 }, { x: 330, y: 230 })
    .wirePts({ x: 330, y: 230 }, { x: 390, y: 230 })
    .connect('U1', 'CON', 'Ccon', '1')
    .connect('U1', 'OUT', 'Rled', '1')
    .connect('Rled', '2', 'LED1', '1')
    .probeV('U1', 'OUT');

  // 42. 555 High-Frequency 40kHz Ultrasonic Driver
  const ultrasonic555 = make555Astable('1.8k', '1.8k', '6.8n', '5V');

  // 43. 555 Bistable Set/Reset Flip-Flop
  const bistable555 = new SchematicBuilder()
    .add('V1', 'DCSource', 80, 95, '5V', 90)
    .add('U1', 'Timer555', 420, 200, '', 0)
    .add('Vrst', 'PulseVoltage', 160, 150, '5 0 2.5m 10n 10n 200u 5m', 90)
    .add('Vset', 'PulseVoltage', 160, 280, '0 5 0.2m 10n 10n 4.6m 5m', 90)
    .add('Ccon', 'Capacitor', 390, 310, '10n', 90)
    .gndPin('V1', '2', 0)
    .gndPin('Vrst', '2', 0)
    .gndPin('Vset', '2', 0)
    .gndPin('U1', 'GND', 0)
    .gndPin('Ccon', '2', 0)
    .netLabel('U1', 'THR', 'GND', -20, 0)
    .connect('V1', '1', 'U1', 'VCC', 'hv')
    .connectViaX('Vrst', '1', 'U1', 'RST', 310)
    .connectViaX('Vset', '1', 'U1', 'TRI', 330)
    .connect('U1', 'CON', 'Ccon', '1')
    .probeV('U1', 'OUT');

  // 44. 555 Low-Side MOSFET Power Load Driver
  const mosfetDriver555 = new SchematicBuilder()
    .add('V1', 'DCSource', 80, 95, '12V', 90)
    .add('U1', 'Timer555', 420, 200, '', 0)
    .add('Ra', 'Resistor', 220, 95, '1k', 90)
    .add('Rb', 'Resistor', 220, 200, '4.7k', 90)
    .add('C1', 'Capacitor', 220, 310, '100n', 90)
    .add('Ccon', 'Capacitor', 390, 310, '10n', 90)
    .add('Rg', 'Resistor', 590, 170, '47', 0)
    .add('RL', 'Resistor', 730, 80, '100', 90)
    .add('M1', 'MosfetN', 673, 250, '2N7000', 0)
    .gndPin('V1', '2', 0)
    .gndPin('C1', '2', 0)
    .gndPin('U1', 'GND', 0)
    .gndPin('Ccon', '2', 0)
    .gndPin('M1', '3', 0)
    .connect('V1', '1', 'Ra', '1')
    .connect('Ra', '1', 'U1', 'VCC')
    .connectViaY('U1', 'VCC', 'RL', '1', 55)
    .connect('U1', 'VCC', 'U1', 'RST', 'vh')
    .connect('Ra', '2', 'Rb', '1')
    .connectViaX('Rb', '1', 'U1', 'DIS', 310)
    .connect('Rb', '2', 'C1', '1')
    .connectViaX('C1', '1', 'U1', 'THR', 330)
    .wirePts({ x: 330, y: 200 }, { x: 330, y: 230 })
    .wirePts({ x: 330, y: 230 }, { x: 390, y: 230 })
    .connect('U1', 'CON', 'Ccon', '1')
    .connect('U1', 'OUT', 'Rg', '1')
    .connect('Rg', '2', 'M1', '1', 'hv')
    .connect('RL', '2', 'M1', '2')
    .probeV('U1', 'OUT')
    .probeV('M1', '2');

  // 45. 555 AC-Coupled Audible Buzzer Tone Generator
  const buzzer555 = new SchematicBuilder()
    .add('V1', 'DCSource', 80, 95, '9V', 90)
    .add('U1', 'Timer555', 420, 200, '', 0)
    .add('Ra', 'Resistor', 220, 95, '4.7k', 90)
    .add('Rb', 'Resistor', 220, 200, '4.7k', 90)
    .add('C1', 'Capacitor', 220, 310, '100n', 90)
    .add('Ccon', 'Capacitor', 390, 310, '10n', 90)
    .add('Cout', 'Capacitor', 600, 170, '10u', 0)
    .add('Rspk', 'Resistor', 720, 170, '100', 90)
    .gndPin('V1', '2', 0)
    .gndPin('C1', '2', 0)
    .gndPin('U1', 'GND', 0)
    .gndPin('Ccon', '2', 0)
    .gndPin('Rspk', '2', 0)
    .connect('V1', '1', 'Ra', '1')
    .connect('Ra', '1', 'U1', 'VCC')
    .connect('U1', 'VCC', 'U1', 'RST', 'vh')
    .connect('Ra', '2', 'Rb', '1')
    .connectViaX('Rb', '1', 'U1', 'DIS', 310)
    .connect('Rb', '2', 'C1', '1')
    .connectViaX('C1', '1', 'U1', 'THR', 330)
    .wirePts({ x: 330, y: 200 }, { x: 330, y: 230 })
    .wirePts({ x: 330, y: 230 }, { x: 390, y: 230 })
    .connect('U1', 'CON', 'Ccon', '1')
    .connect('U1', 'OUT', 'Cout', '1')
    .connect('Cout', '2', 'Rspk', '1')
    .probeV('U1', 'OUT')
    .probeV('Rspk', '1');

  return [
    makeEntry(
      '555-astable-multivibrator',
      '555 Astable Multivibrator (~685 Hz)',
      '555-timer',
      'Standard free-running 555 timer square-wave oscillator (1kΩ, 10kΩ, 100nF) outputting ~685Hz.',
      astable685,
      tran10m,
    ),
    makeEntry(
      '555-50-percent-duty-oscillator',
      '555 50% Duty-Cycle Oscillator',
      '555-timer',
      'Astable 555 topology adding a 1N4148 bypass diode across RB for near-symmetric 50% charge/discharge times.',
      astable50,
      tran10m,
    ),
    makeEntry(
      '555-monostable-one-shot',
      '555 Monostable One-Shot Pulse Generator',
      '555-timer',
      'Falling-edge triggered 555 monostable producing a calibrated 2.42ms high pulse (t = 1.1·R·C).',
      monostable,
      { analysisMode: 'transient', transientSettings: { endTime: '8m', step: '20u' } },
    ),
    makeEntry(
      '555-pwm-modulator',
      '555 PWM Generator (Control Voltage)',
      '555-timer',
      'Pulse-width modulator varying astable threshold reference dynamically via pin 5 (CON) 200Hz modulation.',
      pwm555,
      tran10m,
    ),
    makeEntry(
      '555-1hz-led-flasher',
      '555 1Hz LED Flasher',
      '555-timer',
      'Classic 9V slow astable 555 timer blinking a current-limited indicator LED around 1Hz.',
      ledFlasher555,
      { analysisMode: 'transient', transientSettings: { endTime: '3', step: '5m' } },
    ),
    makeEntry(
      '555-40khz-ultrasonic-driver',
      '555 40kHz Square Clock Source',
      '555-timer',
      'High-speed 555 astable tuned to ~39.4kHz for ultrasonic transducer or digital clocking labs.',
      ultrasonic555,
      { analysisMode: 'transient', transientSettings: { endTime: '200u', step: '0.5u' } },
    ),
    makeEntry(
      '555-bistable-flip-flop',
      '555 Bistable Set-Reset Latch',
      '555-timer',
      'Dual comparator flip-flop mode toggling high on active-low TRI trigger and latching until RST pulse.',
      bistable555,
      { analysisMode: 'transient', transientSettings: { endTime: '5m', step: '10u' } },
    ),
    makeEntry(
      '555-mosfet-load-driver',
      '555 Low-Side MOSFET Load Driver',
      '555-timer',
      '12V 555 timer gate-driving a 2N7000 N-MOSFET to switch a 100Ω power load.',
      mosfetDriver555,
      tran10m,
    ),
    makeEntry(
      '555-audible-tone-generator',
      '555 Audible 1kHz Tone Generator',
      '555-timer',
      'Astable 555 (~1kHz) AC-coupled via a 10µF blocking capacitor into a 100Ω speaker load.',
      buzzer555,
      tran10m,
    ),
  ];
}

// ============================================================================
// 6. OPERATIONAL AMPLIFIER LAB (9 circuits)
// ============================================================================
function buildOpampCircuits(): CommunityCircuit[] {
  const tran4m: BuildOptions = {
    analysisMode: 'transient',
    transientSettings: { endTime: '4m', step: '10u' },
  };

  // 46. Inverting Op-Amp Amplifier (Av = -10)
  const invertingOpamp = new SchematicBuilder()
    .add('Vin', 'ACSource', 100, 165, '0.5V 1kHz', 90)
    .add('Rin', 'Resistor', 170, 165, '1k', 0)
    .add('Rf', 'Resistor', 310, 230, '10k', 0)
    .add('U1', 'Opamp', 310, 150, 'ideal', 0)
    .gndPin('Vin', '2', 30)
    .gndPin('U1', 'IN+', 0)
    .connect('Vin', '1', 'Rin', '1')
    .connect('Rin', '2', 'U1', 'IN-', 'hv')
    .connect('U1', 'IN-', 'Rf', '1', 'vh')
    .connect('Rf', '2', 'U1', 'OUT', 'hv')
    .probeV('Vin', '1')
    .probeV('U1', 'OUT');

  // 47. Non-Inverting Op-Amp Amplifier (Av = +3)
  const nonInvertingOpamp = new SchematicBuilder()
    .add('Vin', 'ACSource', 100, 135, '1V 1kHz', 90)
    .add('U1', 'Opamp', 280, 150, 'ideal', 0)
    .add('R1', 'Resistor', 200, 240, '10k', 90)
    .add('Rf', 'Resistor', 290, 240, '20k', 0)
    .gndPin('Vin', '2', 30)
    .gndPin('R1', '2', 30)
    .connect('Vin', '1', 'U1', 'IN+', 'hv')
    .connect('R1', '1', 'U1', 'IN-', 'hv')
    .connect('U1', 'IN-', 'Rf', '1', 'vh')
    .connect('Rf', '2', 'U1', 'OUT', 'hv')
    .probeV('Vin', '1')
    .probeV('U1', 'OUT');

  // 48. Unity-Gain Voltage Follower Buffer
  const voltageFollower = new SchematicBuilder()
    .add('Vin', 'ACSource', 100, 135, '2V 1kHz', 90)
    .add('U1', 'Opamp', 280, 150, 'ideal', 0)
    .add('RL', 'Resistor', 430, 150, '1k', 90)
    .gndPin('Vin', '2', 30)
    .gndPin('RL', '2', 30)
    .connect('Vin', '1', 'U1', 'IN+', 'hv')
    .connectViaY('U1', 'OUT', 'U1', 'IN-', 220)
    .connect('U1', 'OUT', 'RL', '1')
    .probeV('Vin', '1')
    .probeV('RL', '1');

  // 49. Two-Input Weighted Summing Amplifier
  const summingOpamp = new SchematicBuilder()
    .add('V1', 'ACSource', 100, 120, '1V 1kHz', 90)
    .add('V2', 'ACSource', 100, 260, '1V 3kHz', 90)
    .add('R1', 'Resistor', 190, 120, '10k', 0)
    .add('R2', 'Resistor', 190, 260, '10k', 0)
    .add('U1', 'Opamp', 360, 180, 'ideal', 0)
    .add('Rf', 'Resistor', 360, 260, '10k', 0)
    .gndPin('V1', '2', 0)
    .gndPin('V2', '2', 0)
    .gndPin('U1', 'IN+', 0)
    .connect('V1', '1', 'R1', '1')
    .connect('V2', '1', 'R2', '1')
    .connectViaX('R1', '2', 'U1', 'IN-', 315)
    .connectViaX('R2', '2', 'U1', 'IN-', 315)
    .connect('U1', 'IN-', 'Rf', '1', 'vh')
    .connect('Rf', '2', 'U1', 'OUT', 'hv')
    .probeV('V1', '1')
    .probeV('U1', 'OUT');

  // 50. Differential (Difference) Op-Amp Amplifier
  const diffOpamp = new SchematicBuilder()
    .add('V1', 'ACSource', 100, 120, '2V 1kHz', 90)
    .add('V2', 'ACSource', 100, 260, '0.5V 1kHz', 90)
    .add('R1', 'Resistor', 210, 120, '10k', 0)
    .add('Rg', 'Resistor', 330, 60, '10k', 90)
    .add('R2', 'Resistor', 210, 260, '10k', 0)
    .add('Rf', 'Resistor', 360, 320, '10k', 0)
    .add('U1', 'Opamp', 360, 200, 'ideal', 0)
    .gndPin('V1', '2', 20)
    .gndPin('V2', '2', 20)
    .gndPin('Rg', '1', 0)
    .connect('V1', '1', 'R1', '1')
    .connect('R1', '2', 'U1', 'IN+', 'hv')
    .connect('U1', 'IN+', 'Rg', '2', 'vh')
    .connect('V2', '1', 'R2', '1')
    .connect('R2', '2', 'U1', 'IN-', 'hv')
    .connect('U1', 'IN-', 'Rf', '1', 'vh')
    .connect('Rf', '2', 'U1', 'OUT', 'hv')
    .probeV('V1', '1')
    .probeV('U1', 'OUT');

  // 51. Op-Amp RC Integrator (Square -> Triangle wave)
  const integratorOpamp = new SchematicBuilder()
    .add('Vin', 'PulseVoltage', 100, 165, '-2.5 2.5 0 10n 10n 0.5m 1m', 90)
    .add('Rin', 'Resistor', 190, 165, '1k', 0)
    .add('Cf', 'Capacitor', 330, 230, '100n', 0)
    .add('Rdc', 'Resistor', 330, 290, '100k', 0)
    .add('U1', 'Opamp', 330, 150, 'ideal', 0)
    .gndPin('Vin', '2', 30)
    .gndPin('U1', 'IN+', 0)
    .connect('Vin', '1', 'Rin', '1')
    .connect('Rin', '2', 'U1', 'IN-', 'hv')
    .connect('U1', 'IN-', 'Cf', '1', 'vh')
    .connect('Cf', '1', 'Rdc', '1', 'vh')
    .connect('Cf', '2', 'U1', 'OUT', 'hv')
    .connect('Rdc', '2', 'Cf', '2', 'vh')
    .probeV('Vin', '1')
    .probeV('U1', 'OUT');

  // 52. Op-Amp RC Differentiator
  const diffRcOpamp = new SchematicBuilder()
    .add('Vin', 'PulseVoltage', 100, 165, '0 5 0 50u 50u 0.5m 1m', 90)
    .add('Cin', 'Capacitor', 190, 165, '10n', 0)
    .add('Rf', 'Resistor', 330, 230, '10k', 0)
    .add('U1', 'Opamp', 330, 150, 'ideal', 0)
    .gndPin('Vin', '2', 30)
    .gndPin('U1', 'IN+', 0)
    .connect('Vin', '1', 'Cin', '1')
    .connect('Cin', '2', 'U1', 'IN-', 'hv')
    .connect('U1', 'IN-', 'Rf', '1', 'vh')
    .connect('Rf', '2', 'U1', 'OUT', 'hv')
    .probeV('Vin', '1')
    .probeV('U1', 'OUT');

  // 53. Inverting Schmitt Trigger Hysteresis Comparator
  const schmittTrigger = new SchematicBuilder()
    .add('Vin', 'ACSource', 100, 220, '5V 200Hz', 90)
    .add('U1', 'Opamp', 320, 160, 'ideal', 0)
    .add('R1', 'Resistor', 320, 60, '10k', 0)
    .add('R2', 'Resistor', 240, 60, '20k', 90)
    .gndPin('Vin', '2', 30)
    .gndPin('R2', '2', 30)
    .connect('Vin', '1', 'U1', 'IN-', 'hv')
    .connect('U1', 'IN+', 'R1', '1', 'vh')
    .connect('R1', '1', 'R2', '1')
    .connect('R1', '2', 'U1', 'OUT', 'vh')
    .probeV('Vin', '1')
    .probeV('U1', 'OUT');

  // 54. Second-Order Sallen-Key Active Low-Pass Filter (fc ~ 1.59 kHz)
  const sallenKeyLpf = new SchematicBuilder()
    .add('Vin', 'ACSource', 100, 180, '1V 1kHz', 90)
    .add('R1', 'Resistor', 190, 180, '10k', 0)
    .add('R2', 'Resistor', 310, 180, '10k', 0)
    .add('C1', 'Capacitor', 300, 100, '10n', 0)
    .add('C2', 'Capacitor', 420, 260, '10n', 90)
    .add('U1', 'Opamp', 450, 195, 'ideal', 0)
    .gndPin('Vin', '2', 0)
    .gndPin('C2', '2', 0)
    .connect('Vin', '1', 'R1', '1')
    .connect('R1', '2', 'R2', '1')
    .connect('R2', '2', 'U1', 'IN+', 'hv')
    .connect('U1', 'IN+', 'C2', '1', 'hv')
    .connect('R1', '2', 'C1', '1', 'vh')
    .connect('C1', '2', 'U1', 'OUT', 'hv')
    .connectViaY('U1', 'OUT', 'U1', 'IN-', 245)
    .probeV('U1', 'OUT');

  return [
    makeEntry(
      'inverting-opamp-amplifier',
      'Inverting Op-Amp Amplifier (Av = -10)',
      'op-amp',
      'Closed-loop inverting amplifier with 1kΩ input and 10kΩ feedback delivering 180° inverted gain of -10.',
      invertingOpamp,
      tran4m,
    ),
    makeEntry(
      'non-inverting-opamp-amplifier',
      'Non-Inverting Op-Amp Amplifier (Av = +3)',
      'op-amp',
      'High-input-impedance non-inverting amplifier configured with 10kΩ/20kΩ feedback for Av = +3.',
      nonInvertingOpamp,
      tran4m,
    ),
    makeEntry(
      'unity-gain-voltage-follower',
      'Unity-Gain Voltage Follower Buffer',
      'op-amp',
      '100% negative-feedback op-amp buffer isolating high-impedance sources from low-impedance 1kΩ loads.',
      voltageFollower,
      tran4m,
    ),
    makeEntry(
      'two-input-summing-amplifier',
      'Two-Input Weighted Summing Amplifier',
      'op-amp',
      'Virtual-earth op-amp adder linearly combining 1kHz and 3kHz AC inputs onto one inverted output waveform.',
      summingOpamp,
      tran4m,
    ),
    makeEntry(
      'difference-opamp-amplifier',
      'Differential (Difference) Op-Amp Amplifier',
      'op-amp',
      'Four-resistor balanced difference amplifier extracting V1 - V2 while rejecting common-mode voltages.',
      diffOpamp,
      tran4m,
    ),
    makeEntry(
      'opamp-rc-integrator',
      'Op-Amp RC Integrator (Square to Triangle)',
      'op-amp',
      'Feedback-stabilized inverting integrator converting a bipolar ±2.5V square wave into a linear triangle wave.',
      integratorOpamp,
      { analysisMode: 'transient', transientSettings: { endTime: '5m', step: '10u' } },
    ),
    makeEntry(
      'opamp-rc-differentiator',
      'Op-Amp RC Differentiator',
      'op-amp',
      'Active high-pass op-amp differentiator outputting sharp voltage spikes proportional to dVin/dt.',
      diffRcOpamp,
      tran4m,
    ),
    makeEntry(
      'inverting-schmitt-trigger',
      'Inverting Schmitt Trigger Comparator',
      'op-amp',
      'Positive-feedback hysteresis comparator converting a noisy or slow 200Hz sine wave into crisp ±15V transitions.',
      schmittTrigger,
      { analysisMode: 'transient', transientSettings: { endTime: '15m', step: '20u' } },
    ),
    makeEntry(
      'sallen-key-low-pass-filter',
      'Second-Order Sallen-Key Active LPF',
      'op-amp',
      'Unity-gain Sallen-Key 2nd-order Butterworth active low-pass filter (fc ≈ 1.59kHz, -40dB/decade slope).',
      sallenKeyLpf,
      { analysisMode: 'ac', acSettings: { fStart: '10', fStop: '1Meg', points: '60' } },
    ),
  ];
}

export const CURATED_COMMUNITY_CIRCUITS: readonly CommunityCircuit[] = [
  ...buildBasicCircuits(),
  ...buildAnalogCircuits(),
  ...buildDigitalCircuits(),
  ...buildPowerCircuits(),
  ...buildTimer555Circuits(),
  ...buildOpampCircuits(),
];
