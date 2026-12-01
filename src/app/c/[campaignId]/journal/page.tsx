import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { CampaignNav } from "@/components/CampaignNav";
import type { Session } from "@/lib/types";

interface Chapter {
  id: string;
  position: number;
  part: string | null;
  title: string;
}

export default async function JournalPage({ params }: PageProps<"/c/[campaignId]/journal">) {
  const { campaignId } = await params;
  const { supabase } = await requireUser();

  // Un joueur ne reçoit que les chapitres déjà joués (règle RLS).
  const [{ data: chapters }, { data: sessions }, { data: links }, { count: openPoints }] = await Promise.all([
    supabase.from("chapters").select("id, position, part, title").eq("campaign_id", campaignId).order("position"),
    supabase.from("sessions").select("id, number, played_on, title").eq("campaign_id", campaignId).order("number"),
    supabase.from("session_chapters").select("session_id, chapter_id"),
    supabase.from("interest_points").select("id", { count: "exact", head: true }).eq("campaign_id", campaignId).is("resolved_at", null),
  ]);

  const allSessions = (sessions ?? []) as Session[];
  const allLinks = links ?? [];
  const playedChapters = ((chapters ?? []) as Chapter[]).filter((c) => allLinks.some((l) => l.chapter_id === c.id));
  const linked = new Set(allLinks.map((l) => l.session_id));
  const unlinked = allSessions.filter((s) => !linked.has(s.id));
  const lastChapterId = allLinks.find((l) => l.session_id === allSessions.at(-1)?.id)?.chapter_id;

  const sessionCard = (s: Session, chapterCount: number) => (
    <Link key={s.id} href={`/c/${campaignId}/s/${s.id}`} className="flex flex-col gap-1 rounded-xl border border-[#E6D8BF] bg-white px-3 py-2">
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">Session {s.number}{s.title ? ` · ${s.title}` : ""}</span>
        {chapterCount > 1 && <span className="rounded-full bg-[#EFE4D0] px-2 text-xs font-semibold">{chapterCount} chapitres</span>}
      </span>
      {s.played_on && (
        <span className="text-sm text-[#6E5A50]">
          {new Date(s.played_on).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
        </span>
      )}
    </Link>
  );
  const chapterCountOf = (sessionId: string) => allLinks.filter((l) => l.session_id === sessionId).length;

  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-6">
        <h1 className="font-serif text-3xl font-bold">Journal d&apos;aventure</h1>

        {(openPoints ?? 0) > 0 && (
          <Link href={`/c/${campaignId}/interet`} className="flex flex-col rounded-xl border border-[#D9CBE6] bg-[#F3EEF8] p-4">
            <span className="font-semibold text-[#6A3F8F]">{openPoints} point{openPoints === 1 ? "" : "s"} d&apos;intérêt en suspens</span>
          </Link>
        )}

        {playedChapters.map((c) => {
          const current = c.id === lastChapterId;
          const chapterSessions = allSessions.filter((s) => allLinks.some((l) => l.session_id === s.id && l.chapter_id === c.id));
          return (
            <section key={c.id} className="flex flex-col gap-2">
              {c.part && <span className="text-sm font-semibold text-[#6E5A50]">{c.part}</span>}
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-serif text-lg font-semibold">Ch. {c.position} · {c.title}</h2>
                {current && <span className="text-sm font-semibold text-accent">en cours</span>}
              </div>
              <div className={`flex flex-col gap-2 border-l-2 pl-3 ${current ? "border-accent" : "border-[#D9C9AE]"}`}>
                {chapterSessions.map((s) => sessionCard(s, chapterCountOf(s.id)))}
              </div>
            </section>
          );
        })}

        {unlinked.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="font-serif text-lg font-semibold">Sessions hors chapitre</h2>
            <div className="flex flex-col gap-2 border-l-2 border-[#D9C9AE] pl-3">{unlinked.map((s) => sessionCard(s, 0))}</div>
          </section>
        )}

        {allSessions.length === 0 && <p className="text-[#4A3A33]">Le journal se remplira au fil des sessions.</p>}
      </main>
      <CampaignNav campaignId={campaignId} current="/journal" />
    </div>
  );
}
