export const MAX_JOB_PHOTOS = 8;
export const MAX_AI_PHOTOS = 4;

/** The single selection rule used by both AI features: the first four job photos, in display order. */
export const selectAiPhotos = <T>(photos: T[]): T[] => photos.slice(0, MAX_AI_PHOTOS);

/** Never silently send fewer photos than the selection disclosed to the contractor. */
export function requireLoadedAiPhotos(photos: string[]): string[] {
  if (photos.some((photo) => !photo)) {
    throw new Error(
      "Couldn't load every selected AI photo. Your job is unchanged; restore the missing photo or remove it and try again.",
    );
  }
  return photos;
}

export function aiPhotoSelection(photoCount: number) {
  const count = Math.max(0, Math.floor(photoCount));
  const usedCount = Math.min(count, MAX_AI_PHOTOS);
  return {
    usedIndexes: Array.from({ length: usedCount }, (_, index) => index),
    unusedIndexes: Array.from({ length: count - usedCount }, (_, index) => usedCount + index),
  };
}

export function aiPhotoNotice(photoCount: number) {
  const count = Math.max(0, Math.floor(photoCount));
  const used = Math.min(count, MAX_AI_PHOTOS);
  if (!count) {
    return `Jobs can hold up to ${MAX_JOB_PHOTOS} photos. AI uses only the first ${MAX_AI_PHOTOS}, in the order shown.`;
  }
  if (count <= MAX_AI_PHOTOS) {
    return `AI will use ${used === 1 ? "photo 1" : `all ${used} photos`} (maximum ${MAX_AI_PHOTOS}).`;
  }
  return `AI will use photos 1–${MAX_AI_PHOTOS} only. Photos ${MAX_AI_PHOTOS + 1}–${count} stay on this job but are not analyzed.`;
}
