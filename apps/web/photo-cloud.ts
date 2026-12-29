import { cloud } from "./cloud";
import { photoImage } from "./local-photos";
import { sitePath } from "../../packages/core/app-address";
import { resolveTaxon } from "../../packages/taxonomy/index";

export const cloudPhotos =
  !!cloud && process.env.NEXT_PUBLIC_CLOUD_PHOTOS === "true";
export const photoPage = (view = "submit", species = "", id = "") =>
  sitePath("/contribute/") +
  "?view=" +
  encodeURIComponent(view) +
  (species
    ? "#photo?" + new URLSearchParams({ species, ...(id ? { id } : {}) })
    : "");
export function speciesKey(name: string) {
  const taxon = resolveTaxon("", name);
  return taxon.sourceCategory === "species" && taxon.commonName === name
    ? (taxon.key ?? "")
    : "";
}
export type PhotoItem = {
  id: string;
  kind: "private" | "bird" | "feather";
  label: string;
  species: string;
  state: string;
  credit: string;
  source_url: string;
  region: string;
  evidence: string;
  message: string;
  consent: string;
  consent_at: string;
  created_at: string;
  updated_at: string;
  expired: boolean;
  bytes: number;
};
export type Library = {
  owner: string;
  admin: boolean;
  enabled: boolean;
  canSave: boolean;
  canSubmit: boolean;
  items: PhotoItem[];
  links: {
    period: string;
    card: string;
    species: string;
    photo_id: string;
    framed: boolean;
  }[];
};
export async function accountId() {
  return (await cloud?.auth.getSession())?.data.session?.user.id;
}
export async function photoRequest<T>(
  owner: string,
  op: string,
  arg: Record<string, unknown> = {},
  copy?: Copy,
): Promise<T> {
  const session = (await cloud?.auth.getSession())?.data.session;
  if (!cloudPhotos || !session || owner !== session.user.id)
    throw Error("Sign in again to access your photos.");
  const data = JSON.stringify({ op, arg });
  const form = new FormData();
  if (copy) {
    form.set("data", data);
    form.set("file", copy.file, "photo.webp");
    form.set("thumb", copy.thumb, "thumb.webp");
  }
  const res = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/bird-photos",
    {
      method: "POST",
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + session.access_token,
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        ...(!copy ? { "Content-Type": "application/json" } : {}),
      },
      body: copy ? form : data,
    },
  );
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => null))?.error ||
        "The photo service is unavailable. Try again later.",
    );
  const result = op === "read" ? await res.blob() : await res.json();
  if ((await accountId()) !== owner) throw Error("Account changed. Try again.");
  return result;
}
export const readPhoto = (owner: string, id: string, thumb = false) =>
  photoRequest<Blob>(owner, "read", { id, thumb });
export type Copy = { file: Blob; thumb: Blob };
export async function cloudCopy(file: File): Promise<Copy> {
  if (
    !/^image\/(jpeg|png|webp|avif)$/i.test(file.type) ||
    file.size > 30 * 1024 * 1024
  )
    throw Error("Choose a photo up to 30 MB (JPG, PNG, AVIF or WebP).");
  const image = await photoImage(file);
  const encode = async (limit: number, quality: number) => {
    const canvas = document.createElement("canvas"),
      scale = Math.min(
        1,
        limit / Math.max(image.naturalWidth, image.naturalHeight),
      );
    const w = (canvas.width = Math.max(
        1,
        Math.round(image.naturalWidth * scale),
      )),
      h = (canvas.height = Math.max(
        1,
        Math.round(image.naturalHeight * scale),
      ));
    const ctx = canvas.getContext("2d", { alpha: false })!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(image, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((ok) =>
      canvas.toBlob(ok, "image/webp", quality / 100),
    );
    if (
      blob?.type === "image/webp" &&
      (await blob.slice(12, 16).text()) === "VP8 "
    )
      return blob;
    const { default: encodeWebp } = await import("@jsquash/webp/encode.js");
    return new Blob(
      [await encodeWebp(ctx.getImageData(0, 0, w, h), { quality })],
      { type: "image/webp" },
    );
  };
  for (const [size, q] of [
    [1800, 92],
    [1800, 90],
    [1800, 88],
    [1600, 88],
  ]) {
    const file = await encode(size, q);
    if (file.size <= 1000000) {
      let thumb = await encode(240, 78);
      if (thumb.size > 32000) thumb = await encode(160, 68);
      if (thumb.size <= 32000) return { file, thumb };
    }
  }
  throw Error(
    "This photo is too detailed for a 1 MB copy. Try a smaller crop or use it on this device.",
  );
}
