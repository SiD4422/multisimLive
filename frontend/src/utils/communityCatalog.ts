import type { CommunityCircuit } from '../lib/firebase';

export type CuratedCategorySlug =
  | 'basic'
  | 'analog'
  | 'digital'
  | 'power'
  | '555-timer'
  | 'op-amp';

export interface CommunityCategoryOption {
  id: 'all' | CuratedCategorySlug;
  label: string;
}

export const CURATED_AUTHOR_NAME = 'NodeSim Team';
export const CURATED_AUTHOR_UID = 'nodesim-team';
export const CURATED_SEED_PREFIX = 'seed-';
export const CURATED_COMMUNITY_COUNT = 54;

export const CURATED_COMMUNITY_CATEGORIES: readonly CommunityCategoryOption[] = [
  { id: 'all', label: 'All' },
  { id: 'basic', label: 'Basic & RLC' },
  { id: 'analog', label: 'Analog' },
  { id: 'digital', label: 'Digital' },
  { id: 'power', label: 'Power' },
  { id: '555-timer', label: '555 Timer' },
  { id: 'op-amp', label: 'Op-Amp' },
];

export const COMMUNITY_CATEGORY_LABELS: Readonly<Record<string, string>> = {
  all: 'All',
  basic: 'Basic & RLC',
  analog: 'Analog',
  digital: 'Digital',
  power: 'Power',
  '555-timer': '555 Timer',
  'op-amp': 'Op-Amp',
  community: 'Community',
};

export function isSeededCommunityCircuitId(id?: string): boolean {
  return typeof id === 'string' && id.startsWith(CURATED_SEED_PREFIX);
}

function normalizeTitle(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function matchesCategory(circuitCategory: string, selectedCategory: string): boolean {
  if (!selectedCategory || selectedCategory === 'all') return true;
  return circuitCategory.trim().toLowerCase() === selectedCategory.trim().toLowerCase();
}

/**
 * Merges live Firestore community circuits with the curated NodeSim Team starter
 * catalog, prioritizing live Firestore entries when a matching title is published.
 */
export function mergeCommunityCircuits(
  liveCircuits: readonly CommunityCircuit[],
  curatedCircuits: readonly CommunityCircuit[],
): CommunityCircuit[] {
  const seenTitles = new Set<string>();
  const merged: CommunityCircuit[] = [];

  for (const circuit of liveCircuits) {
    const key = normalizeTitle(circuit.name || '');
    if (key) seenTitles.add(key);
    merged.push(circuit);
  }

  for (const seed of curatedCircuits) {
    const key = normalizeTitle(seed.name || '');
    if (key && seenTitles.has(key)) continue;
    if (key) seenTitles.add(key);
    merged.push(seed);
  }

  return merged;
}

export function filterCommunityCircuits(
  circuits: readonly CommunityCircuit[],
  category: string,
  searchQuery: string,
): CommunityCircuit[] {
  const q = searchQuery.trim().toLowerCase();
  return circuits.filter((c) => {
    if (!matchesCategory(c.category || '', category)) return false;
    if (!q) return true;
    const haystack = `${c.name} ${c.description} ${c.authorName} ${c.category}`.toLowerCase();
    return haystack.includes(q);
  });
}

export function formatCommunityCategoryLabel(category: string): string {
  const key = category.trim().toLowerCase();
  return COMMUNITY_CATEGORY_LABELS[key] || category || 'General';
}
