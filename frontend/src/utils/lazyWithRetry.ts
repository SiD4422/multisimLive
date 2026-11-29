import React, { type ComponentType } from 'react';

export const CHUNK_RELOAD_STORAGE_KEY = 'nodesim-chunk-reload-ts';
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

/**
 * Matches transient dynamic import / Vite preload failures triggered when a new
 * production deployment invalidates older hashed JS chunks held by open tabs.
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
        ? error
        : String(error);
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading (?:CSS )?chunk [\d\w-]+ failed|ChunkLoadError|Unable to preload CSS/i.test(
    message,
  );
}

/**
 * Reloads the page at most once per cooldown window so stale client manifests
 * recover automatically without risking an infinite reload loop offline.
 */
export function triggerChunkReload(now: number = Date.now()): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage?.getItem(CHUNK_RELOAD_STORAGE_KEY);
    const lastTs = raw ? Number(raw) : NaN;
    if (Number.isFinite(lastTs) && now - lastTs >= 0 && now - lastTs < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage?.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
  } catch {
    // Private browsing or disabled storage: proceed with one best-effort reload
  }
  window.location.reload();
  return true;
}

export interface LazyRetryOptions {
  retryDelayMs?: number;
  reload?: () => boolean;
}

/**
 * Drop-in replacement for React.lazy that retries once on transient network
 * drops and reloads the app once if an older chunk hash was purged by a deploy.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  options: LazyRetryOptions = {},
): React.LazyExoticComponent<T> {
  const { retryDelayMs = 150, reload = () => triggerChunkReload() } = options;

  return React.lazy(async () => {
    try {
      return await importer();
    } catch (firstErr) {
      if (isChunkLoadError(firstErr) && retryDelayMs > 0 && typeof window !== 'undefined') {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
      try {
        return await importer();
      } catch (secondErr) {
        if (isChunkLoadError(secondErr) && reload()) {
          // Hold Suspense quietly while browser completes location.reload()
          return new Promise<{ default: T }>(() => {});
        }
        throw secondErr;
      }
    }
  });
}
