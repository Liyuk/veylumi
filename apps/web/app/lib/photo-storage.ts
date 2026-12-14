"use client";

const THUMBS_KEY = "veylumi.photo-thumbs.v2";

type StoredThumb = {
  photoId: string;
  dataUrl: string;
  expiresAt: string;
};

function readMap(): Record<string, StoredThumb> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(THUMBS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredThumb>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeMap(map: Record<string, StoredThumb>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THUMBS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export async function compressThumbnailDataUrl(file: File): Promise<string | null> {
  if (typeof document === "undefined") return null;
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("failed"));
      element.src = objectUrl;
    });
    const maxDim = 360;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(32, Math.round((img.width || 320) * scale));
    canvas.height = Math.max(32, Math.round((img.height || 320) * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.72);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function savePhotoThumbnail(photoId: string, dataUrl: string, expiresAt: string): void {
  const map = purgeExpiredThumbnailsMap(readMap());
  map[photoId] = { photoId, dataUrl, expiresAt };
  writeMap(map);
}

export function getPhotoThumbnail(photoId: string): string | null {
  const map = purgeExpiredThumbnailsMap(readMap());
  const entry = map[photoId];
  return entry ? entry.dataUrl : null;
}

export function deletePhotoThumbnail(photoId: string): void {
  const map = readMap();
  if (photoId in map) {
    delete map[photoId];
    writeMap(map);
  }
}

function purgeExpiredThumbnailsMap(map: Record<string, StoredThumb>): Record<string, StoredThumb> {
  const now = Date.now();
  const next: Record<string, StoredThumb> = {};
  let changed = false;
  for (const [id, entry] of Object.entries(map)) {
    if (!entry?.expiresAt || new Date(entry.expiresAt).getTime() <= now) {
      changed = true;
      continue;
    }
    next[id] = entry;
  }
  if (changed) writeMap(next);
  return next;
}

export function purgeExpiredThumbnails(): void {
  purgeExpiredThumbnailsMap(readMap());
}

export function clearAllPhotoThumbnails(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(THUMBS_KEY);
  } catch {
    // Ignore
  }
}
