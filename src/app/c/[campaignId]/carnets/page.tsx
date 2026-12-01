import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { CampaignNav } from "@/components/CampaignNav";
import { KIND_LABELS } from "@/lib/labels";
import type { EntityKind, TableEntity } from "@/lib/types";

const ORDER: EntityKind[] = ["npc", "location", "creature", "faction", "item"];

export default async function CarnetsPage({ params, searchParams }: PageProps<"/c/[campaignId]/carnets">) {
  const { campaignId } = await params;
  const { type } = await searchParams;
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("table_entities")
    .select("id, kind, name, aliases")
    .eq("campaign_id", campaignId)
    .order("name");
  const entities = (data ?? []) as TableEntity[];
  const current: EntityKind = ORDER.includes(type as EntityKind) ? (type as EntityKind) : "npc";
  const shown = entities.filter((e) => e.kind === current);

  return (
    <div className="flex flex-1 flex-col">
      <nav aria-label="Carnets" className="flex gap-2 overflow-x-auto border-b border-[#E4DED3] px-5 py-3">
        {ORDER.map((k) => {
          const count = entities.filter((e) => e.kind === k).length;
          return (
            <Link
              key={k}
              href={`/c/${campaignId}/carnets?type=${k}`}
              aria-current={k === current ? "page" : undefined}
              className={`flex min-h-10 flex-none items-center rounded-full px-4 text-sm ${
                k === current ? "bg-[#1F1B16] font-semibold text-white" : "bg-[#EDE8DF]"
              }`}
            >
              {KIND_LABELS[k].many} · {count}
            </Link>
          );
        })}
      </nav>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-2 px-5 py-6">
        {shown.map((e) => (
          <Link
            key={e.id}
            href={`/c/${campaignId}/carnets/${e.id}`}
            className="flex min-h-14 flex-col justify-center rounded-xl border border-[#E4DED3] bg-white px-4 py-2"
          >
            <span className="font-semibold">{e.name}</span>
            {e.aliases.length > 0 && <span className="text-sm text-[#6B6257]">aussi : {e.aliases.join(", ")}</span>}
          </Link>
        ))}
        {shown.length === 0 && (
          <p className="text-[#4A4238]">
            Rien ici pour l&apos;instant. Les fiches se créent quand quelqu&apos;un écrit @nom ou #lieu dans une note.
          </p>
        )}
      </main>
      <CampaignNav campaignId={campaignId} current="/carnets" />
    </div>
  );
}
