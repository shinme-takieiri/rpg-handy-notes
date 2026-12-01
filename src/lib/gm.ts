import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";

// Pour les pages et actions de l'espace MJ. La base refuse de toute façon
// le livre aux joueurs (RLS) ; ce contrôle évite d'afficher une page vide.
export async function requireGm(campaignId: string) {
  const { supabase, user } = await requireUser();
  const { data: membership } = await supabase
    .from("campaign_members")
    .select("role")
    .eq("campaign_id", campaignId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (membership?.role !== "gm") notFound();
  return { supabase, user };
}

export interface Player {
  user_id: string;
  character_name: string | null;
}

export function playerLabel(p: Player, index: number) {
  return p.character_name ?? `Joueur ${index + 1}`;
}

type Client = Awaited<ReturnType<typeof requireGm>>["supabase"];

// Données communes aux écrans MJ : joueurs, sessions, session en cours
// (la plus récente, ou celle choisie), présents, fiches du groupe.
export async function loadGmContext(supabase: Client, campaignId: string, sessionParam?: string) {
  const [{ data: members }, { data: sessions }, { data: entities }] = await Promise.all([
    supabase.from("campaign_members").select("user_id, role, character_name").eq("campaign_id", campaignId),
    supabase.from("sessions").select("id, number, played_on, title").eq("campaign_id", campaignId).order("number", { ascending: false }),
    supabase.from("table_entities").select("id, kind, name, aliases").eq("campaign_id", campaignId).order("name"),
  ]);
  const players: Player[] = (members ?? []).filter((m) => m.role === "player");
  const allSessions = sessions ?? [];
  const session = allSessions.find((s) => s.id === sessionParam) ?? allSessions[0] ?? null;

  let presentIds: string[] = players.map((p) => p.user_id);
  if (session) {
    const { data: attendance } = await supabase.from("session_attendance").select("user_id, present").eq("session_id", session.id);
    // Sans présence saisie, on considère toute la table présente.
    if (attendance && attendance.length > 0) presentIds = attendance.filter((a) => a.present).map((a) => a.user_id);
  }
  return { players, sessions: allSessions, session, presentIds, entities: entities ?? [] };
}
