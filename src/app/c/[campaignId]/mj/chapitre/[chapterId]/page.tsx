import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignNav } from "@/components/CampaignNav";
import { RevealForm } from "@/components/RevealForm";
import { KIND_LABELS } from "@/lib/labels";
import { defaultOrigin, loadBookEntities, loadBookSections, loadGmContext, makeRevealStatus, requireGm } from "@/lib/gm";
import { InfoContext, StatusBadge } from "@/components/carnets";
import { KindIcon } from "@/components/icons";
import { ContextForm } from "@/components/ContextForm";
import { saveSectionContext } from "../../actions";
import type { EntityKind, TableEntity } from "@/lib/types";

const CHAPTER_ORDER: EntityKind[] = ["location", "npc", "faction", "creature", "item"];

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
  const { session: sessionParam, genre: genreParam } = await searchParams;
  const genre = typeof genreParam === "string" && genreParam in SECTION_LABELS ? genreParam : undefined;
  const { supabase } = await requireGm(campaignId);
  const ctx = await loadGmContext(supabase, campaignId, typeof sessionParam === "string" ? sessionParam : undefined);

  const [{ data: chapter }, sections, allBookEntities, { data: revelations }, { data: links }] = await Promise.all([
    supabase.from("chapters").select("id, position, part, title").eq("id", chapterId).eq("campaign_id", campaignId).maybeSingle(),
    loadBookSections(supabase, chapterId),
    loadBookEntities(supabase, campaignId),
    supabase.from("revelations").select("id, book_entity_id, book_section_id, table_entity_id, revelation_recipients(user_id)").eq("campaign_id", campaignId),
    supabase.from("table_entity_links").select("*"),
  ]);
  if (!chapter) notFound();
  const bookEntities = allBookEntities.filter((e) => e.first_chapter_id === chapterId);
  const chapterOrigin = defaultOrigin([chapter], chapter.id);
  // Fiches triées par type : lieux, personnages, factions, bestiaire, objets.
  const groups = CHAPTER_ORDER.map((kind) => ({ kind, items: bookEntities.filter((e) => e.kind === kind) })).filter((g) => g.items.length > 0);
  const status = makeRevealStatus(ctx.entities, links ?? [], revelations ?? []);
  const shownSections = genre ? sections.filter((x) => x.kind === genre) : sections;

  const total = ctx.players.length;
  const knownBy = (match: (r: { book_entity_id: string | null; book_section_id: string | null; table_entity_id: string | null }) => boolean) => {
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
          <nav aria-label="Aller à" className="flex flex-wrap gap-2 text-sm">
            {groups.map((g) => (
              <a key={g.kind} href={`#fiches-${g.kind}`} className="flex min-h-10 items-center gap-2 rounded-lg border border-line bg-card px-3 font-semibold">
                <KindIcon kind={g.kind} className="h-4 w-4" /> {KIND_LABELS[g.kind].many} · {g.items.length}
              </a>
            ))}
            <a href="#sections" className="flex min-h-10 items-center rounded-lg border border-line bg-card px-3 font-semibold">Sections du livre · {sections.length}</a>
          </nav>
        )}

        {groups.map((g) => (
          <section key={g.kind} id={`fiches-${g.kind}`} className="flex scroll-mt-20 flex-col gap-3">
            <h2 className="flex items-center gap-2"><KindIcon kind={g.kind} /> {KIND_LABELS[g.kind].many}</h2>
            {g.items.map((e) => {
              const st = status(e);
              return (
                <article key={e.id} className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-col gap-1">
                      <Link href={`/c/${campaignId}/mj/fiche/${e.id}`} className="font-serif text-xl font-bold underline-offset-4 hover:underline">{e.name}</Link>
                      {e.description && <span className="text-sm text-ink-soft">{e.description}</span>}
                    </div>
                    <span className="flex flex-wrap gap-2">
                      {st.state === "own_words" && <StatusBadge status={st} />}
                      {badge(knownBy((r) => r.book_entity_id === e.id || (st.state !== "hidden" && r.table_entity_id === st.tableEntityId)))}
                    </span>
                  </div>
                  <InfoContext origin={e.origin || chapterOrigin} condition={e.reveal_condition} note={e.gm_note} />
                  <RevealForm
                    {...common}
                    bookText={`${e.name}. ${e.description}`.trim()}
                    bookEntityId={e.id}
                    suggestedKind={e.kind}
                    defaultEntityId={st.state === "hidden" ? undefined : st.tableEntityId}
                  />
                </article>
              );
            })}
          </section>
        ))}

        <section id="sections" className="flex scroll-mt-20 flex-col gap-3">
          <h2>Sections du livre</h2>
          <nav aria-label="Filtrer les sections" className="flex flex-wrap gap-2 text-sm">
            {[["", "Tout"], ...Object.entries(SECTION_LABELS).filter(([k]) => sections.some((x) => x.kind === k))].map(([k, label]) => (
              <Link
                key={k}
                href={`/c/${campaignId}/mj/chapitre/${chapterId}?${new URLSearchParams({ ...(ctx.session ? { session: ctx.session.id } : {}), ...(k ? { genre: k } : {}) })}#sections`}
                aria-current={(genre ?? "") === k ? "page" : undefined}
                className={`flex min-h-10 items-center rounded-lg px-3 font-semibold ${(genre ?? "") === k ? "bg-night text-white" : "border border-line bg-card"}`}
              >
                {label}{k ? ` · ${sections.filter((x) => x.kind === k).length}` : ""}
              </Link>
            ))}
          </nav>
          {shownSections.map((s) => (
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
