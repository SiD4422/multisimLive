/**
 * Idempotent Firestore seeding CLI for NodeSim's 54 curated ECE community circuits.
 *
 * Usage:
 *   npm run seed:community -- --dry-run
 *   NODESIM_SEED_EMAIL="..." NODESIM_SEED_PASSWORD="..." npm run seed:community
 */
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CURATED_AUTHOR_NAME, CURATED_COMMUNITY_CIRCUITS } from '../src/data/curatedCommunityCircuits';
import {
  buildNewCircuitDocument,
  getCommunityCircuits,
  getFirebaseAuth,
  getFirebaseDb,
} from '../src/lib/firebase';

const isDryRun = process.argv.includes('--dry-run');

function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function validateRulesCompliance(): void {
  for (const circuit of CURATED_COMMUNITY_CIRCUITS) {
    if (!circuit.id || circuit.id.length > 100) {
      throw new Error(`Invalid seed doc id: ${String(circuit.id)}`);
    }
    if (circuit.name.length < 1 || circuit.name.length > 100) {
      throw new Error(`Invalid name length for ${circuit.id}`);
    }
    if (circuit.description.length > 500) {
      throw new Error(`Description exceeds 500 chars for ${circuit.id}`);
    }
    if (circuit.category.length < 1 || circuit.category.length > 30) {
      throw new Error(`Invalid category length for ${circuit.id}`);
    }
    if (circuit.componentCount < 1 || circuit.componentCount > 2000) {
      throw new Error(`Invalid componentCount for ${circuit.id}`);
    }
    if (circuit.circuitData.length < 1 || circuit.circuitData.length > 80000) {
      throw new Error(`circuitData size out of bounds for ${circuit.id}`);
    }
  }
}

async function main(): Promise<void> {
  validateRulesCompliance();

  const countsByCategory = new Map<string, number>();
  for (const c of CURATED_COMMUNITY_CIRCUITS) {
    countsByCategory.set(c.category, (countsByCategory.get(c.category) ?? 0) + 1);
  }

  console.log(`[seed:community] Validated ${CURATED_COMMUNITY_CIRCUITS.length} curated circuits:`);
  for (const [cat, count] of countsByCategory.entries()) {
    console.log(`  - ${cat}: ${count}`);
  }

  if (isDryRun) {
    console.log('[seed:community] Dry-run complete. No Firestore writes performed.');
    return;
  }

  const email = process.env.NODESIM_SEED_EMAIL?.trim();
  const password = process.env.NODESIM_SEED_PASSWORD;
  if (!email || !password) {
    console.error(
      '[seed:community] Missing NODESIM_SEED_EMAIL or NODESIM_SEED_PASSWORD environment variables.\n' +
        'Run with --dry-run to validate locally, or set credentials for the NodeSim Team Firebase Auth user.',
    );
    process.exitCode = 1;
    return;
  }

  const { auth } = await getFirebaseAuth();
  const db = await getFirebaseDb();

  const cred = await signInWithEmailAndPassword(auth, email, password);
  console.log(`[seed:community] Signed in as ${cred.user.email || cred.user.uid}`);

  try {
    const existing = await getCommunityCircuits(250);
    const existingNames = new Set(existing.map((c) => normalizeName(c.name)));
    const existingIds = new Set(existing.map((c) => c.id));

    let created = 0;
    let skipped = 0;

    for (const circuit of CURATED_COMMUNITY_CIRCUITS) {
      const targetId = circuit.id!;
      if (existingIds.has(targetId) || existingNames.has(normalizeName(circuit.name))) {
        skipped++;
        continue;
      }

      const payload = buildNewCircuitDocument(
        {
          name: circuit.name,
          description: circuit.description,
          category: circuit.category,
          authorName: CURATED_AUTHOR_NAME,
          componentCount: circuit.componentCount,
          circuitData: circuit.circuitData,
        },
        cred.user.uid,
      );

      await setDoc(doc(db, 'circuits', targetId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
      created++;
    }

    console.log(`[seed:community] Done: ${created} created, ${skipped} already present.`);
  } finally {
    await signOut(auth).catch(() => {});
  }
}

void main().catch((err) => {
  console.error('[seed:community] Failed:', err);
  process.exitCode = 1;
});
