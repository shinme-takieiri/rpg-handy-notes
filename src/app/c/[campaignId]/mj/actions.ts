"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireGm } from "@/lib/gm";

const MYSTERY_NAMES = {
  npc: "Personnage mystérieux",
  location: "Lieu mystérieux",
  faction: "Faction mystérieuse",
  item: "Objet mystérieux",
  creature: "Créature mystérieuse",
} as const;

const KINDS = ["npc", "location", "faction", "item", "creature"] as const;

export async function createChapter(campaignId: string, formData: FormData) {
  const { supabase } = await requireGm(campaignId);
  const title = String(formData.get("title") ?? "").trim();
  const part = String(formData.get("part") ?? "").trim() || null;
  const position = Number(formData.get("position"));
  if (!title || !Number.isInteger(position)) return;
  await supabase.from("chapters").insert({ campaign_id: campaignId, title, part, position });
  revalidatePath(`/c/${campaignId}/mj`);
}

// Présents et chapitres couverts par une session : remplace l'existant.
export async function saveSessionDetails(campaignId: string, sessionId: string, formData: FormData) {
  const { supabase } = await requireGm(campaignId);
  const chapters = formData.getAll("chapters").map(String);
  const present = new Set(formData.getAll("present").map(String));
  const players = formData.getAll("players").map(String);

  await supabase.from("session_chapters").delete().eq("session_id", sessionId);
  if (chapters.length > 0) {
    await supabase.from("session_chapters").insert(chapters.map((chapter_id) => ({ session_id: sessionId, chapter_id })));
  }
  await supabase.from("session_attendance").delete().eq("session_id", sessionId);
  if (players.length > 0) {
    await supabase
      .from("session_attendance")
      .insert(players.map((user_id) => ({ session_id: sessionId, user_id, present: present.has(user_id) })));
  }
  revalidatePath(`/c/${campaignId}`, "layout");
}

/**
 * Révèle une information à un ou plusieurs joueurs.
 *
 * mode « book » : le texte vient du livre, et la fiche du groupe est reliée
 * à la fiche du livre (le Claude du MJ pourra alors rapprocher les notes).
 * mode « own_words » : le MJ a reformulé ; aucun lien vers le livre n'est
 * créé, le vrai nom reste caché.
 */
