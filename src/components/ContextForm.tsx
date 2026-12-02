import { SubmitButton } from "@/components/SubmitButton";

interface Props {
  action: (formData: FormData) => Promise<void>;
  idPrefix: string;
  origin: string;
  condition: string;
  note: string;
  /** Présent pour une fiche : la description du livre est aussi modifiable. */
  description?: string;
}

const area = "rounded-xl border border-line-strong bg-card p-3";

// Formulaire replié où le MJ corrige l'origine, les conditions et ses notes.
export function ContextForm({ action, idPrefix, origin, condition, note, description }: Props) {
  const field = (name: string, label: string, value: string, rows: number, help?: string) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`${idPrefix}-${name}`} className="text-sm font-semibold">{label}</label>
      <textarea id={`${idPrefix}-${name}`} name={name} rows={rows} defaultValue={value} className={area} />
      {help && <p className="text-xs text-muted">{help}</p>}
    </div>
  );
  return (
    <details className="group rounded-xl border border-line bg-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm font-semibold text-night">
        Modifier l&apos;origine, les conditions et les détails
        <span aria-hidden="true" className="text-muted group-open:rotate-90">›</span>
      </summary>
      <form action={action} className="flex flex-col gap-4 border-t border-wash p-4">
        {description !== undefined && field("description", "Détails", description, 3)}
        {field("origin", "Origine", origin, 2, "D'où vient l'information : chapitre, scène, page, ou ta propre source.")}
        {field("reveal_condition", "Conditions pour la donner", condition, 3, "Ce qui doit se passer en jeu avant de la révéler.")}
        {field("gm_note", "Note du MJ", note, 2, "Contexte ou rappel pour toi. Les joueurs ne la voient jamais.")}
        <SubmitButton className="min-h-11 self-start rounded-xl bg-night px-4 font-semibold text-white">Enregistrer</SubmitButton>
      </form>
    </details>
  );
}
