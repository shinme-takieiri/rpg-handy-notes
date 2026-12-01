import Link from "next/link";
import { CampaignNav } from "@/components/CampaignNav";
import { RevealForm } from "@/components/RevealForm";
import { loadGmContext, playerLabel, requireGm } from "@/lib/gm";
import type { TableEntity } from "@/lib/types";
import { createChapter, saveSessionDetails } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";

const field = "min-h-11 rounded-xl border border-[#D9C9AE] bg-white px-3";

export default async function MjPage({ params, searchParams }: PageProps<"/c/[campaignId]/mj">) {
  const { campaignId } = await params;
  const { session: sessionParam } = await searchParams;
  const { supabase } = await requireGm(campaignId);
  const ctx = await loadGmContext(supabase, campaignId, typeof sessionParam === "string" ? sessionParam : undefined);

  const [{ data: chapters }, { data: links }, { count: blocked }] = await Promise.all([
    supabase.from("chapters").select("id, position, part, title").eq("campaign_id", campaignId).order("position"),
    ctx.session ? supabase.from("session_chapters").select("chapter_id").eq("session_id", ctx.session.id) : Promise.resolve({ data: [] }),
    supabase.from("proposals").select("id", { count: "exact", head: true }).eq("campaign_id", campaignId).eq("status", "blocked"),
  ]);
  const covered = new Set((links ?? []).map((l) => l.chapter_id));
  const nextPosition = ((chapters ?? []).at(-1)?.position ?? 0) + 1;

  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-3xl font-bold">Espace MJ</h1>
          <div className="flex flex-wrap gap-2">
            <Link href={`/c/${campaignId}/mj/registre`} className="flex min-h-11 items-center rounded-xl border border-[#D9C9AE] bg-white px-4 text-sm font-semibold">
              Registre : qui sait quoi
            </Link>
            <Link href={`/c/${campaignId}/mj/propositions`} className={`flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold ${blocked ? "bg-[#F6E6D6] text-[#5A3210]" : "border border-[#D9C9AE] bg-white"}`}>
              À vérifier · {blocked ?? 0}
            </Link>
          </div>
        </header>

        {ctx.session ? (
          <section className="flex flex-col gap-3 rounded-xl border border-[#E6D8BF] bg-white p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-semibold">Session {ctx.session.number}</h2>
              <nav aria-label="Choisir la session" className="flex flex-wrap gap-1 text-sm">
                {ctx.sessions.slice(0, 6).map((s) => (
                  <Link key={s.id} href={`/c/${campaignId}/mj?session=${s.id}`} aria-current={s.id === ctx.session?.id ? "page" : undefined} className={`flex min-h-9 items-center rounded-lg px-2 ${s.id === ctx.session?.id ? "bg-[#3A2A25] text-white" : "bg-[#EFE4D0]"}`}>
                    S{s.number}
                  </Link>
                ))}
              </nav>
            </div>
            <form action={saveSessionDetails.bind(null, campaignId, ctx.session.id)} className="flex flex-col gap-3">
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-semibold">Présents</legend>
                <div className="flex flex-wrap gap-2">
                  {ctx.players.map((p, i) => (
                    <label key={p.user_id} className="flex min-h-10 items-center gap-2 rounded-full border border-[#D9C9AE] px-3 text-sm has-[:checked]:border-accent has-[:checked]:bg-[#E9EEE4]">
                      <input type="hidden" name="players" value={p.user_id} />
                      <input type="checkbox" name="present" value={p.user_id} defaultChecked={ctx.presentIds.includes(p.user_id)} className="h-4 w-4 accent-[#7A2E3A]" />
                      {playerLabel(p, i)}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-semibold">Chapitres joués pendant cette session</legend>
                <div className="flex flex-wrap gap-2">
                  {(chapters ?? []).map((c) => (
                    <label key={c.id} className="flex min-h-10 items-center gap-2 rounded-full border border-[#D9C9AE] px-3 text-sm has-[:checked]:border-accent has-[:checked]:bg-[#E9EEE4]">
                      <input type="checkbox" name="chapters" value={c.id} defaultChecked={covered.has(c.id)} className="h-4 w-4 accent-[#7A2E3A]" />
                      Ch. {c.position}
                    </label>
                  ))}
                </div>
                <p className="text-xs text-[#6E5A50]">Un chapitre n&apos;apparaît chez les joueurs qu&apos;une fois coché pour une session.</p>
              </fieldset>
              <SubmitButton className="min-h-11 self-start rounded-xl bg-accent px-4 font-semibold text-white">Enregistrer</SubmitButton>
            </form>
          </section>
        ) : (
          <p className="text-[#4A3A33]">Ouvre une première session depuis l&apos;onglet Sessions.</p>
        )}

        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Révéler une information libre</h2>
          <RevealForm
            campaignId={campaignId}
            sessionId={ctx.session?.id ?? null}
            players={ctx.players}
            presentIds={ctx.presentIds}
            entities={ctx.entities as TableEntity[]}
            label="Écrire une révélation…"
          />
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Chapitres</h2>
          <ul className="flex flex-col gap-2">
            {(chapters ?? []).map((c) => (
              <li key={c.id}>
                <Link href={`/c/${campaignId}/mj/chapitre/${c.id}${ctx.session ? `?session=${ctx.session.id}` : ""}`} className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-[#E6D8BF] bg-white px-4">
                  <span>
                    <span className="font-semibold">Ch. {c.position} · {c.title}</span>
                    {c.part && <span className="block text-sm text-[#6E5A50]">{c.part}</span>}
                  </span>
                  {covered.has(c.id) && <span className="text-sm font-semibold text-accent">en cours</span>}
                </Link>
              </li>
            ))}
          </ul>
          <form action={createChapter.bind(null, campaignId)} className="flex flex-wrap gap-2">
            <label htmlFor="ch-pos" className="sr-only">Numéro</label>
            <input id="ch-pos" name="position" type="number" min={0} defaultValue={nextPosition} className={`${field} w-20`} />
            <label htmlFor="ch-title" className="sr-only">Titre du chapitre</label>
            <input id="ch-title" name="title" required placeholder="Titre du chapitre" className={`${field} min-w-0 flex-1`} />
            <label htmlFor="ch-part" className="sr-only">Partie</label>
            <input id="ch-part" name="part" placeholder="Partie (facultatif)" className={`${field} min-w-0 flex-1`} />
            <SubmitButton className="min-h-11 rounded-xl border border-[#D9C9AE] bg-white px-4 text-sm font-semibold">Ajouter</SubmitButton>
          </form>
          <p className="text-xs text-[#6E5A50]">L&apos;import de la campagne remplira chapitres, sections et fiches du livre automatiquement.</p>
        </section>
      </main>
      <CampaignNav campaignId={campaignId} current="/mj" />
    </div>
  );
}
