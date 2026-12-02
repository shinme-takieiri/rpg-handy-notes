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

export interface BookEntity {
  id: string;
  kind: import("./types").EntityKind;
  name: string;
  description: string;
  first_chapter_id: string | null;
  origin: string;
  reveal_condition: string;
  gm_note: string;
}

const NO_CONTEXT = { origin: "", reveal_condition: "", gm_note: "" };

// Fiches du livre avec origine et conditions. Si la base n'a pas encore
// reçu la migration « origines », on retombe sur les colonnes d'avant
// plutôt que d'afficher une page vide.
export async function loadBookEntities(supabase: Client, campaignId: string, id?: string): Promise<BookEntity[]> {
  const run = (columns: string) => {
    const query = supabase.from("book_entities").select(columns).eq("campaign_id", campaignId).order("name");
    return id ? query.eq("id", id) : query;
  };
  const full = await run("id, kind, name, description, first_chapter_id, origin, reveal_condition, gm_note");
  if (!full.error) return (full.data ?? []) as unknown as BookEntity[];
  const basic = await run("id, kind, name, description, first_chapter_id");
  return ((basic.data ?? []) as unknown as BookEntity[]).map((e) => ({ ...e, ...NO_CONTEXT }));
}

export interface BookSection {
  id: string;
  position: number;
  kind: string;
  title: string;
  body: string;
  page: number | null;
  origin: string;
  reveal_condition: string;
  gm_note: string;
}

export async function loadBookSections(supabase: Client, chapterId: string): Promise<BookSection[]> {
  const run = (columns: string) => supabase.from("book_sections").select(columns).eq("chapter_id", chapterId).order("position");
  const full = await run("id, position, kind, title, body, page, origin, reveal_condition, gm_note");
  if (!full.error) return (full.data ?? []) as unknown as BookSection[];
  const basic = await run("id, position, kind, title, body, page");
  return ((basic.data ?? []) as unknown as BookSection[]).map((s) => ({ ...s, ...NO_CONTEXT }));
}

// Origine par défaut quand rien n'est renseigné : le chapitre d'apparition.
export function defaultOrigin(chapters: { id: string; position: number; title: string }[], chapterId: string | null) {
  const c = chapters.find((ch) => ch.id === chapterId);
  return c ? `Chapitre ${c.position} · ${c.title}` : "";
}

export type RevealStatus =
  | { state: "hidden" }
  | { state: "known"; as: string; tableEntityId: string }
  | { state: "own_words"; as: string; tableEntityId: string };

interface LinkRow { table_entity_id: string; book_entity_id: string; hidden?: boolean }
interface RevelationRow { book_entity_id: string | null; table_entity_id: string | null; mode?: string }

// Ce que la table sait d'une fiche du livre : d'après le lien fiche du
// groupe / fiche du livre, ou à défaut d'après les révélations faites.
export function makeRevealStatus(
  tableEntities: { id: string; name: string }[],
  links: LinkRow[],
  revelations: RevelationRow[],
) {
  const byId = new Map(tableEntities.map((t) => [t.id, t]));
  return (book: { id: string; name: string }): RevealStatus => {
    const link = links.find((l) => l.book_entity_id === book.id && byId.has(l.table_entity_id));
    const viaRevelation = revelations.find((r) => r.book_entity_id === book.id && r.table_entity_id && byId.has(r.table_entity_id));
    const tableEntityId = link?.table_entity_id ?? viaRevelation?.table_entity_id;
    if (!tableEntityId) return { state: "hidden" };
    const as = byId.get(tableEntityId)!.name;
    const ownWords = link ? link.hidden || as !== book.name : as !== book.name;
    return { state: ownWords ? "own_words" : "known", as, tableEntityId };
  };
}

// Fiches du groupe rattachées à une fiche du livre (lien ou révélation).
export function linkedTableIds(links: LinkRow[], revelations: RevelationRow[]) {
  return new Set([
    ...links.map((l) => l.table_entity_id),
    ...revelations.filter((r) => r.book_entity_id && r.table_entity_id).map((r) => r.table_entity_id as string),
  ]);
}
