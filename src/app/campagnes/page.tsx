import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/app/connexion/actions";
import { createCampaign, joinCampaign } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Banner } from "@/components/Banner";

const ERRORS: Record<string, string> = {
  nom: "Donne un nom à la campagne.",
  creation: "La campagne n'a pas pu être créée.",
  code: "Ce code d'invitation n'est pas reconnu.",
};

const input = "min-h-12 rounded-xl border border-[#D9C9AE] bg-white px-4 text-base";
const primary = "min-h-12 rounded-xl bg-accent px-4 font-semibold text-white";

export default async function CampagnesPage({ searchParams }: PageProps<"/campagnes">) {
  const { supabase, user } = await requireUser();
  const params = await searchParams;
  const error = typeof params.erreur === "string" ? ERRORS[params.erreur] : undefined;

  const { data: memberships } = await supabase
    .from("campaign_members")
    .select("role, character_name, campaigns(id, name)")
    .eq("user_id", user.id);

  return (
    <>
    <Banner />
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-5 py-10">
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="font-serif text-3xl font-bold">Mes campagnes</h1>
        <form action={signOut}>
          <SubmitButton className="min-h-11 text-sm text-[#4A3A33] underline">
            Se déconnecter
          </SubmitButton>
        </form>
      </header>

      {error && <p className="rounded-xl bg-[#F6E6D6] p-3 text-sm text-[#5A3210]">{error}</p>}

      <ul className="flex flex-col gap-3">
        {(memberships ?? []).map((m) => {
          const c = m.campaigns as unknown as { id: string; name: string } | null;
          if (!c) return null;
          return (
            <li key={c.id}>
              <Link
                href={`/c/${c.id}`}
                className="flex min-h-14 items-center justify-between rounded-xl border border-[#E6D8BF] bg-white px-4"
              >
                <span className="font-semibold">{c.name}</span>
                <span className="text-sm text-[#6E5A50]">
                  {m.role === "gm" ? "MJ" : (m.character_name ?? "Joueur")}
                </span>
              </Link>
            </li>
          );
        })}
        {(memberships ?? []).length === 0 && (
          <li className="text-[#4A3A33]">Aucune campagne pour l&apos;instant. Rejoins-en une avec un code, ou crée la tienne.</li>
        )}
      </ul>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Rejoindre une campagne</h2>
        <form action={joinCampaign} className="flex flex-col gap-3">
          <label htmlFor="code" className="text-sm font-medium">Code d&apos;invitation donné par le MJ</label>
          <input id="code" name="code" required autoComplete="off" className={`${input} uppercase`} />
          <label htmlFor="character" className="text-sm font-medium">Nom de ton personnage</label>
          <input id="character" name="character" className={input} />
          <SubmitButton className={primary}>Rejoindre</SubmitButton>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Créer une campagne (tu en seras le MJ)</h2>
        <form action={createCampaign} className="flex flex-col gap-3">
          <label htmlFor="name" className="text-sm font-medium">Nom de la campagne</label>
          <input id="name" name="name" required className={input} />
          <SubmitButton className={primary}>Créer</SubmitButton>
        </form>
      </section>
    </main>
    </>
  );
}
