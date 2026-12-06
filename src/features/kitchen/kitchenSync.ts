import { parseKitchenData, type Journal, type KitchenData } from "./kitchen";
import { reconcileQuantities } from "../cellar/cellar";

export const KITCHEN_SYNC_PATH = "AvoCook/kitchen.json";
export const KITCHEN_SYNC_SCHEMA = 1;

/** The part of My kitchen shared between devices; reminders, timers and shopping groups stay per device. */
export type SyncedKitchen = Pick<KitchenData, "meals" | "stock" | "journals"> &
  Pick<KitchenData, "menus" | "dietaryPreference" | "country" | "excludedWords" | "wines" | "wineMoves">;

export type KitchenSyncDocument = {
  app: "AvoCook";
  schema: typeof KITCHEN_SYNC_SCHEMA;
  updatedAt: string;
  kitchen: SyncedKitchen;
};

type Remote = {
  getJsonWebDav(path: string): Promise<unknown>;
  getJsonWebDavVersioned?(path: string): Promise<{ data: unknown; etag: string | null }>;
  putJsonWebDav(path: string, data: unknown, expectedEtag?: string | null): Promise<void>;
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function stripJournal(journal: Journal): Journal {
  const { stepTimerStates: _timers, ...rest } = journal;
  return rest;
}

export function syncedPart(data: KitchenData): SyncedKitchen {
  return {
    meals: data.meals,
    stock: data.stock,
    journals: Object.fromEntries(
      Object.entries(data.journals).map(([id, journal]) => [id, stripJournal(journal)]),
    ),
    ...(data.menus ? { menus: data.menus } : {}),
    ...(data.dietaryPreference !== undefined ? { dietaryPreference: data.dietaryPreference } : {}),
    ...(data.country ? { country: data.country } : {}),
    ...(data.excludedWords !== undefined ? { excludedWords: data.excludedWords } : {}),
    ...(data.wines ? { wines: data.wines } : {}),
    ...(data.wineMoves ? { wineMoves: data.wineMoves } : {}),
  };
}

/** Classic three-way choice: keep whichever side changed since the common base; local wins real conflicts. */
function pick<T>(base: T | undefined, local: T | undefined, remote: T | undefined): T | undefined {
  if (same(local, remote)) return local;
  if (same(local, base)) return remote;
  if (same(remote, base)) return local;
  return local;
}

function mergeFields<T extends object>(base: T | undefined, local: T | undefined, remote: T | undefined): T | undefined {
  if (!local || !remote) return pick(base, local, remote);
  const keys = new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(base ?? {})]);
  const merged: Record<string, unknown> = {};
  for (const key of keys) {
    const value = pick(
      (base as Record<string, unknown> | undefined)?.[key],
      (local as Record<string, unknown>)[key],
      (remote as Record<string, unknown>)[key],
    );
    if (value !== undefined) merged[key] = value;
  }
  return merged as T;
}

function mergeList<T extends { id: string }>(base: T[] = [], local: T[] = [], remote: T[] = []) {
  const index = (rows: T[]) => new Map(rows.map((row) => [row.id, row]));
  const b = index(base), l = index(local), r = index(remote);
  // Local order first, then rows created on another device.
  const ids = [...new Set([...l.keys(), ...r.keys(), ...b.keys()])];
  return ids.flatMap((id) => {
    const value = mergeFields(b.get(id), l.get(id), r.get(id));
    return value ? [value] : [];
  });
}

