/**
 * Extracts a human-readable error message from unknown SPICE worker, WASM,
 * or simulation exceptions (including non-Error Emscripten ExitStatus objects).
 */
export function extractSpiceErrorMessage(err: unknown): string {
  if (typeof err === 'string') {
    return err.trim() || 'Simulation failed.';
  }
  if (err instanceof Error) {
    return err.message.trim() || err.name || 'Simulation failed.';
  }
  if (err && typeof err === 'object') {
    const record = err as Record<string, unknown>;
    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message.trim();
    }
    if (typeof record.error === 'string' && record.error.trim()) {
      return record.error.trim();
    }
    if (record.name === 'ExitStatus' && typeof record.status === 'number') {
      return `SPICE solver exited with ExitStatus ${record.status}`;
    }
    if (typeof record.status === 'number') {
      return `SPICE engine returned status ${record.status}`;
    }
    try {
      const json = JSON.stringify(record);
      if (json && json !== '{}') {
        return json;
      }
    } catch {
      // Ignore circular object serialization failures
    }
    return 'Simulation failed due to an unexpected engine error.';
  }
  if (err === null || err === undefined) {
    return 'Simulation failed.';
  }
  const text = String(err);
  return text === '[object Object]' ? 'Simulation failed due to an unexpected engine error.' : text;
}
