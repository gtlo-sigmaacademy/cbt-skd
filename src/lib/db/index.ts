// src/lib/db/index.ts
import { CbtRepository } from "./repository";
import { DemoCbtRepository } from "./demo-adapter";
import { SupabaseCbtRepository } from "./supabase-adapter";

let singletonRepo: CbtRepository | null = null;

/**
 * Factory Repository:
 * Otomatis menggunakan Supabase jika environment variable terisi;
 * otomatis fallback ke DemoCbtRepository (localStorage + seed data) jika belum diisi.
 */
export function getCbtRepository(): CbtRepository {
  if (singletonRepo) return singletonRepo;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (url && anonKey && url.startsWith("http")) {
    singletonRepo = new SupabaseCbtRepository(url, anonKey);
  } else {
    singletonRepo = new DemoCbtRepository();
  }

  return singletonRepo;
}
