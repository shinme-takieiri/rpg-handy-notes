import { requireUser } from "@/lib/auth";
import { CampaignNav } from "@/components/CampaignNav";
import { InterestList, type InterestPoint } from "@/components/InterestList";
import { INTEREST_LABELS } from "@/lib/labels";
import { addInterestPoint } from "../carnets/actions";
import { SubmitButton } from "@/components/SubmitButton";

const field = "min-h-11 rounded-xl border border-[#D9C9AE] bg-white px-3";

export default async function InteretPage({ params }: PageProps<"/c/[campaignId]/interet">) {
  const { campaignId } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("interest_points")
    .select("id, kind, text, resolved_at, visibility")
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: false });
  const points = (data ?? []) as InterestPoint[];
  const open = points.filter((p) => !p.resolved_at);
  const done = points.filter((p) => p.resolved_at);

  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-6">
        <header className="flex flex-col gap-1">
          <h1 className="font-serif text-3xl font-bold">À résoudre</h1>
          <p className="text-[#4A3A33]">Questions, objets et promesses que la table devra régler plus tard.</p>
        </header>

        <form action={addInterestPoint.bind(null, campaignId)} className="flex flex-col gap-2 rounded-xl border border-[#E6D8BF] bg-white p-4">
          <div className="flex flex-wrap gap-2">
            <label htmlFor="kind" className="sr-only">Type</label>
            <select id="kind" name="kind" className={field}>
              {Object.entries(INTEREST_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <label htmlFor="text" className="sr-only">Point d&apos;intérêt</label>
            <input id="text" name="text" required placeholder="Ex. Rendre le butin à Nighthill" className={`${field} min-w-0 flex-1`} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="radio" name="visibility" value="group" defaultChecked className="h-5 w-5 accent-[#7A2E3A]" /> Pour le groupe
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="radio" name="visibility" value="private" className="h-5 w-5 accent-[#7A2E3A]" /> Privé
            </label>
            <SubmitButton className="ml-auto min-h-11 rounded-xl bg-accent px-4 font-semibold text-white">Ajouter</SubmitButton>
          </div>
        </form>

        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">En suspens · {open.length}</h2>
          <InterestList campaignId={campaignId} points={open} />
        </section>
        {done.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Résolus · {done.length}</h2>
            <InterestList campaignId={campaignId} points={done} />
          </section>
        )}
      </main>
      <CampaignNav campaignId={campaignId} current="/interet" />
    </div>
  );
}
