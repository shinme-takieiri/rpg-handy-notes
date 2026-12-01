"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

export async function addFact(campaignId: string, entityId: string, formData: FormData) {
  const { supabase, user } = await requireUser();
  const text = String(formData.get("text") ?? "").trim();
  const visibility = formData.get("visibility") === "private" ? "private" : "group";
  if (!text) return;
  await supabase.from("facts").insert({
    campaign_id: campaignId,
    table_entity_id: entityId,
    author_id: user.id,
    visibility,
    text,
  });
  revalidatePath(`/c/${campaignId}/carnets/${entityId}`);
}

export async function addAlias(campaignId: string, entityId: string, formData: FormData) {
  const { supabase } = await requireUser();
  const alias = String(formData.get("alias") ?? "").trim();
  if (!alias) return;
  const { data: entity } = await supabase.from("table_entities").select("aliases").eq("id", entityId).single();
  if (!entity || entity.aliases.includes(alias)) return;
  await supabase.from("table_entities").update({ aliases: [...entity.aliases, alias] }).eq("id", entityId);
  revalidatePath(`/c/${campaignId}/carnets/${entityId}`);
}

export async function addInterestPoint(campaignId: string, formData: FormData) {
  const { supabase, user } = await requireUser();
  const text = String(formData.get("text") ?? "").trim();
  const kind = String(formData.get("kind") ?? "question");
  const entityId = String(formData.get("table_entity_id") ?? "") || null;
  const visibility = formData.get("visibility") === "private" ? "private" : "group";
  if (!text || !["question", "item", "promise", "other"].includes(kind)) return;
  await supabase.from("interest_points").insert({
    campaign_id: campaignId,
    kind,
    text,
    table_entity_id: entityId,
    author_id: user.id,
    visibility,
  });
  revalidatePath(`/c/${campaignId}/interet`);
  if (entityId) revalidatePath(`/c/${campaignId}/carnets/${entityId}`);
}

export async function toggleInterestPoint(campaignId: string, pointId: string, resolved: boolean) {
  const { supabase } = await requireUser();
  await supabase
    .from("interest_points")
    .update({ resolved_at: resolved ? new Date().toISOString() : null })
    .eq("id", pointId);
  revalidatePath(`/c/${campaignId}`, "layout");
}
