// Repérage des mentions dans une note de session.
//
//   @Nighthill            un personnage (un seul mot)
//   @[Escobert le Rouge]  un personnage (plusieurs mots)
//   #Greenest, #[le camp] un lieu
//   &Harpistes, &[Culte du Dragon]  une faction ou un groupe
//
// Ce module est pur (pas d'accès réseau ni base) pour être testé seul.

export type MentionKind = "npc" | "location" | "faction";

/** Signe de mention → type de fiche. */
export const SIGILS: Record<string, MentionKind> = { "@": "npc", "#": "location", "&": "faction" };

export interface Mention {
  kind: MentionKind;
  /** Le nom tel qu'écrit, sans @, # ni crochets. */
  name: string;
  /** Position dans le texte (indices de début et de fin). */
  start: number;
  end: number;
}

// Un mot : lettres (accents compris), chiffres, apostrophes et tirets.
const WORD = "[\\p{L}\\p{N}][\\p{L}\\p{N}'’-]*";
const MENTION_RE = new RegExp(`(^|[^\\p{L}\\p{N}@#&])([@#&])(?:\\[([^\\]\\n]+)\\]|(${WORD}))`, "gu");

export function parseMentions(text: string): Mention[] {
  const found: Mention[] = [];
  for (const m of text.matchAll(MENTION_RE)) {
    const lead = m[1];
    const sigil = m[2];
    const raw = (m[3] ?? m[4] ?? "").trim();
    if (!raw) continue;
    // Retire la ponctuation finale collée au mot (« @Leosin. »).
    const name = raw.replace(/[’'-]+$/u, "");
    const start = (m.index ?? 0) + lead.length;
    found.push({
      kind: SIGILS[sigil],
      name,
      start,
      end: (m.index ?? 0) + m[0].length,
    });
  }
  return found;
}

/** Forme de comparaison : minuscules, sans accents ni espaces superflus. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export interface KnownEntity {
  id: string;
  kind: MentionKind | "item" | "creature";
  name: string;
  aliases: string[];
}

/** Retrouve la fiche du groupe désignée par une mention, par nom ou alias. */
export function resolveMention(mention: Mention, entities: KnownEntity[]): KnownEntity | undefined {
  const target = normalizeName(mention.name);
  return entities.find(
    (e) =>
      e.kind === mention.kind &&
      [e.name, ...e.aliases].some((n) => normalizeName(n) === target),
  );
}

/**
 * Suggestions pendant la frappe : fiches dont le nom ou un alias commence
 * par ce qui a été tapé après @, # ou &.
 */
export function suggest(prefix: string, kind: MentionKind, entities: KnownEntity[], limit = 5): KnownEntity[] {
  const p = normalizeName(prefix);
  if (!p) return [];
  return entities
    .filter((e) => e.kind === kind && [e.name, ...e.aliases].some((n) => normalizeName(n).startsWith(p)))
    .slice(0, limit);
}
