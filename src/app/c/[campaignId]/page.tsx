import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import type { Session } from "@/lib/types";
import { CampaignNav } from "@/components/CampaignNav";
import { createSession, renewInviteCode } from "./actions";
import { deleteCampaign } from "./mj/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Banner } from "@/components/Banner";

export default async function CampaignPage({ params, searchParams }: PageProps<"/c/[campaignId]">) {
  const { campaignId } = await params;
  const { erreur } = await searchParams;
  const { supabase, user } = await requireUser();

  const [{ data: campaign }, { data: membership }, { data: sessions }] = await Promise.all([
    supabase.from("campaigns").select("id, name, invite_code").eq("id", campaignId).maybeSingle(),
    supabase.from("campaign_members").select("role").eq("campaign_id", campaignId).eq("user_id", user.id).maybeSingle(),
    supabase.from("sessions").select("id, number, played_on, title").eq("campaign_id", campaignId).order("number", { ascending: false }),
  ]);
  if (!campaign || !membership) notFound();
  const isGm = membership.role === "gm";

  return (
    <div className="flex flex-1 flex-col">
    <Banner />
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-5 py-10">
      <header className="flex flex-col gap-2">
        <Link href="/campagnes" className="min-h-6 text-sm">‹ Mes campagnes</Link>
        <h1 className="font-serif text-3xl font-bold">{campaign.name}</h1>
        {isGm && (
          <span className="self-start rounded-full bg-[#B5651D] px-3 py-1 text-xs font-semibold text-white">Espace MJ</span>
        )}
      </header>

      {isGm && (
        <section className="flex flex-col gap-3 rounded-xl border border-[#E6D8BF] bg-white p-4">
          <h2 className="font-semibold">Inviter les joueurs</h2>
          <p className="text-sm text-[#4A3A33]">
            Donne ce code à tes joueurs. Ils le saisissent après s&apos;être connectés.
          </p>
          <p className="font-mono text-2xl font-semibold tracking-widest">{campaign.invite_code}</p>
          <form action={renewInviteCode.bind(null, campaignId)}>
            <SubmitButton className="min-h-11 text-sm underline">Changer le code</SubmitButton>
          </form>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Sessions</h2>
        <ul className="flex flex-col gap-2">
          {((sessions ?? []) as Session[]).map((s) => (
            <li key={s.id}>
              <Link
                href={`/c/${campaignId}/s/${s.id}`}
                className="flex min-h-14 items-center justify-between rounded-xl border border-[#E6D8BF] bg-white px-4"
              >
                <span className="font-semibold">Session {s.number}{s.title ? ` · ${s.title}` : ""}</span>
                {s.played_on && (
                  <span className="text-sm text-[#6E5A50]">
                    {new Date(s.played_on).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                  </span>
                )}
              </Link>
            </li>
          ))}
          {(sessions ?? []).length === 0 && (
            <li className="text-[#4A3A33]">
              {isGm ? "Aucune session. Crée la première ci-dessous." : "Le MJ n'a pas encore ouvert de session."}
            </li>
          )}
        </ul>
      </section>

      {isGm && (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Nouvelle session</h2>
          <form action={createSession.bind(null, campaignId)} className="flex flex-col gap-3">
            <label htmlFor="played_on" className="text-sm font-medium">Date</label>
            <input id="played_on" name="played_on" type="date" className="min-h-12 rounded-xl border border-[#D9C9AE] bg-white px-4" />
            <label htmlFor="title" className="text-sm font-medium">Titre (facultatif)</label>
            <input id="title" name="title" className="min-h-12 rounded-xl border border-[#D9C9AE] bg-white px-4" />
            <SubmitButton className="min-h-12 rounded-xl bg-accent font-semibold text-white">Ouvrir la session</SubmitButton>
          </form>
        </section>
      )}
      {isGm && (
        <details id="supprimer" open={erreur === "suppression"} className="rounded-xl border border-[#E6D8BF] p-4">
          <summary className="min-h-10 cursor-pointer text-sm text-[#6E5A50]">Supprimer la campagne</summary>
          <form action={deleteCampaign.bind(null, campaignId)} className="flex flex-col gap-3 pt-3">
            <p className="text-sm leading-relaxed text-[#4A3A33]">
              Tout sera effacé définitivement, pour toi comme pour les joueurs : sessions, notes, carnets, révélations
              et livre. Pour confirmer, tape le nom exact de la campagne : <strong>{campaign.name}</strong>
            </p>
            <input
              name="confirm_name"
              aria-label="Nom de la campagne, pour confirmer"
              autoComplete="off"
              className="min-h-12 rounded-xl border border-[#D9C9AE] bg-white px-4"
            />
            {erreur === "suppression" && (
              <p className="text-sm text-[#8A2B12]">Le nom ne correspond pas, la campagne n&apos;a pas été supprimée.</p>
            )}
            <SubmitButton className="min-h-12 rounded-xl border border-[#8A2B12] bg-white font-semibold text-[#8A2B12]">
              Supprimer définitivement
            </SubmitButton>
          </form>
        </details>
      )}
    </main>
    <CampaignNav campaignId={campaignId} current="" />
    </div>
  );
}
