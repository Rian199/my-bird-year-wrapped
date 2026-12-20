import { reconcile } from "./changes.ts";
import type { Dataset, MediaAsset, RecordingMetadata } from "./types.ts";
import type { RankSnapshot, Style, Format } from "./stories.ts";
import { mergeMedia } from "./import.ts";

export type Goal = {
  id: string;
  metric: "species" | "placesFirstVisited" | "birdingDays" | "photographed";
  year: number;
  target: number;
  start?: string;
  end?: string;
  patch?: { name: string; places: string[] };
};
export type Trip = {
  id: string;
  name: string;
  start: string;
  end: string;
  places: string[];
};
export type Patch = { id: string; name: string; places: string[] };
export type Memory = {
  id: string;
  date: string;
  lists: string[];
  bird: string;
  note: string;
  review?: boolean;
};
export type Picks = {
  photograph?: string;
  cover?: string;
  favourite?: string;
  caption?: string;
  firsts?: string;
  biggest?: string;
  trip?: string;
  patch?: string;
  confirmed?: string[];
  milestoneBirds?: Record<string, string>;
};
export type Preferences = {
  journalVersion?: 2;
  choices?: Record<string, Picks>;
  memories?: Memory[];
  targets?: Record<string, string[]>;
  milestoneReview?: string[];

  rarityReference?: import("./rarity.ts").RarityReference;
  patches?: Patch[];
  favourites?: string[];
  notes?: Record<string, string>;
  goals: Goal[];
  trips: Trip[];
  ranks: RankSnapshot[];
  style: Style;
  format: Format;
};
export function defaults(): Preferences {
  return {
    goals: [],
    trips: [],
    ranks: [],
    style: "Field Journal",
    format: "Story",
  };
}
export type Library = {
  importedAt?: number;
  fileName?: string;
  active: Dataset | null;
  prior: { data: Dataset; until: number; fileName?: string } | null;
  media: MediaAsset[];
  recordings: RecordingMetadata[];
  preferences: Preferences;
  revision: number;
};
export function emptyLibrary(): Library {
  return {
    active: null,
    prior: null,
    media: [],
    recordings: [],
    preferences: defaults(),
    revision: 0,
  };
}
export const WEEK = 7 * 24 * 60 * 60 * 1000;
export type Change =
  | { type: "activate"; data: Dataset; base: string | null; fileName?: string }
  | { type: "restore"; base: string | null }
  | { type: "media"; assets: MediaAsset[] }
  | { type: "recording"; recording: RecordingMetadata }
  | { type: "preferences"; preferences: Preferences; baseRevision: number }
  | { type: "clear"; baseRevision: number };

export function changeLibrary(
  old: Library,
  change: Change,
  now = Date.now(),
): Library {
  const state = {
    ...old,
    prior: old.prior && old.prior.until > now ? old.prior : null,
  };
  const hash = state.active?.manifest.hash ?? null;
  if (change.type === "activate" || change.type === "restore") {
    if (
      change.type === "activate" &&
      change.data.manifest.hash === hash &&
      change.data.manifest.taxonomy === state.active?.manifest.taxonomy &&
      change.data.manifest.version === state.active?.manifest.version
    )
      return state;
    if (change.base !== hash)
      throw new Error("Your journal changed. Choose your file again.");
    const priorData = state.active;
    state.importedAt = now;
    if (change.type === "restore") {
      if (!state.prior) throw new Error("The previous journal has expired.");
      state.active = state.prior.data;
      state.fileName = state.prior.fileName;
      state.prior = null;
    } else {
      state.prior = state.active
        ? { data: state.active, until: now + WEEK, fileName: state.fileName }
        : null;
      state.active = change.data;
      state.fileName = change.fileName;
    }
    if (priorData && state.active)
      state.preferences = reconcile(priorData, state.active, state.preferences);
  } else if (change.type === "media")
    state.media = mergeMedia(state.media, change.assets);
  else if (change.type === "recording")
    state.recordings = [
      ...state.recordings.filter((r) => r.id !== change.recording.id),
      change.recording,
    ];
  else {
    if (change.baseRevision !== state.revision)
      throw new Error(
        "This library changed in another tab. Reload and try again.",
      );
    if (change.type === "clear")
      return { ...emptyLibrary(), revision: state.revision + 1 };
    state.preferences = change.preferences;
  }
  state.revision++;
  return state;
}

async function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("my-bird-year-wrapped", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("libraries");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function deviceLibrary(
  change?: Change,
  scope = "guest",
  seed?: Library,
  optingIn = false,
): Promise<Library> {
  const db = await database();
  try {
    return await new Promise<Library>((resolve, reject) => {
      const tx = db.transaction("libraries", "readwrite"),
        store = tx.objectStore("libraries");
      const get = store.get(scope);
      let result: Library, failure: unknown;
      get.onsuccess = () => {
        try {
          // A cleared library is a revision tombstone, not a replacement for a new session.
          const cleared =
            get.result &&
            !get.result.active &&
            !get.result.media.length &&
            !get.result.recordings.length;
          const old: Library =
            optingIn &&
            cleared &&
            seed &&
            (seed.active || seed.media.length || seed.recordings.length)
              ? seed
              : (get.result ?? seed ?? emptyLibrary());
          result = change ? changeLibrary(old, change) : old;
          if (result.prior && result.prior.until <= Date.now())
            result = { ...result, prior: null };
          if (change || old.prior !== result.prior) store.put(result, scope);
        } catch (e) {
          failure = e;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () =>
        reject(
          failure ?? tx.error ?? new Error("Device storage is unavailable."),
        );
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
