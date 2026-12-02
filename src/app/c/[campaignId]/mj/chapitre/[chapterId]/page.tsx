import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignNav } from "@/components/CampaignNav";
import { RevealForm } from "@/components/RevealForm";
import { KIND_LABELS } from "@/lib/labels";
import { defaultOrigin, loadBookEntities, loadBookSections, loadGmContext, requireGm } from "@/lib/gm";
import { InfoContext } from "@/components/carnets";
import { ContextForm } from "@/components/ContextForm";
import { saveSectionContext } from "../../actions";
import type { EntityKind, TableEntity } from "@/lib/types";

const SECTION_LABELS: Record<string, string> = {
  read_aloud: "Texte à lire",
  npc: "PNJ",
  location: "Lieu",
  encounter: "Rencontre",
  treasure: "Trésor",
  text: "Texte",
};

export default async function ChapitrePage({ params, searchParams }: PageProps<"/c/[campaignId]/mj/chapitre/[chapterId]">) {
  const { campaignId, chapterId } = await params;
  const { session: sessionParam } = await searchParams;
  const { supabase } = await requireGm(campaignId);
  const ctx = await loadGmContext(supabase, campaignId, typeof sessionParam === "string" ? sessionParam : undefined);

  const [{ data: chapter }, sections, allBookEntities, { data: revelations }] = await Promise.all([
    supabase.from("chapters").select("id, position, part, title").eq("id", chapterId).eq("campaign_id", campaignId).maybeSingle(),
    loadBookSections(supabase, chapterId),
    loadBookEntities(supabase, campaignId),
    supabase.from("revelations").select("id, book_entity_id, book_section_id, revelation_recipients(user_id)").eq("campaign_id", campaignId),
  ]);
  if (!chapter) notFound();
  const bookEntities = allBookEntities.filter((e) => e.first_chapter_id === chapterId);
  const chapterOrigin = defaultOrigin([chapter], chapter.id);

  const total = ctx.players.length;
  const knownBy = (match: (r: { book_entity_id: string | null; book_section_id: string | null }) => boolean) => {
    const users = new Set<string>();
    for (const r of revelations ?? []) {
      if (match(r)) for (const rr of (r.revelation_recipients as { user_id: string }[]) ?? []) users.add(rr.user_id);
    }
    return users.size;
  };
  const badge = (n: number) =>
    n === 0 ? (
      <span className="rounded-lg bg-wash px-2 py-1 text-xs font-semibold text-muted">Non révélé</span>
    ) : n >= total ? (
      <span className="rounded-lg bg-sage-wash px-2 py-1 text-xs font-semibold text-sage">Révélé à tous</span>
    ) : (
      <span className="rounded-lg bg-amber-wash px-2 py-1 text-xs font-semibold text-amber">{n} joueur{n > 1 ? "s" : ""} sur {total}</span>
    );
  const common = {
    campaignId,
    sessionId: ctx.session?.id ?? null,
    players: ctx.players,
    presentIds: ctx.presentIds,
    entities: ctx.entities as TableEntity[],
  };

  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-6">
        <header className="flex flex-col gap-1">
          <Link href={`/c/${campaignId}/mj`} className="min-h-6 text-sm">‹ Espace MJ</Link>
          <span className="text-xs font-medium uppercase tracking-wide text-muted">
            Chapitre {chapter.position}{ctx.session ? ` · session ${ctx.session.number}` : ""}
          </span>
          <h1 className="font-serif text-3xl font-bold">{chapter.title}</h1>
        </header>

        {bookEntities.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold text-ink-soft">Personnages, lieux et objets du chapitre</h2>
            {bookEntities.map((e) => (
              <article key={e.id} className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold uppercase tracking-wide text-sage">{KIND_LABELS[e.kind as EntityKind].one}</span>
                    <Link href={`/c/${campaignId}/mj/fiche/${e.id}`} className="font-serif text-xl font-bold underline-offset-4 hover:underline">{e.name}</Link>
                    {e.description && <span className="text-sm text-ink-soft">{e.description}</span>}
                  </div>
                  {badge(knownBy((r) => r.book_entity_id === e.id))}
                </div>
                <InfoContext origin={e.origin || chapterOrigin} condition={e.reveal_condition} note={e.gm_note} />
                <RevealForm {...common} bookText={`${e.name}. ${e.description}`.trim()} bookEntityId={e.id} suggestedKind={e.kind as EntityKind} />
              </article>
            ))}
          </section>
        )}

        <section className="flex flex-col gap-3">
          <h2 className="font-semibold text-ink-soft">Sections du livre</h2>
          {sections.map((s) => (
            <article key={s.id} className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-amber">
                    {SECTION_LABELS[s.kind] ?? s.kind}{s.page ? ` · p. ${s.page}` : ""}
                  </span>
                  <span className="font-semibold">{s.title}</span>
                </div>
                {badge(knownBy((r) => r.book_section_id === s.id))}
              </div>
              {s.body && (
                <details>
                  <summary className="min-h-10 cursor-pointer text-sm text-ink-soft">Lire le texte du livre</summary>
                  <p className="whitespace-pre-wrap font-read pt-2">{s.body}</p>
                </details>
              )}
              <InfoContext origin={s.origin || `${chapterOrigin}${s.page ? ` · p. ${s.page}` : ""}`} condition={s.reveal_condition} note={s.gm_note} />
              <ContextForm
                action={saveSectionContext.bind(null, campaignId, s.id)}
                idPrefix={`s-${s.id}`}
                origin={s.origin}
                condition={s.reveal_condition}
                note={s.gm_note}
              />
              <RevealForm {...common} bookText={s.body || s.title} bookSectionId={s.id} />
            </article>
          ))}
          {sections.length === 0 && bookEntities.length === 0 && (
            <p className="text-ink-soft">Ce chapitre n&apos;a pas encore de contenu du livre. Il sera rempli par l&apos;import de la campagne.</p>
          )}
        </section>
      </main>
      <CampaignNav campaignId={campaignId} current="/mj" />
    </div>
  );
}
