import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignNav } from "@/components/CampaignNav";
import { ContextForm } from "@/components/ContextForm";
import { InfoContext, StatusBadge, type RevealStatus } from "@/components/carnets";
import { KindIcon } from "@/components/icons";
import { RevealForm } from "@/components/RevealForm";
import { KIND_LABELS } from "@/lib/labels";
import { defaultOrigin, loadBookEntities, loadGmContext, playerLabel, requireGm } from "@/lib/gm";
import type { TableEntity } from "@/lib/types";
import { saveEntityContext } from "../../actions";

// Fiche du livre, côté MJ : d'où vient l'information, à quelles conditions
// la donner, ce que la table en sait déjà, et le bouton pour la révéler.
export default async function FicheLivrePage({ params, searchParams }: PageProps<"/c/[campaignId]/mj/fiche/[bookEntityId]">) {
  const { campaignId, bookEntityId } = await params;
  const { session: sessionParam } = await searchParams;
  const { supabase } = await requireGm(campaignId);
  const [ctx, [entity], { data: chapters }, { data: aliases }, { data: links }, { data: revelations }] = await Promise.all([
    loadGmContext(supabase, campaignId, typeof sessionParam === "string" ? sessionParam : undefined),
    loadBookEntities(supabase, campaignId, bookEntityId),
    supabase.from("chapters").select("id, position, title").eq("campaign_id", campaignId),
    supabase.from("book_entity_aliases").select("alias").eq("entity_id", bookEntityId),
    supabase.from("table_entity_links").select("*").eq("book_entity_id", bookEntityId),
    supabase
      .from("revelations")
      .select("id, text, mode, session_id, book_entity_id, table_entity_id, revelation_recipients(user_id)")
      .eq("campaign_id", campaignId)
      .order("created_at"),
  ]);
  if (!entity) notFound();

  const tableEntities = ctx.entities as TableEntity[];
  const link = ((links ?? []) as { table_entity_id: string; hidden?: boolean }[])[0];
  const tableEntity = link ? tableEntities.find((t) => t.id === link.table_entity_id) : undefined;
  const status: RevealStatus = !tableEntity
    ? { state: "hidden" }
    : link.hidden || tableEntity.name !== entity.name
      ? { state: "own_words", as: tableEntity.name }
      : { state: "known", as: tableEntity.name };
  const given = (revelations ?? []).filter(
    (r) => r.book_entity_id === entity.id || (tableEntity && r.table_entity_id === tableEntity.id),
  );
  const chapter = (chapters ?? []).find((c) => c.id === entity.first_chapter_id);
  const who = (ids: { user_id: string }[]) =>
    ids
      .map((r) => {
        const i = ctx.players.findIndex((p) => p.user_id === r.user_id);
        return i >= 0 ? playerLabel(ctx.players[i], i) : null;
      })
      .filter(Boolean)
      .join(", ");

  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-6">
        <header className="flex flex-col gap-2">
          <Link href={`/c/${campaignId}/carnets?type=${entity.kind}&vue=mj`} className="min-h-6 text-sm">
            ‹ {KIND_LABELS[entity.kind].many}, vue MJ
          </Link>
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-night">
            <KindIcon kind={entity.kind} className="h-4 w-4" /> {KIND_LABELS[entity.kind].one} · fiche du livre
          </span>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-serif text-3xl">{entity.name}</h1>
            <StatusBadge status={status} />
          </div>
          {(aliases ?? []).length > 0 && (
            <p className="text-sm text-muted">Aussi appelé : {(aliases ?? []).map((a) => a.alias).join(", ")}</p>
          )}
          {entity.description && <p className="font-read text-ink-soft">{entity.description}</p>}
        </header>

        <section className="flex flex-col gap-3">
          <InfoContext
            origin={entity.origin || defaultOrigin(chapters ?? [], entity.first_chapter_id)}
            condition={entity.reveal_condition}
            note={entity.gm_note}
          />
          {chapter && (
            <Link href={`/c/${campaignId}/mj/chapitre/${chapter.id}`} className="min-h-6 self-start text-sm underline">
              Ouvrir le chapitre {chapter.position} dans le livre
            </Link>
          )}
          <ContextForm
            action={saveEntityContext.bind(null, campaignId, entity.id)}
            idPrefix="fiche"
            description={entity.description}
            origin={entity.origin}
            condition={entity.reveal_condition}
            note={entity.gm_note}
          />
        </section>

        <section className="flex flex-col gap-3">
          <h2>Ce que la table en sait</h2>
          {tableEntity ? (
            <p className="text-sm text-ink-soft">
              Dans les carnets des joueurs, cette fiche s&apos;appelle{" "}
              <Link href={`/c/${campaignId}/carnets/${tableEntity.id}`} className="font-semibold underline">{tableEntity.name}</Link>.
            </p>
          ) : (
            <p className="text-sm text-ink-soft">
              Les joueurs voient pour l&apos;instant « {KIND_LABELS[entity.kind].one.toLowerCase()} inconnu » à la place de cette fiche.
            </p>
          )}
          {given.map((r) => (
            <div key={r.id} className="flex flex-col gap-1 rounded-xl border border-sage-line bg-sage-wash p-4">
              <p className="font-read">{r.text}</p>
              <span className="text-xs font-medium text-sage">
                {r.mode === "own_words" ? "Avec tes mots" : "Texte du livre"}
                {who(r.revelation_recipients as { user_id: string }[]) ? ` · à ${who(r.revelation_recipients as { user_id: string }[])}` : ""}
              </span>
            </div>
          ))}
          <RevealForm
            campaignId={campaignId}
            sessionId={ctx.session?.id ?? null}
            players={ctx.players}
            presentIds={ctx.presentIds}
            entities={tableEntities}
            bookText={`${entity.name}. ${entity.description}`.trim()}
            bookEntityId={entity.id}
            suggestedKind={entity.kind}
            defaultEntityId={tableEntity?.id}
            label={tableEntity ? "Révéler autre chose sur cette fiche…" : "Révéler cette fiche…"}
          />
        </section>
      </main>
      <CampaignNav campaignId={campaignId} current="/mj" />
    </div>
  );
}
