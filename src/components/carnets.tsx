import Link from "next/link";
import type { ReactNode } from "react";
import { KindIcon, UnknownIcon } from "@/components/icons";
import { KIND_LABELS, KIND_ORDER, UNKNOWN_LABELS } from "@/lib/labels";
import type { EntityKind } from "@/lib/types";

export type CarnetView = "joueurs" | "mj";

// Onglets des carnets : une ligne sobre, soulignée sous l'onglet courant.
export function KindTabs({
  campaignId,
  current,
  view,
  counts,
}: {
  campaignId: string;
  current: EntityKind;
  view?: CarnetView;
  counts: Partial<Record<EntityKind, { known: number; unknown: number }>>;
}) {
  return (
    <nav aria-label="Carnets" className="border-b border-line">
      <div className="mx-auto flex w-full max-w-4xl gap-1 overflow-x-auto px-3">
        {KIND_ORDER.map((k) => {
          const c = counts[k] ?? { known: 0, unknown: 0 };
          const active = k === current;
          return (
            <Link
              key={k}
              href={`/c/${campaignId}/carnets?type=${k}${view ? `&vue=${view}` : ""}`}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-12 flex-none items-center gap-2 px-3 text-sm ${
                active ? "font-semibold text-accent" : "text-ink-soft hover:text-accent"
              }`}
            >
              <KindIcon kind={k} className="h-4 w-4" />
              {KIND_LABELS[k].many}
              <span className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${active ? "bg-accent-wash" : "bg-wash text-muted"}`}>
                {c.known}
                {c.unknown > 0 && <span className="font-normal text-muted"> / {c.known + c.unknown}</span>}
              </span>
              {active && <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-accent" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

// Bascule réservée au MJ : ce que voient les joueurs, ou tout le livre.
export function ViewSwitch({ campaignId, kind, view }: { campaignId: string; kind: EntityKind; view: CarnetView }) {
  const item = (v: CarnetView, label: string) => (
    <Link
      href={`/c/${campaignId}/carnets?type=${kind}&vue=${v}`}
      aria-current={view === v ? "page" : undefined}
      className={`flex min-h-10 items-center rounded-lg px-4 text-sm font-semibold ${
        view === v ? (v === "mj" ? "bg-night text-white" : "bg-accent text-white") : "text-ink-soft"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <div role="group" aria-label="Choisir la vue" className="inline-flex gap-1 self-start rounded-xl border border-line bg-card p-1">
      {item("joueurs", "Vue joueurs")}
      {item("mj", "Vue MJ")}
    </div>
  );
}

function Medallion({ children, tone = "known" }: { children: ReactNode; tone?: "known" | "unknown" | "gm" }) {
  const tones = {
    known: "border-gold bg-background text-accent",
    unknown: "border-dashed border-line-strong bg-transparent text-muted",
    gm: "border-gold bg-night-wash text-night",
  };
  return (
    <span className={`flex h-11 w-11 flex-none items-center justify-center rounded-full border-2 ${tones[tone]}`}>
      {children}
    </span>
  );
}

// Fiche connue de la table.
export function EntityCard({ href, kind, name, aliases }: { href: string; kind: EntityKind; name: string; aliases: string[] }) {
  return (
    <Link href={href} className="lift flex min-h-18 items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-foreground">
      <Medallion>
        <KindIcon kind={kind} />
      </Medallion>
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-serif text-xl font-bold leading-tight text-accent">{name}</span>
        {aliases.length > 0 && <span className="truncate text-sm text-muted">aussi : {aliases.join(", ")}</span>}
      </span>
    </Link>
  );
}

// Fiche du livre que la table n'a pas encore découverte : aucun nom, aucun lien.
export function UnknownCard({ kind }: { kind: EntityKind }) {
  return (
    <div className="flex min-h-18 items-center gap-3 rounded-2xl border border-dashed border-line-strong px-3 py-3 text-muted sm:px-4">
      <Medallion tone="unknown">
        <UnknownIcon />
      </Medallion>
      <span className="font-serif text-base font-semibold italic leading-tight sm:text-lg">{UNKNOWN_LABELS[kind]}</span>
    </div>
  );
}

export type RevealStatus =
  | { state: "hidden" }
  | { state: "known"; as: string }
  | { state: "own_words"; as: string };

export function StatusBadge({ status }: { status: RevealStatus }) {
  if (status.state === "hidden")
    return <span className="rounded-lg bg-wash px-2 py-1 text-xs font-semibold text-muted">Inconnu de la table</span>;
  if (status.state === "known")
    return <span className="rounded-lg bg-sage-wash px-2 py-1 text-xs font-semibold text-sage">Connu de la table</span>;
  return (
    <span className="rounded-lg bg-amber-wash px-2 py-1 text-xs font-semibold text-amber">
      Connu sous « {status.as} »
    </span>
  );
}

// D'où vient l'info et quand la donner : lisible d'un coup d'œil par le MJ.
export function InfoContext({ origin, condition, note }: { origin: string; condition: string; note?: string }) {
  const row = (label: string, value: string, empty: string) => (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="flex-none text-xs font-semibold uppercase tracking-wide text-night sm:w-28 sm:pt-0.5">{label}</dt>
      <dd className={`whitespace-pre-line text-sm ${value ? "text-ink-soft" : "text-muted italic"}`}>{value || empty}</dd>
    </div>
  );
  return (
    <dl className="flex flex-col gap-2 rounded-xl bg-night-wash/60 p-3">
      {row("Origine", origin, "Origine non renseignée")}
      {row("Conditions", condition, "Aucune condition notée : à donner quand la table y arrive.")}
      {note ? row("Note du MJ", note, "") : null}
    </dl>
  );
}

// Fiche du livre, vue MJ : vrai nom, origine, conditions, état.
export function GmEntityCard({
  href,
  kind,
  name,
  description,
  origin,
  condition,
  status,
}: {
  href: string;
  kind: EntityKind;
  name: string;
  description: string;
  origin: string;
  condition: string;
  status: RevealStatus;
}) {
  return (
    <Link href={href} className="lift flex flex-col gap-3 rounded-2xl border border-line bg-card p-4 text-foreground">
      <span className="flex items-start gap-3">
        <Medallion tone="gm">
          <KindIcon kind={kind} />
        </Medallion>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-serif text-xl font-bold leading-tight text-accent">{name}</span>
            <StatusBadge status={status} />
          </span>
          {description && <span className="line-clamp-2 text-sm text-ink-soft">{description}</span>}
        </span>
      </span>
      <InfoContext origin={origin} condition={condition} />
    </Link>
  );
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-serif">{children}</h2>
      {hint && <span className="text-sm text-muted">{hint}</span>}
    </div>
  );
}
