import { INTEREST_LABELS, type InterestKind } from "@/lib/labels";
import { toggleInterestPoint } from "@/app/c/[campaignId]/carnets/actions";

export interface InterestPoint {
  id: string;
  kind: InterestKind;
  text: string;
  resolved_at: string | null;
  visibility: "private" | "group";
}

// Points d'intérêt (questions, objets, promesses) : mis en avant en violet,
// cochés une fois résolus.
export function InterestList({ campaignId, points }: { campaignId: string; points: InterestPoint[] }) {
  if (points.length === 0) return <p className="text-sm text-[#6B6257]">Aucun pour l&apos;instant.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {points.map((p) => {
        const resolved = p.resolved_at !== null;
        return (
          <li key={p.id}>
            <form action={toggleInterestPoint.bind(null, campaignId, p.id, !resolved)}>
              <button
                type="submit"
                aria-pressed={resolved}
                className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 text-left ${
                  resolved ? "border-[#E4DED3] bg-white text-[#6B6257]" : "border-[#D9CBE6] bg-[#F3EEF8]"
                }`}
              >
                <span aria-hidden="true" className={`flex h-5 w-5 flex-none items-center justify-center rounded border ${resolved ? "border-[#6A3F8F] bg-[#6A3F8F] text-white" : "border-[#6A3F8F]"}`}>
                  {resolved ? "✓" : ""}
                </span>
                <span className={`flex-1 ${resolved ? "line-through" : ""}`}>{p.text}</span>
                <span className="text-xs font-semibold uppercase text-[#6A3F8F]">
                  {INTEREST_LABELS[p.kind]}
                  {p.visibility === "private" ? " · privé" : ""}
                </span>
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
