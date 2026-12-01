"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

export async function createCampaign(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) redirect("/campagnes?erreur=nom");
  const { supabase, user } = await requireUser();

  const { data: campaign, error } = await supabase
    .from("campaigns")
    .insert({ name, created_by: user.id })
    .select("id")
    .single();
  if (error || !campaign) redirect("/campagnes?erreur=creation");

  // La personne qui crée la campagne en devient la MJ.
  const { error: memberError } = await supabase
    .from("campaign_members")
    .insert({ campaign_id: campaign.id, user_id: user.id, role: "gm" });
  if (memberError) redirect("/campagnes?erreur=creation");

  redirect(`/c/${campaign.id}`);
}

export async function joinCampaign(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();
  const character = String(formData.get("character") ?? "").trim();
  const { supabase } = await requireUser();
  const { data: campaignId, error } = await supabase.rpc("join_campaign", {
    code,
    p_character: character || null,
  });
  if (error || !campaignId) redirect("/campagnes?erreur=code");
  redirect(`/c/${campaignId}`);
}
