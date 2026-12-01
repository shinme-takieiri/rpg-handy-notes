import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// À appeler en tête de chaque page et action protégée : le proxy redirige
// déjà, mais une action serveur doit toujours revérifier la session.
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  return { supabase, user };
}
