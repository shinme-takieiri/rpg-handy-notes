"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Connexion sans mot de passe : Supabase envoie un lien par e-mail.
export async function sendMagicLink(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) redirect("/connexion?erreur=email");

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });
  if (error) {
    // Visible dans les journaux Vercel (Logs) pour diagnostiquer.
    console.error("signInWithOtp", error.status, error.code, error.message);
    const kind = error.status === 429 || error.code?.includes("rate_limit") ? "limite" : "envoi";
    redirect(`/connexion?erreur=${kind}&detail=${encodeURIComponent(error.code ?? String(error.status ?? ""))}`);
  }
  redirect("/connexion?envoye=1");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}
