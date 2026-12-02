import type { EntityKind } from "./types";

export const KIND_LABELS: Record<EntityKind, { one: string; many: string }> = {
  npc: { one: "Personnage", many: "Personnages" },
  location: { one: "Lieu", many: "Lieux" },
  creature: { one: "Créature", many: "Bestiaire" },
  faction: { one: "Faction", many: "Factions" },
  item: { one: "Objet", many: "Objets" },
};

// Nom affiché tant que la table n'a pas découvert la fiche.
export const UNKNOWN_LABELS: Record<EntityKind, string> = {
  npc: "Personnage inconnu",
  location: "Lieu inconnu",
  creature: "Créature inconnue",
  faction: "Faction inconnue",
  item: "Objet inconnu",
};

export const KIND_ORDER: EntityKind[] = ["npc", "location", "faction", "creature", "item"];

export const INTEREST_LABELS = {
  question: "Question",
  item: "Objet",
  promise: "Promesse",
  other: "Autre",
} as const;

export type InterestKind = keyof typeof INTEREST_LABELS;
