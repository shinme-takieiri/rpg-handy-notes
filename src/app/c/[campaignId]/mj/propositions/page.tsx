import Link from "next/link";
import { CampaignNav } from "@/components/CampaignNav";
import { loadGmContext, playerLabel, requireGm } from "@/lib/gm";
import { decideProposal } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";

// Propositions préparées par le Claude du MJ que l'application a bloquées,
// parce qu'elles citent quelque chose que le joueur n'est pas censé savoir.
export default async function PropositionsPage({ params }: PageProps<"/c/[campaignId]/mj/propositions">) {
  const { campaignId } = await params;
  const { supabase } = await requireGm(campaignId);
  const ctx = await loadGmContext(supabase, campaignId);
  const { data: proposals } = await supabase
    .from("proposals")
    .select("id, recipient_id, kind, payload, block_reason, session_id, created_at")
    .eq("campaign_id", campaignId)
    .eq("status", "blocked")
    .order("created_at");

  const who = (id: string) => {
    const i = ctx.players.findIndex((p) => p.user_id === id);
    return i >= 0 ? playerLabel(ctx.players[i], i) : "un joueur";
  };

  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-6">
        <header className="flex flex-col gap-2">
          <Link href={`/c/${campaignId}/mj`} className="min-h-6 text-sm">‹ Espace MJ</Link>
          <h1 className="font-serif text-3xl font-bold">Propositions bloquées</h1>
          <p className="max-w-2xl leading-relaxed text-ink-soft">
            Elles citent quelque chose que le joueur n&apos;est pas censé savoir d&apos;après le registre. Elles attendent ta décision avant d&apos;arriver chez lui.
          </p>
        </header>

        {(proposals ?? []).map((p) => {
          const payload = p.payload as Record<string, unknown>;
          const title = String(payload.title ?? payload.name ?? payload.text ?? p.kind);
          const quote = payload.quote ? String(payload.quote) : null;
          return (
            <article key={p.id} className="flex flex-col gap-3 rounded-xl border border-amber-line bg-card p-4">
              <span className="self-start rounded-full bg-wash px-3 py-1 text-xs font-semibold">Pour {who(p.recipient_id)}</span>
              <p className="text-lg font-semibold">{title}</p>
              {quote && <p className="text-sm italic text-muted">Note du joueur : « {quote} »</p>}
              {p.block_reason && <p className="rounded-lg bg-amber-wash p-3 text-sm text-amber-deep">{p.block_reason}</p>}
              <div className="flex flex-wrap gap-2">
                <form action={decideProposal.bind(null, campaignId, p.id, "release")}>
                  <SubmitButton className="min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-white">Laisser passer</SubmitButton>
                </form>
                <form action={decideProposal.bind(null, campaignId, p.id, "keep_words")}>
                  <SubmitButton className="min-h-11 rounded-xl border border-line-strong bg-card px-4 text-sm">Garder ses mots, sans le livre</SubmitButton>
                </form>
                <form action={decideProposal.bind(null, campaignId, p.id, "drop")}>
                  <SubmitButton className="min-h-11 rounded-xl border border-line-strong bg-card px-4 text-sm text-ink-soft">Supprimer</SubmitButton>
                </form>
                <Link href={`/c/${campaignId}/mj`} className="flex min-h-11 items-center rounded-xl px-2 text-sm font-semibold underline">
                  Révéler avec mes mots…
                </Link>
              </div>
            </article>
          );
        })}
        {(proposals ?? []).length === 0 && <p className="text-ink-soft">Rien à vérifier pour l&apos;instant.</p>}
      </main>
      <CampaignNav campaignId={campaignId} current="/mj" />
    </div>
  );
}
