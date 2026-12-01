import Link from "next/link";
import { requireUser } from "@/lib/auth";

const ITEMS = [
  { href: "", label: "Sessions" },
  { href: "/carnets", label: "Carnets" },
  { href: "/interet", label: "À résoudre" },
  { href: "/journal", label: "Journal" },
  { href: "/mj", label: "MJ" },
] as const;

type NavHref = (typeof ITEMS)[number]["href"];

// Barre de navigation en bas d'écran, pensée pour le téléphone.
// L'onglet MJ n'apparaît que pour le MJ de la campagne.
export async function CampaignNav({ campaignId, current }: { campaignId: string; current: NavHref }) {
  const { supabase, user } = await requireUser();
  const { data: membership } = await supabase
    .from("campaign_members")
    .select("role")
    .eq("campaign_id", campaignId)
    .eq("user_id", user.id)
    .maybeSingle();
  const items = ITEMS.filter((i) => i.href !== "/mj" || membership?.role === "gm");

  return (
    <nav
      aria-label="Navigation de la campagne"
      className="sticky bottom-0 mt-auto grid border-t border-[#E6D8BF] bg-white"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={`/c/${campaignId}${item.href}`}
          aria-current={current === item.href ? "page" : undefined}
          className={`flex min-h-16 items-center justify-center text-sm ${
            current === item.href ? "font-semibold text-accent" : item.href === "/mj" ? "font-semibold text-[#B5651D]" : "text-[#4A3A33]"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
