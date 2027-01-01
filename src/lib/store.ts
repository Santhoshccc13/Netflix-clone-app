import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { INITIAL_PROFILES } from '../data/catalog';
import {
  MAX_PREFERRED_GENRES,
  PROFILE_NAME_MAX_LENGTH,
  type AvatarColor,
  type Genre,
  type RatingScore,
  type ViewerProfile,
  type WatchHistoryEntry,
} from '../types/media';
import { db, handleFirestoreError, OperationType } from './firebase';

const LOCAL_STORAGE_KEY = 'reelvault_profiles_v1';
const LOCAL_ACTIVE_KEY = 'reelvault_active_profile_v1';

export function loadLocalProfiles(): ViewerProfile[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return INITIAL_PROFILES;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_PROFILES;
    return parsed as ViewerProfile[];
  } catch {
    return INITIAL_PROFILES;
  }
}

export function saveLocalProfiles(profiles: ViewerProfile[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}

export function loadLocalActiveProfileId(): string {
  try {
    return window.localStorage.getItem(LOCAL_ACTIVE_KEY) || INITIAL_PROFILES[0].id;
  } catch {
    return INITIAL_PROFILES[0].id;
  }
}

export function saveLocalActiveProfileId(profileId: string): void {
  try {
    window.localStorage.setItem(LOCAL_ACTIVE_KEY, profileId);
  } catch {
    // Ignore storage errors
  }
}

function sanitizeProfileName(name: string): string {
  return name.trim().slice(0, PROFILE_NAME_MAX_LENGTH);
}

function sanitizeGenres(genres: Genre[]): Genre[] {
  return Array.from(new Set(genres)).slice(0, MAX_PREFERRED_GENRES);
}

export async function ensureUserAccountDoc(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    await setDoc(
      ref,
      {
        uid: user.uid,
        email: (user.email || 'viewer@example.com').slice(0, 254),
        displayName: (user.displayName || user.email?.split('@')[0] || 'Viewer').slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch {
    // If document already exists, update only mutable fields so createdAt stays immutable
    try {
      await updateDoc(ref, {
        email: (user.email || 'viewer@example.com').slice(0, 254),
        displayName: (user.displayName || user.email?.split('@')[0] || 'Viewer').slice(0, 100),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
}

export async function fetchUserProfilesFromCloud(user: User): Promise<ViewerProfile[]> {
  const profilesPath = `users/${user.uid}/profiles`;
  try {
    const profileSnap = await getDocs(collection(db, profilesPath));
    if (profileSnap.empty) {
      // Seed starter profiles once for new cloud accounts so recommendations work immediately
      await seedStarterProfilesInCloud(user.uid);
      return INITIAL_PROFILES;
    }

    const loaded: ViewerProfile[] = [];
    for (const pDoc of profileSnap.docs) {
      const data = pDoc.data();
      const profileId = pDoc.id;

      const [ratingsSnap, watchlistSnap, historySnap] = await Promise.all([
        getDocs(collection(db, `${profilesPath}/${profileId}/ratings`)),
        getDocs(collection(db, `${profilesPath}/${profileId}/watchlist`)),
        getDocs(collection(db, `${profilesPath}/${profileId}/history`)),
      ]);

      const ratings: Record<string, RatingScore> = {};
      for (const r of ratingsSnap.docs) {
        const score = r.data().score;
        if (score === -1 || score === 1 || score === 2) {
          ratings[r.id] = score;
        }
      }

      const watchlist: string[] = watchlistSnap.docs.map((w) => w.id);

      const history: Record<string, WatchHistoryEntry> = {};
      for (const h of historySnap.docs) {
        const hd = h.data();
        history[h.id] = {
          titleId: h.id,
          progressPercent: typeof hd.progressPercent === 'number' ? hd.progressPercent : 0,
          lastWatchedAt: hd.lastWatchedAt?.toMillis?.() ?? Date.now(),
        };
      }

      loaded.push({
        id: profileId,
        name: String(data.name || 'Viewer'),
        avatarColor: (data.avatarColor as AvatarColor) || 'crimson',
        isKids: Boolean(data.isKids),
        preferredGenres: Array.isArray(data.preferredGenres) ? (data.preferredGenres as Genre[]) : [],
        ratings,
        watchlist,
        history,
        createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
        updatedAt: data.updatedAt?.toMillis?.() ?? Date.now(),
      });
    }

    // Keep deterministic order (oldest first)
    loaded.sort((a, b) => a.createdAt - b.createdAt);
    return loaded;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, profilesPath);
  }
}

async function seedStarterProfilesInCloud(uid: string): Promise<void> {
  const basePath = `users/${uid}/profiles`;
  try {
    // First create parent profile docs so security rule parentProfileExists() passes
    const profileBatch = writeBatch(db);
    for (const p of INITIAL_PROFILES) {
      const ref = doc(db, basePath, p.id);
      profileBatch.set(ref, {
        ownerId: uid,
        name: sanitizeProfileName(p.name),
        avatarColor: p.avatarColor,
        isKids: p.isKids,
        preferredGenres: sanitizeGenres(p.preferredGenres),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await profileBatch.commit();

    // Then populate ratings, watchlist, and history for each profile
    const subBatch = writeBatch(db);
    for (const p of INITIAL_PROFILES) {
      for (const [titleId, score] of Object.entries(p.ratings)) {
        subBatch.set(doc(db, `${basePath}/${p.id}/ratings`, titleId), {
          ownerId: uid,
          profileId: p.id,
          titleId,
          score,
          updatedAt: serverTimestamp(),
        });
      }
      for (const titleId of p.watchlist) {
        subBatch.set(doc(db, `${basePath}/${p.id}/watchlist`, titleId), {
          ownerId: uid,
          profileId: p.id,
          titleId,
          addedAt: serverTimestamp(),
        });
      }
      for (const entry of Object.values(p.history)) {
        subBatch.set(doc(db, `${basePath}/${p.id}/history`, entry.titleId), {
          ownerId: uid,
          profileId: p.id,
          titleId: entry.titleId,
          progressPercent: entry.progressPercent,
          lastWatchedAt: serverTimestamp(),
        });
      }
    }
    await subBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, basePath);
  }
}

export async function createProfileInCloud(uid: string, profile: ViewerProfile): Promise<void> {
  const path = `users/${uid}/profiles/${profile.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'profiles', profile.id), {
      ownerId: uid,
      name: sanitizeProfileName(profile.name),
      avatarColor: profile.avatarColor,
      isKids: profile.isKids,
      preferredGenres: sanitizeGenres(profile.preferredGenres),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProfileInCloud(
  uid: string,
  profileId: string,
  patch: Pick<ViewerProfile, 'name' | 'avatarColor' | 'isKids' | 'preferredGenres'>,
): Promise<void> {
  const path = `users/${uid}/profiles/${profileId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'profiles', profileId), {
      name: sanitizeProfileName(patch.name),
      avatarColor: patch.avatarColor,
      isKids: patch.isKids,
      preferredGenres: sanitizeGenres(patch.preferredGenres),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProfileInCloud(uid: string, profileId: string): Promise<void> {
  const basePath = `users/${uid}/profiles/${profileId}`;
  try {
    const [rSnap, wSnap, hSnap] = await Promise.all([
      getDocs(collection(db, `${basePath}/ratings`)),
      getDocs(collection(db, `${basePath}/watchlist`)),
      getDocs(collection(db, `${basePath}/history`)),
    ]);
    const batch = writeBatch(db);
    for (const d of rSnap.docs) batch.delete(d.ref);
    for (const d of wSnap.docs) batch.delete(d.ref);
    for (const d of hSnap.docs) batch.delete(d.ref);
    batch.delete(doc(db, 'users', uid, 'profiles', profileId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, basePath);
  }
}

export async function setRatingInCloud(
  uid: string,
  profileId: string,
  titleId: string,
  score: RatingScore | null,
): Promise<void> {
  const path = `users/${uid}/profiles/${profileId}/ratings/${titleId}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'ratings', titleId);
  try {
    if (score === null) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        profileId,
        titleId,
        score,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleWatchlistInCloud(
  uid: string,
  profileId: string,
  titleId: string,
  added: boolean,
): Promise<void> {
  const path = `users/${uid}/profiles/${profileId}/watchlist/${titleId}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'watchlist', titleId);
  try {
    if (added) {
      await setDoc(ref, {
        ownerId: uid,
        profileId,
        titleId,
        addedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveHistoryInCloud(
  uid: string,
  profileId: string,
  titleId: string,
  progressPercent: number,
): Promise<void> {
  const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)));
  const path = `users/${uid}/profiles/${profileId}/history/${titleId}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'history', titleId);
  try {
    await setDoc(ref, {
      ownerId: uid,
      profileId,
      titleId,
      progressPercent: clamped,
      lastWatchedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export { limit };
