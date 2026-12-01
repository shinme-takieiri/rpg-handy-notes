"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { parseMentions, resolveMention, type KnownEntity } from "@/lib/notes/mentions";

export async function createSession(campaignId: string, formData: FormData) {
  const { supabase } = await requireUser();
  const playedOn = String(formData.get("played_on") ?? "") || null;
  const title = String(formData.get("title") ?? "").trim() || null;

  const { data: last } = await supabase
    .from("sessions")
    .select("number")
    .eq("campaign_id", campaignId)
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Les règles RLS refusent l'insertion si la personne n'est pas MJ.
  const { data: session, error } = await supabase
    .from("sessions")
    .insert({ campaign_id: campaignId, number: (last?.number ?? 0) + 1, played_on: playedOn, title })
    .select("id")
    .single();
  if (error || !session) redirect(`/c/${campaignId}?erreur=session`);
  redirect(`/c/${campaignId}/s/${session.id}`);
}

export async function renewInviteCode(campaignId: string) {
  const { supabase } = await requireUser();
  await supabase.rpc("renew_invite_code", { c: campaignId });
  revalidatePath(`/c/${campaignId}`);
}

export async function saveNote(campaignId: string, sessionId: string, formData: FormData) {
  const { supabase, user } = await requireUser();
  const body = String(formData.get("body") ?? "").trim();
  const visibility = formData.get("visibility") === "group" ? "group" : "private";
  if (!body) return;

  const { data: note, error } = await supabase
    .from("notes")
    .insert({ campaign_id: campaignId, session_id: sessionId, author_id: user.id, visibility, body })
    .select("id")
    .single();
  if (error || !note) redirect(`/c/${campaignId}/s/${sessionId}?erreur=note`);

  // Relie chaque mention à une fiche du groupe, en la créant si besoin.
  const mentions = parseMentions(body);
  if (mentions.length > 0) {
    const { data: rows } = await supabase
      .from("table_entities")
      .select("id, kind, name, aliases")
      .eq("campaign_id", campaignId);
    const entities: KnownEntity[] = [...(rows ?? [])];
    const linked = new Set<string>();

    for (const mention of mentions) {
      let entity = resolveMention(mention, entities);
      if (!entity) {
        const { data: created } = await supabase
          .from("table_entities")
          .insert({ campaign_id: campaignId, kind: mention.kind, name: mention.name, created_by: user.id })
          .select("id, kind, name, aliases")
          .single();
        if (!created) continue;
        entity = created;
        entities.push(created);
      }
      linked.add(entity.id);
    }

    if (linked.size > 0) {
      await supabase
        .from("note_mentions")
        .insert([...linked].map((id) => ({ note_id: note.id, table_entity_id: id })));
    }
  }

  revalidatePath(`/c/${campaignId}/s/${sessionId}`);
}

