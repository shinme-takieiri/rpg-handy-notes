import Link from "next/link";

const ITEMS = [
  { href: "", label: "Sessions" },
  { href: "/carnets", label: "Carnets" },
  { href: "/interet", label: "À résoudre" },
  { href: "/journal", label: "Journal" },
] as const;

// Barre de navigation en bas d'écran, pensée pour le téléphone.
export function CampaignNav({ campaignId, current }: { campaignId: string; current: (typeof ITEMS)[number]["href"] }) {
  return (
    <nav aria-label="Navigation de la campagne" className="sticky bottom-0 mt-auto grid grid-cols-4 border-t border-[#E4DED3] bg-white">
      {ITEMS.map((item) => (
        <Link
          key={item.href}
          href={`/c/${campaignId}${item.href}`}
          aria-current={current === item.href ? "page" : undefined}
          className={`flex min-h-16 items-center justify-center text-sm ${
            current === item.href ? "font-semibold text-accent" : "text-[#4A4238]"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
