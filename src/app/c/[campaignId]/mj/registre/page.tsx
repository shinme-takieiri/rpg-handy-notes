import Link from "next/link";
import { CampaignNav } from "@/components/CampaignNav";
import { loadGmContext, playerLabel, requireGm } from "@/lib/gm";

// Registre : chaque information révélée, et pour chaque joueur s'il l'a
// reçue (et à quelle session), ou s'il l'a manquée parce qu'il était absent.
export default async function RegistrePage({ params }: PageProps<"/c/[campaignId]/mj/registre">) {
  const { campaignId } = await params;
  const { supabase } = await requireGm(campaignId);
  const ctx = await loadGmContext(supabase, campaignId);

  const [{ data: revelations }, { data: attendance }] = await Promise.all([
    supabase
      .from("revelations")
      .select("id, text, mode, session_id, created_at, table_entities(name), revelation_recipients(user_id)")
      .eq("campaign_id", campaignId)
      .order("created_at", { ascending: false }),
    supabase.from("session_attendance").select("session_id, user_id, present"),
  ]);

  const numberOf = (id: string | null) => ctx.sessions.find((s) => s.id === id)?.number;
  const wasAbsent = (sessionId: string | null, userId: string) =>
    (attendance ?? []).some((a) => a.session_id === sessionId && a.user_id === userId && !a.present);

  let missed = 0;
  const rows = (revelations ?? []).map((r) => {
    const recipients = new Set(((r.revelation_recipients as { user_id: string }[]) ?? []).map((x) => x.user_id));
    const cells = ctx.players.map((p) => {
      if (recipients.has(p.user_id)) return { state: "known" as const };
      if (wasAbsent(r.session_id, p.user_id)) {
        missed++;
        return { state: "absent" as const };
      }
      return { state: "unknown" as const };
    });
    const entity = r.table_entities as unknown as { name: string } | null;
    return { ...r, cells, entityName: entity?.name };
  });

  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-6">
        <header className="flex flex-col gap-1">
          <Link href={`/c/${campaignId}/mj`} className="min-h-6 text-sm">‹ Espace MJ</Link>
          <h1 className="font-serif text-3xl font-bold">Registre : qui sait quoi</h1>
        </header>

        {missed > 0 && (
          <p className="rounded-xl bg-[#F6E6D6] p-4 text-sm leading-relaxed text-[#5A3210]">
            {missed} information{missed > 1 ? "s" : ""} n&apos;{missed > 1 ? "ont" : "a"} pas atteint un joueur absent ce jour-là. Tu peux la lui révéler depuis l&apos;espace MJ.
          </p>
        )}

        <div className="overflow-x-auto rounded-xl border border-[#E6D8BF] bg-white">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-[#6E5A50]">
                <th scope="col" className="p-3 text-left font-medium">Information</th>
                {ctx.players.map((p, i) => (
                  <th key={p.user_id} scope="col" className="p-3 text-center font-medium">{playerLabel(p, i)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[#EFE4D0] align-top">
                  <th scope="row" className="max-w-md p-3 text-left font-normal">
                    {r.entityName && <span className="block text-xs font-semibold text-[#4F6247]">{r.entityName}</span>}
                    <span className="line-clamp-3">{r.text}</span>
                    <span className="block text-xs text-[#6E5A50]">
                      {numberOf(r.session_id) ? `Session ${numberOf(r.session_id)}` : "Hors session"}
                      {r.mode === "own_words" ? " · avec tes mots" : " · texte du livre"}
                    </span>
                  </th>
                  {r.cells.map((c, i) => (
                    <td key={i} className="p-3 text-center font-semibold">
                      {c.state === "known" ? (
                        <span className="text-[#4F6247]">{numberOf(r.session_id) ? `S${numberOf(r.session_id)}` : "oui"}</span>
                      ) : c.state === "absent" ? (
                        <span className="text-[#8A4B12]">absent</span>
                      ) : (
                        <span className="text-[#6E5A50]" aria-label="pas révélé">·</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={ctx.players.length + 1} className="p-4 text-[#6E5A50]">Aucune révélation pour l&apos;instant.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
      <CampaignNav campaignId={campaignId} current="/mj" />
    </div>
  );
}
