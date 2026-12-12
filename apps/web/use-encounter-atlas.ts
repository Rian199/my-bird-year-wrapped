import { useEffect, useState } from "react";
import { sitePath } from "../../packages/core/app-address";
import type { EncounterAtlas } from "../../packages/core/rarity";

let pending: Promise<EncounterAtlas> | undefined;

// Every device requests the same public file. Sightings and coordinates stay in the browser.
export function useEncounterAtlas(enabled: boolean) {
  const [atlas, setAtlas] = useState<EncounterAtlas>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    function load() {
      setFailed(false);
      pending ??= fetch(sitePath("/reference/encounters-2019.json"), {
        signal: AbortSignal.timeout?.(30000),
      })
        .then(async (response) => {
          if (!response.ok) throw Error("Reference unavailable");
          return (await response.json()) as EncounterAtlas;
        })
        .catch((error) => {
          pending = undefined;
          throw error;
        });
      pending
        .then((value) => {
          if (active) setAtlas(value);
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    }
    load();
    window.addEventListener("online", load);
    return () => {
      active = false;
      window.removeEventListener("online", load);
    };
  }, [enabled]);
  return { atlas, failed };
}
