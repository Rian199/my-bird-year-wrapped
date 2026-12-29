import { makeHandler } from "./handler.js";
import lookup from "../../../packages/taxonomy/lookup.json" with { type: "json" };
const species = new Map(
  lookup.entries
    .filter((row) => row[2] === "species")
    .map((row) => [row[3], row[1]] as const),
);
Deno.serve(
  makeHandler({
    url: Deno.env.get("SUPABASE_URL")!,
    key: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    releaseKey: Deno.env.get("PHOTO_RELEASE_TOKEN"),
    releaseDigest: Deno.env.get("PHOTO_RELEASE_TOKEN_SHA256"),
    species,
  }),
);
