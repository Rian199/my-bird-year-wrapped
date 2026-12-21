import type pg from "pg";
import type { SupabaseClient } from "@supabase/supabase-js";

type ObjectRef = { bucket_id: string; name: string };
type Tasks = {
  claim: {
    id: string;
    owner_id: string;
    lease: string;
    base_id: string | null;
    attempts: number;
  } | null;
  base: { object_path: string } | null;
  complete: number;
  failure: number;
  cleanup: ObjectRef[];
  delete: { owner_id: string; files: ObjectRef[] } | null;
  continue_delete: null;
  health: { queued: number; check_mail: boolean };
  backlog: number;
  quota: null;
};
export type Backend = pg.Pool | SupabaseClient;
export async function task<K extends keyof Tasks>(
  db: Backend,
  name: K,
  params: unknown[] = [],
): Promise<Tasks[K]> {
  if ("rpc" in db) {
    const { data, error } = await db.rpc("bird_worker_task", {
      task: name,
      params,
    });
    if (error) throw Error("Worker request failed");
    return data;
  }
  const { rows } = await db.query(
    "select public.bird_worker_task($1,$2::jsonb) result",
    [name, JSON.stringify(params)],
  );
  return rows[0].result;
}
