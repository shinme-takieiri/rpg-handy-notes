import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { CampaignNav } from "@/components/CampaignNav";
import { NoteBody } from "@/components/NoteBody";
import { InterestList, type InterestPoint } from "@/components/InterestList";
import { KIND_LABELS, INTEREST_LABELS } from "@/lib/labels";
import type { TableEntity } from "@/lib/types";
import { addAlias, addFact, addInterestPoint } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";

interface GmText {
  id: string;
  text: string;
  mode: "book" | "own_words";
  session_id: string | null;
}

const field = "min-h-11 rounded-xl border border-[#D9C9AE] bg-white px-3";
const button = "min-h-11 rounded-xl bg-accent px-4 font-semibold text-white";

export default async function FichePage({ params }: PageProps<"/c/[campaignId]/carnets/[entityId]">) {
  const { campaignId, entityId } = await params;
  const { supabase, user } = await requireUser();

  const [{ data: entity }, { data: membership }, { data: sessions }] = await Promise.all([
    supabase.from("table_entities").select("id, kind, name, aliases").eq("id", entityId).eq("campaign_id", campaignId).maybeSingle(),
    supabase.from("campaign_members").select("role").eq("campaign_id", campaignId).eq("user_id", user.id).maybeSingle(),
    supabase.from("sessions").select("id, number").eq("campaign_id", campaignId),
  ]);
  if (!entity || !membership) notFound();
  const e = entity as TableEntity;
  const isGm = membership.role === "gm";
  const sessionNumber = (id: string | null) => (sessions ?? []).find((s) => s.id === id)?.number;

  // « Donné par le MJ » : un joueur ne lit que ses révélations, via la vue
  // qui n'expose jamais le livre ; le MJ lit toutes les siennes.
  const gmQuery = isGm
    ? supabase.from("revelations").select("id, text, mode, session_id").eq("table_entity_id", entityId)
    : supabase.from("player_revelations").select("id, text, mode, session_id").eq("table_entity_id", entityId);

  const [{ data: given }, { data: facts }, { data: mentions }, { data: points }] = await Promise.all([
    gmQuery.order("created_at"),
    supabase.from("facts").select("id, text, visibility, author_id, session_id").eq("table_entity_id", entityId).order("created_at"),
    supabase.from("note_mentions").select("notes(id, body, visibility, author_id, session_id)").eq("table_entity_id", entityId),
    supabase
      .from("interest_points")
      .select("id, kind, text, resolved_at, visibility")
      .eq("table_entity_id", entityId)
      .order("created_at"),
  ]);

  const allFacts = facts ?? [];
  const impressions = allFacts.filter((f) => f.author_id === user.id && f.visibility === "private");
  const tableFacts = allFacts.filter((f) => !(f.author_id === user.id && f.visibility === "private"));
  const notes = (mentions ?? [])
    .map((m) => m.notes as unknown as { id: string; body: string; author_id: string; session_id: string | null } | null)
    .filter((n): n is NonNullable<typeof n> => n !== null);

  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-6">
        <header className="flex flex-col gap-2">
          <Link href={`/c/${campaignId}/carnets?type=${e.kind}`} className="min-h-6 text-sm">‹ {KIND_LABELS[e.kind].many}</Link>
          <span className="text-xs font-medium uppercase tracking-wide text-[#6E5A50]">{KIND_LABELS[e.kind].one}</span>
          <h1 className="font-serif text-3xl font-bold">{e.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {e.aliases.length > 0 && <span className="text-[#6E5A50]">Aussi noté :</span>}
            {e.aliases.map((a) => (
              <span key={a} className="rounded-md bg-[#EFE4D0] px-2 py-0.5">{a}</span>
            ))}
          </div>
          <form action={addAlias.bind(null, campaignId, entityId)} className="flex gap-2">
            <label htmlFor="alias" className="sr-only">Ajouter un autre nom</label>
            <input id="alias" name="alias" placeholder="Autre nom (ex. le moine)" className={`${field} flex-1`} />
            <SubmitButton className="min-h-11 rounded-xl border border-[#D9C9AE] bg-white px-3 text-sm">Ajouter</SubmitButton>
          </form>
        </header>

        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Donné par le MJ</h2>
          {((given ?? []) as GmText[]).map((r) => (
            <div key={r.id} className="flex flex-col gap-1 rounded-xl border border-[#C5D0BC] bg-[#E9EEE4] p-4">
              <p className="leading-relaxed">{r.text}</p>
              <span className="text-xs font-medium text-[#4F6247]">
                {sessionNumber(r.session_id) ? `Session ${sessionNumber(r.session_id)}` : "Révélé"}
                {isGm && r.mode === "own_words" ? " · avec tes mots" : ""}
              </span>
            </div>
          ))}
          {(given ?? []).length === 0 && <p className="text-sm text-[#6E5A50]">Le MJ n&apos;a encore rien donné sur cette fiche.</p>}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Écrit par la table</h2>
          <div className="flex flex-col divide-y divide-[#EFE4D0] rounded-xl border border-[#E6D8BF] bg-white">
            {tableFacts.map((f) => (
              <div key={f.id} className="flex flex-col gap-1 p-4">
                <p className="leading-relaxed">{f.text}</p>
                <span className="text-xs text-[#6E5A50]">
                  {f.author_id === user.id ? "Toi" : "La table"}
                  {sessionNumber(f.session_id) ? ` · session ${sessionNumber(f.session_id)}` : ""}
                </span>
              </div>
            ))}
            {notes.map((n) => (
              <div key={n.id} className="flex flex-col gap-1 p-4">
                <NoteBody text={n.body} />
                <span className="text-xs text-[#6E5A50]">
                  Note {n.author_id === user.id ? "de toi" : "de la table"}
                  {sessionNumber(n.session_id) ? ` · session ${sessionNumber(n.session_id)}` : ""}
                </span>
              </div>
            ))}
            {tableFacts.length === 0 && notes.length === 0 && <p className="p-4 text-sm text-[#6E5A50]">Rien d&apos;écrit pour l&apos;instant.</p>}
          </div>
          <form action={addFact.bind(null, campaignId, entityId)} className="flex flex-col gap-2">
            <label htmlFor="fact" className="text-sm font-medium">Ajouter ce que tu sais</label>
            <textarea id="fact" name="text" rows={2} required className="rounded-xl border border-[#D9C9AE] bg-white p-3" />
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="radio" name="visibility" value="group" defaultChecked className="h-5 w-5 accent-[#7A2E3A]" /> Pour le groupe
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="radio" name="visibility" value="private" className="h-5 w-5 accent-[#7A2E3A]" /> Mes impressions (privé)
              </label>
              <SubmitButton className={`${button} ml-auto`}>Ajouter</SubmitButton>
            </div>
          </form>
        </section>

        {impressions.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Mes impressions <span className="text-xs font-medium text-[#6E5A50]">· privé</span></h2>
            {impressions.map((f) => (
              <p key={f.id} className="rounded-xl border border-dashed border-[#D9C9AE] bg-white p-4 leading-relaxed text-[#4A3A33]">{f.text}</p>
            ))}
          </section>
        )}

        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Points d&apos;intérêt à résoudre</h2>
          <InterestList campaignId={campaignId} points={(points ?? []) as InterestPoint[]} />
          <form action={addInterestPoint.bind(null, campaignId)} className="flex flex-wrap gap-2">
            <input type="hidden" name="table_entity_id" value={entityId} />
            <label htmlFor="ip-kind" className="sr-only">Type</label>
            <select id="ip-kind" name="kind" className={field}>
              {Object.entries(INTEREST_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <label htmlFor="ip-text" className="sr-only">Point d&apos;intérêt</label>
            <input id="ip-text" name="text" required placeholder="Ex. Qui est « la reine » ?" className={`${field} min-w-0 flex-1`} />
            <SubmitButton className={button}>Ajouter</SubmitButton>
          </form>
        </section>
      </main>
      <CampaignNav campaignId={campaignId} current="/carnets" />
    </div>
  );
}