export function mergeSyncedKitchen(
  base: SyncedKitchen | null,
  local: SyncedKitchen,
  remote: SyncedKitchen,
): SyncedKitchen {
  const journalIds = new Set([
    ...Object.keys(local.journals),
    ...Object.keys(remote.journals),
    ...Object.keys(base?.journals ?? {}),
  ]);
  const journals: Record<string, Journal> = {};
  for (const id of journalIds) {
    const journal = mergeFields(base?.journals[id], local.journals[id], remote.journals[id]);
    if (journal) journals[id] = journal;
  }
  const menus = base?.menus || local.menus || remote.menus
    ? mergeList(base?.menus, local.menus, remote.menus)
    : undefined;
  const scalar = <K extends "dietaryPreference" | "country" | "excludedWords">(key: K) =>
    pick(base?.[key], local[key], remote[key]);
  const optionalList = <T extends { id: string }>(base: T[] | undefined, local: T[] | undefined, remote: T[] | undefined) =>
    base || local || remote ? mergeList(base, local, remote) : undefined;
  const wineMoves = optionalList(base?.wineMoves, local.wineMoves, remote.wineMoves);
  const mergedWines = optionalList(base?.wines, local.wines, remote.wines);
  const wines = mergedWines && wineMoves ? reconcileQuantities(mergedWines, wineMoves) : mergedWines;
  const dietaryPreference = scalar("dietaryPreference");
  const country = scalar("country");
  const excludedWords = scalar("excludedWords");
  return {
    meals: mergeList(base?.meals, local.meals, remote.meals),
    stock: mergeList(base?.stock, local.stock, remote.stock),
    journals,
    ...(menus ? { menus } : {}),
    ...(dietaryPreference !== undefined ? { dietaryPreference } : {}),
    ...(country !== undefined ? { country } : {}),
    ...(excludedWords !== undefined ? { excludedWords } : {}),
    ...(wines ? { wines } : {}),
    ...(wineMoves ? { wineMoves } : {}),
  };
}

/** Puts synced content back into the device data, keeping per-device settings and running timers. */
export function applySyncedKitchen(data: KitchenData, synced: SyncedKitchen): KitchenData {
  const journals = Object.fromEntries(
    Object.entries(synced.journals).map(([id, journal]) => {
      const timers = data.journals[id]?.stepTimerStates;
      return [id, timers ? { ...journal, stepTimerStates: timers } : journal];
    }),
  );
  const { menus: _menus, dietaryPreference: _diet, country: _country, excludedWords: _words, wines: _wines, wineMoves: _moves, ...device } = data;
  return parseKitchenData({ ...device, ...synced, journals });
}

export function parseKitchenSyncDocument(value: unknown): SyncedKitchen {
  if (!value || typeof value !== "object") throw new Error("Invalid kitchen sync document");
  const doc = value as Partial<KitchenSyncDocument>;
  if (doc.app !== "AvoCook" || doc.schema !== KITCHEN_SYNC_SCHEMA || !doc.kitchen)
    throw new Error("Unsupported kitchen sync document");
  // Reuse the strict local validator so a damaged remote file never reaches the device.
  return syncedPart(parseKitchenData({ version: 1, ...doc.kitchen }));
}

export type KitchenSyncResult = { merged: SyncedKitchen; uploaded: boolean; downloaded: boolean };

/**
 * One round trip: download, merge with the last common version, upload when
 * something changed. The returned `merged` becomes the next base.
 */
export async function syncKitchenWithRemote(
  remote: Remote,
  local: SyncedKitchen,
  base: SyncedKitchen | null,
  now = new Date(),
  path = KITCHEN_SYNC_PATH,
): Promise<KitchenSyncResult> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const version = remote.getJsonWebDavVersioned ? await remote.getJsonWebDavVersioned(path) : null;
    const raw = version ? version.data : await remote.getJsonWebDav(path);
    const remoteKitchen = raw === null || raw === undefined ? null : parseKitchenSyncDocument(raw);
    const merged = remoteKitchen ? mergeSyncedKitchen(base, local, remoteKitchen) : local;
    const uploaded = !remoteKitchen || !same(merged, remoteKitchen);
    if (uploaded) {
      if (version && remoteKitchen && (!version.etag || /^W\//i.test(version.etag))) {
        throw new Error("Nextcloud did not return a strong ETag; kitchen changes remain on this device to avoid overwriting another device.");
      }
      const document: KitchenSyncDocument = {
        app: "AvoCook",
        schema: KITCHEN_SYNC_SCHEMA,
        updatedAt: now.toISOString(),
        kitchen: merged,
      };
      try {
        if (version) await remote.putJsonWebDav(path, document, version.etag);
        else await remote.putJsonWebDav(path, document);
      } catch (error) {
        if (attempt < 2 && error && typeof error === "object" && "status" in error && error.status === 412) continue;
        throw error;
      }
    }
    return { merged, uploaded, downloaded: Boolean(remoteKitchen) && !same(merged, local) };
  }
  throw new Error("Kitchen synchronization could not obtain a stable version");
}
