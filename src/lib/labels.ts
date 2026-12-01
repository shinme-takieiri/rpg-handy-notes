import type { EntityKind } from "./types";

export const KIND_LABELS: Record<EntityKind, { one: string; many: string }> = {
  npc: { one: "Personnage", many: "Personnages" },
  location: { one: "Lieu", many: "Lieux" },
  creature: { one: "Créature", many: "Bestiaire" },
  faction: { one: "Faction", many: "Factions" },
  item: { one: "Objet", many: "Objets" },
};

export const INTEREST_LABELS = {
  question: "Question",
  item: "Objet",
  promise: "Promesse",
  other: "Autre",
} as const;

export type InterestKind = keyof typeof INTEREST_LABELS;
