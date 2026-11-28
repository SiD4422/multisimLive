import LZString from 'lz-string';
import { CURATED_COMMUNITY_CIRCUITS } from './curatedCommunityCircuits';
import { EXAMPLES } from './circuitExamples';
import { SchematicBuilder } from '../utils/schematicBuilder';

export type TutorialSlug =
  | 'rc-circuit'
  | '555-timer'
  | 'transistor-amplifier'
  | 'op-amp'
  | 'diode-rectifier'
  | 'rlc-circuit'
  | 'mosfet-switch'
  | 'power-supply'
  | 'differential-amplifier'
  | 'voltage-follower'
  | 'colpitts-oscillator'
  | 'wheatstone-bridge'
  | 'active-filter'
  | 'pwm-circuit'
  | 'logic-gates'
  | 'darlington-pair'
  | 'voltage-divider'
  | 'inverting-op-amp'
  | 'buck-converter'
  | 'schmitt-trigger'
  | 'wien-bridge-oscillator';

const CURATED_BY_ID = new Map(CURATED_COMMUNITY_CIRCUITS.map((c) => [c.id, c.circuitData]));
const EXAMPLE_BY_ID = new Map(EXAMPLES.map((e) => [e.id, e.data]));

function encodeExample(exampleId: string): string {
  const data = EXAMPLE_BY_ID.get(exampleId);
  if (!data) {
    throw new Error(`Missing circuit example "${exampleId}" for tutorial link.`);
  }
  return LZString.compressToEncodedURIComponent(JSON.stringify(data));
}

function getCurated(slug: string): string {
  const data = CURATED_BY_ID.get(`seed-${slug}`);
  if (!data) {
    throw new Error(`Missing curated circuit "seed-${slug}" for tutorial link.`);
  }
  return data;
}

function buildColpittsData(): string {
  const builder = new SchematicBuilder()
    .add('Vcc', 'DCSource', 80, 120, '9V', 90)
    .add('R1', 'Resistor', 220, 90, '47k', 90)
    .add('R2', 'Resistor', 220, 250, '10k', 90)
    .add('Rc', 'Resistor', 350, 90, '2.2k', 90)
    .add('Q1', 'TransistorNPN', 350, 210, '2N2222', 0)
    .add('Re', 'Resistor', 390, 290, '470', 90)
    .add('Ce', 'Capacitor', 470, 290, '10u', 90)
    .add('Cc', 'Capacitor', 460, 175, '100n', 0)
    .add('L1', 'Inductor', 580, 120, '100u', 0)
    .add('C1', 'Capacitor', 560, 210, '10n', 90)
    .add('C2', 'Capacitor', 650, 210, '10n', 90)
    .gndPin('Vcc', '2', 40)
    .gndPin('R2', '2', 30)
    .gndPin('Re', '2', 30)
    .gndPin('Ce', '2', 30)
    .gndPin('C2', '2', 30)
    .connectViaY('Vcc', '1', 'R1', '1', 40)
    .connect('R1', '1', 'Rc', '1', 'hv')
    .connect('R1', '2', 'Q1', '1', 'vh')
    .connect('R2', '1', 'Q1', '1', 'vh')
    .connect('Rc', '2', 'Q1', '2')
    .connect('Q1', '3', 'Re', '1', 'hv')
    .connect('Re', '1', 'Ce', '1', 'hv')
    .connect('Q1', '2', 'Cc', '1', 'hv')
    .connect('Cc', '2', 'L1', '1', 'vh')
    .connect('L1', '2', 'C1', '1', 'hv')
    .connect('C1', '2', 'C2', '1', 'hv')
    .connectViaY('C1', '2', 'Q1', '1', 355)
    .probeV('L1', '2');

  const payload = builder.build({
    analysisMode: 'transient',
    transientSettings: { endTime: '2m', step: '2u' },
  });
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

function buildDarlingtonData(): string {
  const builder = new SchematicBuilder()
    .add('Vcc', 'DCSource', 80, 110, '12V', 90)
    .add('Vin', 'PulseVoltage', 80, 270, '0 3.3 0 1u 1u 2m 4m', 90)
    .add('Rb', 'Resistor', 190, 210, '100k', 0)
    .add('Q1', 'TransistorNPN', 320, 195, '2N3904', 0)
    .add('Q2', 'TransistorNPN', 430, 235, '2N2222', 0)
    .add('RL', 'Resistor', 470, 100, '100', 90)
    .gndPin('Vcc', '2', 40)
    .gndPin('Vin', '2', 40)
    .gndPin('Q2', '3', 40)
    .connectViaY('Vcc', '1', 'RL', '1', 40)
    .connect('RL', '2', 'Q1', '2', 'hv')
    .connect('Q1', '2', 'Q2', '2', 'hv')
    .connect('Vin', '1', 'Rb', '1', 'vh')
    .connect('Rb', '2', 'Q1', '1', 'hv')
    .connect('Q1', '3', 'Q2', '1', 'hv')
    .probeV('Vin', '1')
    .probeV('Q2', '2');

  const payload = builder.build({
    analysisMode: 'transient',
    transientSettings: { endTime: '10m', step: '20u' },
  });
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

const SLUG_BUILDERS: Record<TutorialSlug, () => string> = {
  'rc-circuit': () => getCurated('rc-low-pass-filter'),
  '555-timer': () => getCurated('555-astable-multivibrator'),
  'transistor-amplifier': () => getCurated('common-emitter-amplifier'),
  'op-amp': () => getCurated('non-inverting-opamp-amplifier'),
  'diode-rectifier': () => getCurated('half-wave-diode-rectifier'),
  'rlc-circuit': () => getCurated('series-rlc-bandpass'),
  'mosfet-switch': () => encodeExample('mosfet_sw'),
  'power-supply': () => getCurated('lm7805-5v-regulator'),
  'differential-amplifier': () => getCurated('bjt-differential-pair'),
  'voltage-follower': () => getCurated('unity-gain-voltage-follower'),
  'colpitts-oscillator': buildColpittsData,
  'wheatstone-bridge': () => getCurated('unbalanced-wheatstone-bridge'),
  'active-filter': () => getCurated('sallen-key-low-pass-filter'),
  'pwm-circuit': () => getCurated('555-pwm-modulator'),
  'logic-gates': () => getCurated('and-or-logic-gates'),
  'darlington-pair': buildDarlingtonData,
  'voltage-divider': () => getCurated('unloaded-voltage-divider'),
  'inverting-op-amp': () => getCurated('inverting-opamp-amplifier'),
  'buck-converter': () => getCurated('dc-dc-buck-converter'),
  'schmitt-trigger': () => getCurated('inverting-schmitt-trigger'),
  'wien-bridge-oscillator': () => getCurated('wien-bridge-oscillator'),
};

const cachedEntries = new Map<TutorialSlug, string>();

/**
 * Returns the LZString-compressed `/simulator#circuit=...` href pre-loaded with
 * a verified simulation schematic matching the requested tutorial slug.
 */
export function getTutorialSimulatorHref(slug: TutorialSlug): string {
  return `/simulator#circuit=${getTutorialEncodedCircuit(slug)}`;
}

/** Returns the compressed payload token (without URL prefix) for tests/inspection. */
export function getTutorialEncodedCircuit(slug: TutorialSlug): string {
  let encoded = cachedEntries.get(slug);
  if (!encoded) {
    encoded = SLUG_BUILDERS[slug]();
    cachedEntries.set(slug, encoded);
  }
  return encoded;
}
