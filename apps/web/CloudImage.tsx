"use client";
import { useEffect, useState } from "react";
import { readPhoto, type PhotoItem } from "./photo-cloud";

export function CloudImage({
  owner,
  item,
  full = false,
  onLoad,
}: {
  owner: string;
  item: PhotoItem;
  full?: boolean;
  onLoad?: () => void;
}) {
  const [src, setSrc] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    let disposed = false,
      url = "";
    setSrc("");
    setError("");
    readPhoto(owner, item.id, !full)
      .then((blob) => {
        if (!disposed) {
          url = URL.createObjectURL(blob);
          setSrc(url);
        }
      })
      .catch((e) => {
        if (!disposed) setError(e.message);
      });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [owner, item.id, full]);
  return src ? (
    <img
      onLoad={onLoad}
      alt={item.label + (item.kind === "feather" ? " feather" : "")}
      src={src}
    />
  ) : (
    <span role="status">{error || "Loading photo…"}</span>
  );
}
