// Only re-encoded pixels enter the local cache. Its keys never leave this device.
export async function photoImage(file: Blob) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function preparePhoto(file: File) {
  if (
    !/^image\/(jpeg|png|webp|avif)$/i.test(file.type) ||
    file.size > 30 * 1024 * 1024
  )
    throw Error("Choose a photo up to 30 MB (JPG, PNG, AVIF or WebP).");
  const im = await photoImage(file),
    canvas = document.createElement("canvas");
  const scale = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight));
  canvas.width = Math.max(1, Math.round(im.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(im.naturalHeight * scale));
  canvas.getContext("2d")!.drawImage(im, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((ok, fail) =>
    canvas.toBlob(
      (b) => (b ? ok(b) : fail(Error("Photo could not be prepared."))),
      "image/webp",
      0.93,
    ),
  );
  return { blob, image: await photoImage(blob) };
}
const sessionPhotos = new Map<string, Blob>();
export async function localPhoto(
  key: string,
  value?: Blob | null,
  retain = false,
) {
  if (value === undefined && sessionPhotos.has(key))
    return sessionPhotos.get(key);
  if (value && !retain) {
    sessionPhotos.set(key, value);
    return;
  }
  // WebKit can decode a Blob yet reject the same Blob in IndexedDB.
  // Prepare the bytes before opening the transaction. Keep reading older Blobs.
  const stored = value
    ? { bytes: await value.arrayBuffer(), type: value.type }
    : undefined;
  const db = await new Promise<IDBDatabase>((ok, fail) => {
    const r = indexedDB.open("my-bird-year-photos", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("pictures");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  try {
    return await new Promise<Blob | undefined>((ok, fail) => {
      const tx = db.transaction(
          "pictures",
          value === undefined ? "readonly" : "readwrite",
        ),
        store = tx.objectStore("pictures");
      const r =
        value === undefined
          ? store.get(key)
          : value === null
            ? store.delete(key)
            : store.put(stored, key);
      tx.oncomplete = () => {
        if (value !== undefined) sessionPhotos.delete(key);
        const result = r.result;
        ok(
          result instanceof Blob
            ? result
            : result?.bytes instanceof ArrayBuffer
              ? new Blob([result.bytes], { type: result.type })
              : undefined,
        );
      };
      tx.onabort = () => fail(tx.error);
    });
  } finally {
    db.close();
  }
}
