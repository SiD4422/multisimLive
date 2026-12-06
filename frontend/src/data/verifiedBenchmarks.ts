import verifiedBenchmarksData from './verifiedBenchmarks.json';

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
export const VERIFIED_BENCHMARKS: readonly VerifiedBenchmarkCase[] =
  verifiedBenchmarksData as VerifiedBenchmarkCase[];
