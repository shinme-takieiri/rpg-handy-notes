import Image from "next/image";
import { requireUser } from "@/lib/auth";
import { CampaignNav } from "@/components/CampaignNav";
import {
  EntityCard,
  GmEntityCard,
  KindTabs,
  SectionTitle,
  UnknownCard,
  ViewSwitch,
  type CarnetView,
  type RevealStatus,
} from "@/components/carnets";
import { KIND_LABELS, KIND_ORDER } from "@/lib/labels";
import { defaultOrigin, loadBookEntities } from "@/lib/gm";
import type { EntityKind, TableEntity } from "@/lib/types";

export default async function CarnetsPage({ params, searchParams }: PageProps<"/c/[campaignId]/carnets">) {
  const { campaignId } = await params;
  const { type, vue } = await searchParams;
  const { supabase, user } = await requireUser();

  const [{ data }, { data: membership }, { data: unknownRows }] = await Promise.all([
    supabase.from("table_entities").select("id, kind, name, aliases").eq("campaign_id", campaignId).order("name"),
    supabase.from("campaign_members").select("role").eq("campaign_id", campaignId).eq("user_id", user.id).maybeSingle(),
    // Nombre de fiches du livre encore inconnues, par type : des nombres seulement.
    supabase.rpc("unknown_entity_counts", { p_campaign: campaignId }),
  ]);
  const entities = (data ?? []) as TableEntity[];
  const isGm = membership?.role === "gm";
  const current: EntityKind = KIND_ORDER.includes(type as EntityKind) ? (type as EntityKind) : "npc";
  const view: CarnetView = isGm && vue !== "joueurs" ? "mj" : "joueurs";

  const unknown = new Map<EntityKind, number>(
    ((unknownRows ?? []) as { kind: EntityKind; unknown: number }[]).map((r) => [r.kind, Number(r.unknown)]),
  );
  const counts = Object.fromEntries(
    KIND_ORDER.map((k) => [k, { known: entities.filter((e) => e.kind === k).length, unknown: unknown.get(k) ?? 0 }]),
  );
  const shown = entities.filter((e) => e.kind === current);
  const unknownHere = unknown.get(current) ?? 0;

  return (
    <div className="flex flex-1 flex-col">
      <KindTabs campaignId={campaignId} current={current} counts={counts} view={isGm ? view : undefined} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-3xl">{KIND_LABELS[current].many}</h1>
          {isGm && <ViewSwitch campaignId={campaignId} kind={current} view={view} />}
        </header>

        {view === "mj" ? (
          <GmView campaignId={campaignId} kind={current} tableEntities={entities} />
        ) : (
          <>
            {isGm && (
              <p className="rounded-xl bg-wash p-3 text-sm text-ink-soft">
                Tu vois ici exactement ce que voient tes joueurs : aucun nom du livre tant qu&apos;il n&apos;est pas révélé.
              </p>
            )}
            <section className="flex flex-col gap-3">
              <SectionTitle hint={`${shown.length} fiche${shown.length > 1 ? "s" : ""}`}>Connus de la table</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                {shown.map((e) => (
                  <EntityCard key={e.id} href={`/c/${campaignId}/carnets/${e.id}`} kind={e.kind} name={e.name} aliases={e.aliases} />
                ))}
              </div>
              {shown.length === 0 && (
                <p className="text-ink-soft">
                  Rien ici pour l&apos;instant. Une fiche se crée quand quelqu&apos;un écrit @nom, #lieu ou &amp;faction dans une note,
                  ou quand le MJ révèle une information.
                </p>
              )}
            </section>
            {unknownHere > 0 && (
              <Image src="/theme/separateur-clef.webp" alt="" width={900} height={61} className="mx-auto w-full max-w-md opacity-90" />
            )}
            {unknownHere > 0 && (
              <section className="flex flex-col gap-3">
                <SectionTitle hint={`${unknownHere} à découvrir`}>Encore inconnus</SectionTitle>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                  {Array.from({ length: unknownHere }, (_, i) => (
                    <UnknownCard key={i} kind={current} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
      <CampaignNav campaignId={campaignId} current="/carnets" />
    </div>
  );
}

// Vue MJ : toutes les fiches du livre avec leur vrai nom, d'où vient
// l'information, à quelles conditions la donner, et ce que la table en sait.
async function GmView({ campaignId, kind, tableEntities }: { campaignId: string; kind: EntityKind; tableEntities: TableEntity[] }) {
  const { supabase } = await requireUser();
  const [book, { data: chapters }, { data: links }] = await Promise.all([
    loadBookEntities(supabase, campaignId),
    supabase.from("chapters").select("id, position, title").eq("campaign_id", campaignId),
    supabase.from("table_entity_links").select("*"),
  ]);
  const byId = new Map(tableEntities.map((t) => [t.id, t]));
  const status = (bookEntityId: string, bookName: string): RevealStatus => {
    const link = ((links ?? []) as { table_entity_id: string; book_entity_id: string; hidden?: boolean }[]).find(
      (l) => l.book_entity_id === bookEntityId && byId.has(l.table_entity_id),
    );
    if (!link) return { state: "hidden" };
    const as = byId.get(link.table_entity_id)!.name;
    return link.hidden || as !== bookName ? { state: "own_words", as } : { state: "known", as };
  };
  const linked = new Set((links ?? []).map((l: { table_entity_id: string }) => l.table_entity_id));
  const list = book.filter((e) => e.kind === kind);
  const tableOnly = tableEntities.filter((t) => t.kind === kind && !linked.has(t.id));

  return (
    <>
      <p className="rounded-xl bg-night-wash p-3 text-sm text-night">
        Vue réservée au MJ : vrais noms, origine de chaque information et conditions pour la donner. Ouvre une fiche pour la
        révéler ou corriger ces détails.
      </p>
      <section className="flex flex-col gap-3">
        <SectionTitle hint={`${list.length} fiche${list.length > 1 ? "s" : ""}`}>Fiches du livre</SectionTitle>
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((e) => (
            <GmEntityCard
              key={e.id}
              href={`/c/${campaignId}/mj/fiche/${e.id}`}
              kind={e.kind}
              name={e.name}
              description={e.description}
              origin={e.origin || defaultOrigin(chapters ?? [], e.first_chapter_id)}
              condition={e.reveal_condition}
              status={status(e.id, e.name)}
            />
          ))}
        </div>
        {list.length === 0 && <p className="text-ink-soft">Le livre ne contient aucune fiche de ce type.</p>}
      </section>
      {tableOnly.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle hint="hors du livre">Créées par la table</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {tableOnly.map((e) => (
              <EntityCard key={e.id} href={`/c/${campaignId}/carnets/${e.id}`} kind={e.kind} name={e.name} aliases={e.aliases} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
