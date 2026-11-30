import type { SimulationData } from './spiceTypes';

export interface SignalSummary {
  count: number;
  min: number;
  max: number;
  vpp: number;
  rms: number;
  mean: number;
  peakSigned: number;
  instant: number;
}

export function extractSignalKeys(row: Record<string, unknown>, candidates: string[]): string | null {
  for (const k of candidates) {
    if (typeof row[k] === 'number' && Number.isFinite(row[k] as number)) {
      return k;
    }
  }
  return null;
}

/**
 * Summarizes a voltage or branch-current series across a SPICE SimulationData buffer.
 */
export function summarizeSignalSeries(
  buffer: SimulationData | null | undefined,
  candidates: string[],
  playbackTime = 0,
): SignalSummary | null {
  if (!buffer || buffer.length === 0 || candidates.length === 0) return null;
  const key = extractSignalKeys(buffer[0] as Record<string, unknown>, candidates);
  if (!key) return null;

  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let sumSq = 0;
  let peakSigned = 0;
  let peakAbs = -1;
  let count = 0;
  let instant = (buffer[0][key] as number) ?? 0;

  for (let i = 0; i < buffer.length; i++) {
    const row = buffer[i];
    const val = row[key];
    if (typeof val !== 'number' || !Number.isFinite(val)) continue;
    if (val < min) min = val;
    if (val > max) max = val;
    sum += val;
    sumSq += val * val;
    const absVal = Math.abs(val);
    if (absVal > peakAbs) {
      peakAbs = absVal;
      peakSigned = val;
    }
    if (typeof row.time === 'number' && row.time <= playbackTime) {
      instant = val;
    }
    count++;
  }

  if (count === 0) return null;
  return {
    count,
    min,
    max,
    vpp: max - min,
    rms: Math.sqrt(sumSq / count),
    mean: sum / count,
    peakSigned,
    instant,
  };
}

export function formatVoltageReadout(val: number, suffix = ''): string {
  const abs = Math.abs(val);
  if (abs < 1e-6) return `0.00V${suffix}`;
  if (abs >= 1000) return `${(val / 1000).toFixed(2)}kV${suffix}`;
  if (abs >= 10) return `${val.toFixed(1)}V${suffix}`;
  if (abs >= 1) return `${val.toFixed(2)}V${suffix}`;
  if (abs >= 1e-3) return `${(val * 1000).toFixed(1)}mV${suffix}`;
  return `${(val * 1e6).toFixed(0)}uV${suffix}`;
}

export function formatCurrentReadout(val: number, suffix = ''): string {
  const abs = Math.abs(val);
  if (abs < 1e-9) return `0.00A${suffix}`;
  if (abs >= 1) return `${val.toFixed(2)}A${suffix}`;
  if (abs >= 1e-3) return `${(val * 1000).toFixed(2)}mA${suffix}`;
  if (abs >= 1e-6) return `${(val * 1e6).toFixed(1)}uA${suffix}`;
  return `${(val * 1e9).toFixed(0)}nA${suffix}`;
}

export function formatProbeBadge(
  summary: SignalSummary,
  kind: 'voltage' | 'current',
  isAc: boolean,
  isScrubbing: boolean,
): string {
  const fmt = kind === 'voltage' ? formatVoltageReadout : formatCurrentReadout;
  if (isAc) {
    return `${fmt(Math.max(Math.abs(summary.max), Math.abs(summary.min)), 'pk')}`;
  }
  if (isScrubbing) {
    return fmt(summary.instant);
  }
  const acThreshold = kind === 'voltage' ? 0.02 : 1e-5;
  if (summary.vpp > acThreshold) {
    return fmt(summary.vpp, 'pp');
  }
  return fmt(summary.mean);
}
