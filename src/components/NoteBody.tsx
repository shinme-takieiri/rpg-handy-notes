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
            ? "rounded bg-[#DCE5D6] px-1 font-medium text-[#4F6247]"
            : m.kind === "faction"
              ? "rounded bg-[#EFE0E2] px-1 font-medium text-[#7A2E3A]"
              : "rounded bg-[#F6E6D6] px-1 font-medium text-[#8A4B12]"
        }
      >
        {m.name}
      </span>,
    );
    cursor = m.end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <p className="whitespace-pre-wrap leading-relaxed">{parts}</p>;
}
