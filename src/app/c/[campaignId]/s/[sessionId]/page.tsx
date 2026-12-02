import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { NoteBody } from "@/components/NoteBody";
import { NoteEditor } from "@/components/NoteEditor";
import type { Note, TableEntity } from "@/lib/types";
import { CampaignNav } from "@/components/CampaignNav";
import { saveNote } from "../../actions";

export default async function SessionPage({ params }: PageProps<"/c/[campaignId]/s/[sessionId]">) {
  const { campaignId, sessionId } = await params;
  const { supabase, user } = await requireUser();

  const [{ data: session }, { data: notes }, { data: entities }, { data: members }, { data: given }] = await Promise.all([
    supabase.from("sessions").select("id, number, played_on, title").eq("id", sessionId).eq("campaign_id", campaignId).maybeSingle(),
    // RLS : mes notes, les notes partagées des autres, et tout pour le MJ.
    supabase.from("notes").select("id, author_id, visibility, body, created_at").eq("session_id", sessionId).order("created_at"),
    supabase.from("table_entities").select("id, kind, name, aliases").eq("campaign_id", campaignId),
    supabase.from("campaign_members").select("user_id, role, character_name").eq("campaign_id", campaignId),
    // Ce que le MJ m'a révélé pendant cette session (la vue ne montre à
    // chacun que ses propres révélations, jamais le livre).
    supabase.from("player_revelations").select("id, text, table_entity_id").eq("session_id", sessionId).order("created_at"),
  ]);
  if (!session) notFound();

  const authorName = (id: string) => {
    if (id === user.id) return "Toi";
    const m = (members ?? []).find((x) => x.user_id === id);
    return m?.role === "gm" ? "MJ" : (m?.character_name ?? "Un joueur");
  };
  const all = (notes ?? []) as Note[];
  const mine = all.filter((n) => n.author_id === user.id);
  const others = all.filter((n) => n.author_id !== user.id);

  return (
    <div className="flex flex-1 flex-col">
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-8">
      <header className="flex flex-col gap-1">
        <Link href={`/c/${campaignId}`} className="min-h-6 text-sm">‹ Campagne</Link>
        <h1 className="font-serif text-3xl font-bold">Session {session.number}</h1>
        {session.title && <p className="text-ink-soft">{session.title}</p>}
      </header>

      {(given ?? []).length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Révélé par le MJ</h2>
          {(given ?? []).map((r) => {
            const entity = (entities ?? []).find((e) => e.id === r.table_entity_id);
            return (
              <article key={r.id} className="flex flex-col gap-1 rounded-xl border border-sage-line bg-sage-wash p-4">
                <p className="font-read">{r.text}</p>
                {entity && (
                  <Link href={`/c/${campaignId}/carnets/${entity.id}`} className="self-start text-sm font-semibold underline">
                    Fiche : {entity.name}
                  </Link>
                )}
              </article>
            );
          })}
        </section>
      )}

      <NoteEditor entities={(entities ?? []) as TableEntity[]} action={saveNote.bind(null, campaignId, sessionId)} />

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Mes notes</h2>
        {mine.length === 0 && <p className="text-sm text-muted">Rien encore pour cette session.</p>}
        {mine.map((n) => (
          <article key={n.id} className="flex flex-col gap-2 rounded-xl border border-line bg-card p-4">
            <NoteBody text={n.body} />
            <span className="text-xs text-muted">{n.visibility === "private" ? "Privé" : "Partagé au groupe"}</span>
          </article>
        ))}
      </section>

      {others.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Notes partagées par la table</h2>
          {others.map((n) => (
            <article key={n.id} className="flex flex-col gap-2 rounded-xl border border-line bg-card p-4">
              <NoteBody text={n.body} />
              <span className="text-xs text-muted">
                {authorName(n.author_id)}
                {n.visibility === "private" ? " · privé (visible car tu es MJ)" : ""}
              </span>
            </article>
          ))}
        </section>
      )}
    </main>
    <CampaignNav campaignId={campaignId} current="" />
    </div>
  );
}
