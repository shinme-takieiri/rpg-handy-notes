import { createBrowserClient } from "@supabase/ssr";

// Client Supabase côté navigateur. Il agit toujours au nom du compte
// connecté : les règles RLS de la base décident de ce qu'il peut lire.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
