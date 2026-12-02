import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { NavIcon, type NavIconName } from "@/components/icons";

const ITEMS = [
  { href: "", label: "Sessions", icon: "sessions" },
  { href: "/carnets", label: "Carnets", icon: "carnets" },
  { href: "/interet", label: "À résoudre", icon: "interet" },
  { href: "/journal", label: "Journal", icon: "journal" },
  { href: "/mj", label: "MJ", icon: "mj" },
] as const satisfies readonly { href: string; label: string; icon: NavIconName }[];

type NavHref = (typeof ITEMS)[number]["href"];

// Navigation de la campagne : barre en bas d'écran sur téléphone (sous le
// pouce), barre en haut sur ordinateur. L'onglet MJ n'apparaît que pour le MJ.
export async function CampaignNav({ campaignId, current }: { campaignId: string; current: NavHref }) {
  const { supabase, user } = await requireUser();
  const { data: membership } = await supabase
    .from("campaign_members")
    .select("role")
    .eq("campaign_id", campaignId)
    .eq("user_id", user.id)
    .maybeSingle();
  return <CampaignNavBar campaignId={campaignId} current={current} isGm={membership?.role === "gm"} />;
}

export function CampaignNavBar({ campaignId, current, isGm }: { campaignId: string; current: NavHref; isGm: boolean }) {
  const items = ITEMS.filter((i) => i.href !== "/mj" || isGm);
  return (
    <nav
      aria-label="Navigation de la campagne"
      className="sticky bottom-0 z-20 mt-auto border-t border-line bg-card/95 backdrop-blur md:top-0 md:bottom-auto md:order-first md:mt-0 md:border-t-0 md:border-b"
    >
      <div className="mx-auto flex w-full max-w-4xl items-stretch md:gap-1 md:px-5">
        <Link href="/campagnes" className="hidden items-center pr-4 font-serif text-lg font-bold md:flex">
          Carnet de campagne
        </Link>
        {items.map((item) => {
          const active = current === item.href;
          const gm = item.href === "/mj";
          return (
            <Link
              key={item.href}
              href={`/c/${campaignId}${item.href}`}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs md:min-h-14 md:flex-none md:flex-row md:gap-2 md:px-3 md:text-sm ${
                active ? "font-semibold text-accent" : gm ? "font-semibold text-night" : "text-ink-soft hover:text-accent"
              } ${gm ? "md:ml-auto" : ""}`}
            >
              <NavIcon name={item.icon} />
              {item.label}
              {active && <span aria-hidden="true" className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-accent md:top-auto md:bottom-0" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
