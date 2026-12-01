"use client";

import { useRef, useState } from "react";
import { SIGILS, suggest, type KnownEntity } from "@/lib/notes/mentions";
import { SubmitButton } from "@/components/SubmitButton";

interface Props {
  entities: KnownEntity[];
  action: (formData: FormData) => Promise<void>;
}

// Le mot en cours de frappe juste avant le curseur, s'il commence par @, # ou &.
function currentToken(text: string, caret: number) {
  const before = text.slice(0, caret);
  const m = before.match(/(^|[^\p{L}\p{N}@#&])([@#&])([\p{L}\p{N}'’-]*)$/u);
  if (!m) return null;
  return {
    kind: SIGILS[m[2]],
    sigil: m[2],
    prefix: m[3],
    start: caret - m[2].length - m[3].length,
  };
}

export function NoteEditor({ entities, action }: Props) {
  const [text, setText] = useState("");
  const [caret, setCaret] = useState(0);
  const [visibility, setVisibility] = useState<"private" | "group">("private");
  const ref = useRef<HTMLTextAreaElement>(null);

  const token = currentToken(text, caret);
  const suggestions = token ? suggest(token.prefix, token.kind, entities) : [];

  function insert(sigil: string, name: string) {
    if (!token) return;
    const mention = /\s/.test(name) ? `${sigil}[${name}]` : `${sigil}${name}`;
    const next = text.slice(0, token.start) + mention + " " + text.slice(caret);
    const pos = token.start + mention.length + 1;
    setText(next);
    setCaret(pos);
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(pos, pos);
    });
  }

  function addSigil(sigil: string) {
    const el = ref.current;
    const at = el?.selectionStart ?? text.length;
    const needsSpace = at > 0 && !/\s/.test(text[at - 1]);
    const next = text.slice(0, at) + (needsSpace ? " " : "") + sigil + text.slice(at);
    const pos = at + (needsSpace ? 1 : 0) + sigil.length;
    setText(next);
    setCaret(pos);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(pos, pos);
    });
  }

  return (
    <form
      action={async (fd) => {
        await action(fd);
        setText("");
        setCaret(0);
      }}
      className="flex flex-col gap-3"
    >
      <div role="radiogroup" aria-label="Visibilité de la note" className="grid grid-cols-2 rounded-xl bg-[#EFE4D0] p-1">
        {(["private", "group"] as const).map((v) => (
          <label
            key={v}
            className={`flex min-h-10 cursor-pointer items-center justify-center rounded-lg text-sm ${
              visibility === v ? "bg-white font-semibold shadow-sm" : "text-[#4A3A33]"
            }`}
          >
            <input
              type="radio"
              name="visibility"
              value={v}
              checked={visibility === v}
              onChange={() => setVisibility(v)}
              className="sr-only"
            />
            {v === "private" ? "Mes notes · privé" : "Partagé au groupe"}
          </label>
        ))}
      </div>

      <label htmlFor="body" className="text-sm font-medium text-[#6E5A50]">
        Notes en vrac. Tape @ pour un personnage, # pour un lieu, & pour une faction ou un groupe.
      </label>
      <div className="relative">
        <textarea
          id="body"
          name="body"
          ref={ref}
          rows={6}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setCaret(e.target.selectionStart);
          }}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
          className="w-full rounded-xl border border-[#E6D8BF] bg-white p-4 text-base leading-relaxed"
        />
        {token && token.prefix && (
          <ul role="listbox" aria-label="Suggestions" className="absolute inset-x-2 top-full z-10 mt-1 flex flex-col rounded-xl border border-[#D9C9AE] bg-white p-1 shadow-lg">
            {suggestions.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => insert(token.sigil, e.name)}
                  className="flex min-h-11 w-full flex-col justify-center rounded-lg px-3 text-left hover:bg-[#F1E8D8]"
                >
                  <span className="font-semibold">{e.name}</span>
                  {e.aliases.length > 0 && <span className="text-xs text-[#6E5A50]">aussi : {e.aliases.join(", ")}</span>}
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => insert(token.sigil, token.prefix)}
                className="min-h-11 w-full rounded-lg px-3 text-left font-medium text-accent hover:bg-[#F1E8D8]"
              >
                + Nouvelle fiche « {token.prefix} »
              </button>
            </li>
          </ul>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => addSigil("@")} className="min-h-11 rounded-xl border border-[#D9C9AE] bg-white px-3 text-sm">
          @ Personnage
        </button>
        <button type="button" onClick={() => addSigil("#")} className="min-h-11 rounded-xl border border-[#D9C9AE] bg-white px-3 text-sm">
          # Lieu
        </button>
        <button type="button" onClick={() => addSigil("&")} className="min-h-11 rounded-xl border border-[#D9C9AE] bg-white px-3 text-sm">
          &amp; Faction
        </button>
      </div>

      <SubmitButton disabled={!text.trim()} className="min-h-12 rounded-xl bg-accent font-semibold text-white">
        Enregistrer la note
      </SubmitButton>
    </form>
  );
}