export async function reveal(campaignId: string, formData: FormData) {
  const { supabase, user } = await requireGm(campaignId);
  const text = String(formData.get("text") ?? "").trim();
  const mode = formData.get("mode") === "book" ? "book" : "own_words";
  const sessionId = String(formData.get("session_id") ?? "") || null;
  const recipients = formData.getAll("recipients").map(String);
  const bookEntityId = String(formData.get("book_entity_id") ?? "") || null;
  const bookSectionId = String(formData.get("book_section_id") ?? "") || null;
  let tableEntityId = String(formData.get("table_entity_id") ?? "") || null;
  const newName = String(formData.get("new_entity_name") ?? "").trim();
  const kindRaw = String(formData.get("new_entity_kind") ?? "npc");
  const kind = (KINDS as readonly string[]).includes(kindRaw) ? kindRaw : "npc";
  if (!text) return;
  if (recipients.length === 0) {
    // Sans destinataire coché, on ne révèle rien, sauf si aucun joueur n'a
    // encore rejoint la campagne : le MJ prépare alors les carnets seul.
    const { count } = await supabase
      .from("campaign_members")
      .select("user_id", { count: "exact", head: true })
      .eq("campaign_id", campaignId)
      .eq("role", "player");
    if (count) return;
  }

  // Fiche du groupe : existante, ou créée avec le nom choisi par le MJ
  // (qui peut être une périphrase comme « le grand demi-dragon »). En mode
  // « livre » sans nom saisi, la fiche prend le nom du livre.
  let newKind = kind;
  let name = newName;
  if (!tableEntityId && !name && bookEntityId) {
    const { data: book } = await supabase.from("book_entities").select("kind, name").eq("id", bookEntityId).maybeSingle();
    if (book && mode === "book") {
      name = book.name;
      newKind = book.kind;
    } else if (book) {
      // Avec les mots du MJ et sans nom saisi : un nom neutre, que les
      // joueurs pourront compléter, pour que la révélation ait sa fiche.
      newKind = book.kind;
      const base = MYSTERY_NAMES[newKind as keyof typeof MYSTERY_NAMES];
      const { data: taken } = await supabase
        .from("table_entities")
        .select("name")
        .eq("campaign_id", campaignId)
        .eq("kind", newKind)
        .ilike("name", `${base}%`);
      const names = new Set((taken ?? []).map((t) => t.name.toLowerCase()));
      let n = 1;
      name = base;
      while (names.has(name.toLowerCase())) name = `${base} ${++n}`;
    }
  }
  if (!tableEntityId && name) {
    const { data: existing } = await supabase
      .from("table_entities")
      .select("id")
      .eq("campaign_id", campaignId)
      .eq("kind", newKind)
      .ilike("name", name.replace(/[%_\\]/g, "\\$&"))
      .limit(1)
      .maybeSingle();
    if (existing) {
      tableEntityId = existing.id;
    } else {
      const { data: created } = await supabase
        .from("table_entities")
        .insert({ campaign_id: campaignId, kind: newKind, name, created_by: user.id })
        .select("id")
        .single();
      tableEntityId = created?.id ?? null;
    }
  }

  // Lien fiche du groupe / fiche du livre. Avec les mots du MJ, le lien est
  // « caché » : la fiche n'est plus inconnue dans les carnets, mais le vrai
  // nom reste secret et Claude ne s'en sert pas pour rapprocher les notes.
  if (tableEntityId && bookEntityId) {
    if (mode === "book") {
      const link = { table_entity_id: tableEntityId, book_entity_id: bookEntityId };
      const { error } = await supabase.from("table_entity_links").upsert({ ...link, hidden: false });
      if (error) await supabase.from("table_entity_links").upsert(link);
    } else {
      await supabase
        .from("table_entity_links")
        .upsert({ table_entity_id: tableEntityId, book_entity_id: bookEntityId, hidden: true }, { ignoreDuplicates: true });
    }
  }

  const { data: revelation } = await supabase
    .from("revelations")
    .insert({
      campaign_id: campaignId,
      session_id: sessionId,
      mode,
      text,
      table_entity_id: tableEntityId,
      // Référence au livre : lue par le MJ seulement (la vue des joueurs ne
      // l'expose pas), utile pour l'état « révélé » même avec ses mots.
      book_entity_id: bookEntityId,
      book_section_id: bookSectionId,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (!revelation) return;

  if (recipients.length > 0) {
    await supabase
      .from("revelation_recipients")
      .insert(recipients.map((user_id) => ({ revelation_id: revelation.id, user_id })));
  }

  revalidatePath(`/c/${campaignId}`, "layout");
}

const CONTEXT_FIELDS = ["origin", "reveal_condition", "gm_note"] as const;

function contextFrom(formData: FormData) {
  return Object.fromEntries(CONTEXT_FIELDS.map((f) => [f, String(formData.get(f) ?? "").trim()]));
}

// Le MJ corrige à la main l'origine, les conditions et les détails d'une
// fiche du livre.
export async function saveEntityContext(campaignId: string, bookEntityId: string, formData: FormData) {
  const { supabase } = await requireGm(campaignId);
  await supabase
    .from("book_entities")
    .update({ description: String(formData.get("description") ?? "").trim(), ...contextFrom(formData) })
    .eq("id", bookEntityId)
    .eq("campaign_id", campaignId);
  revalidatePath(`/c/${campaignId}`, "layout");
}

// Même chose pour une section du livre (la base vérifie que la section
// appartient bien à une campagne dont l'utilisateur est MJ).
export async function saveSectionContext(campaignId: string, sectionId: string, formData: FormData) {
  const { supabase } = await requireGm(campaignId);
  await supabase.from("book_sections").update(contextFrom(formData)).eq("id", sectionId);
  revalidatePath(`/c/${campaignId}/mj`, "layout");
}

/**
 * Décision du MJ sur une proposition bloquée.
 * - release : la proposition part chez le joueur telle quelle ;
 * - keep_words : elle part sans le rattachement au livre (le joueur garde
 *   ses propres mots) ;
 * - drop : elle est supprimée.
 */
export async function decideProposal(
  campaignId: string,
  proposalId: string,
  decision: "release" | "keep_words" | "drop",
) {
  const { supabase } = await requireGm(campaignId);
  const { data: proposal } = await supabase.from("proposals").select("payload").eq("id", proposalId).single();
  if (!proposal) return;

  if (decision === "drop") {
    await supabase.from("proposals").update({ status: "dropped", decided_at: new Date().toISOString() }).eq("id", proposalId);
  } else if (decision === "keep_words") {
    const payload = { ...(proposal.payload as Record<string, unknown>) };
    delete payload.book_entity_id;
    delete payload.book_name;
    await supabase.from("proposals").update({ status: "pending", payload, block_reason: null }).eq("id", proposalId);
  } else {
    await supabase.from("proposals").update({ status: "pending", block_reason: null }).eq("id", proposalId);
  }
  revalidatePath(`/c/${campaignId}/mj/propositions`);
}

// Suppression définitive d'une campagne et de tout son contenu (sessions,
// notes, carnets, livre, révélations : suppression en cascade dans la base).
// Le MJ doit retaper le nom exact pour confirmer.
export async function deleteCampaign(campaignId: string, formData: FormData) {
  const { supabase } = await requireGm(campaignId);
  const typed = String(formData.get("confirm_name") ?? "").trim();
  const { data: campaign } = await supabase.from("campaigns").select("name").eq("id", campaignId).single();
  if (!campaign || typed !== campaign.name.trim()) redirect(`/c/${campaignId}?erreur=suppression#supprimer`);
  const { error } = await supabase.from("campaigns").delete().eq("id", campaignId);
  if (error) redirect(`/c/${campaignId}?erreur=suppression#supprimer`);
  revalidatePath("/campagnes");
  redirect("/campagnes");
}
