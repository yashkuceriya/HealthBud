import { getSupabaseBrowser } from "./client";
import type { CareContact, ConsentState } from "@/lib/storage";

/** When Supabase is configured, upsert consent + optional contact. */
export async function syncConsentToCloud(
  userId: string,
  consent: ConsentState,
  contact: CareContact | null,
): Promise<void> {
  const sb = getSupabaseBrowser();
  if (!sb) return;
  await sb.from("consents").upsert({
    user_id: userId,
    tongue_opt_in: consent.tongue,
    face_video_opt_in: consent.faceVideo,
    sclera_opt_in: consent.sclera,
    voice_opt_in: consent.voice,
    store_raw_media: consent.storeRawMedia,
    updated_at: new Date().toISOString(),
  });
  if (contact?.email) {
    await sb.from("care_contacts").insert({
      user_id: userId,
      name: contact.name,
      email: contact.email,
      role: contact.role,
    });
  }
}

export type RevocationReport = {
  cloud: "skipped" | "ok" | "error";
  tablesCleared: string[];
  error?: string;
};

/**
 * Revoke consent + delete every user-scoped row in Supabase.
 * Always safe to call: when Supabase isn't configured, returns {cloud: "skipped"}.
 * Caller is responsible for clearing local storage too.
 */
export async function revokeConsentAndDeleteCloud(
  userId: string,
): Promise<RevocationReport> {
  const sb = getSupabaseBrowser();
  if (!sb) return { cloud: "skipped", tablesCleared: [] };
  const tables = [
    "alerts",
    "raw_media",
    "daily_records",
    "baselines",
    "care_contacts",
    "consents",
  ];
  const cleared: string[] = [];
  try {
    for (const t of tables) {
      const { error } = await sb.from(t).delete().eq("user_id", userId);
      if (error) throw error;
      cleared.push(t);
    }
    return { cloud: "ok", tablesCleared: cleared };
  } catch (e) {
    return {
      cloud: "error",
      tablesCleared: cleared,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}
