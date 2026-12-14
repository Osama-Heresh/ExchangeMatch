import { createInitialVerificationDataset } from '../data/verificationBaseline';
import { PersistedVerificationDataset } from '../types/verification';

const STORAGE_KEY = 'exchangematch.phase23.verification.v1';

/**
 * Local-storage persistence adapter for Phase 2.3 provenance & audit records.
 * Structured as a clean repository boundary ready for Firebase Firestore + server-side RBAC.
 */
export const verificationStorage = {
  loadDataset(): PersistedVerificationDataset {
    if (typeof window === 'undefined') {
      return createInitialVerificationDataset();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialVerificationDataset();
      const parsed = JSON.parse(raw) as PersistedVerificationDataset;
      if (
        !parsed ||
        parsed.schemaVersion !== '2.3' ||
        !parsed.venueFields ||
        !Array.isArray(parsed.sources) ||
        !Array.isArray(parsed.history)
      ) {
        return createInitialVerificationDataset();
      }
      return parsed;
    } catch {
      return createInitialVerificationDataset();
    }
  },

  saveDataset(dataset: PersistedVerificationDataset): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
    } catch {
      // Ignore storage quota errors
    }
  },

  resetDataset(): PersistedVerificationDataset {
    const fresh = createInitialVerificationDataset();
    this.saveDataset(fresh);
    return fresh;
  },
};
