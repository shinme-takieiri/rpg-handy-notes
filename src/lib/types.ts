export type Role = "gm" | "player";
export type Visibility = "private" | "group";
export type EntityKind = "npc" | "location" | "faction" | "item" | "creature";

export interface Campaign {
  id: string;
  name: string;
  invite_code: string;
}

export interface Session {
  id: string;
  number: number;
  played_on: string | null;
  title: string | null;
}

export interface TableEntity {
  id: string;
  kind: EntityKind;
  name: string;
  aliases: string[];
}

export interface Note {
  id: string;
  author_id: string;
  visibility: Visibility;
  body: string;
  created_at: string;
}
