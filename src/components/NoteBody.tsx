import { parseMentions } from "@/lib/notes/mentions";

// Affiche une note en mettant en valeur les @personnages et #lieux.
export function NoteBody({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  for (const m of parseMentions(text)) {
    if (m.start > cursor) parts.push(text.slice(cursor, m.start));
    parts.push(
      <span
        key={m.start}
        className={
          m.kind === "npc"
            ? "rounded bg-sage-wash px-1 font-medium text-sage"
            : m.kind === "faction"
              ? "rounded bg-accent-wash px-1 font-medium text-accent"
              : "rounded bg-amber-wash px-1 font-medium text-amber"
        }
      >
        {m.name}
      </span>,
    );
    cursor = m.end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <p className="font-read whitespace-pre-wrap">{parts}</p>;
}
