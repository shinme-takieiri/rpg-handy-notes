import { reveal } from "@/app/c/[campaignId]/mj/actions";
import { KIND_LABELS } from "@/lib/labels";
import { playerLabel, type Player } from "@/lib/gm";
import type { EntityKind, TableEntity } from "@/lib/types";
import { SubmitButton } from "@/components/SubmitButton";

interface Props {
  campaignId: string;
  sessionId: string | null;
  players: Player[];
  presentIds: string[];
  entities: TableEntity[];
  /** Texte proposé au départ (description du livre, texte à lire…). */
  bookText?: string;
  bookEntityId?: string;
  bookSectionId?: string;
  suggestedKind?: EntityKind;
  /** Fiche du groupe déjà reliée : présélectionnée. */
  defaultEntityId?: string;
  label?: string;
}

const field = "min-h-11 rounded-xl border border-line-strong bg-card px-3";

// Formulaire de révélation, replié par défaut. Sans JavaScript côté client :
// un <details> et un formulaire envoyé à une action serveur.
export function RevealForm(props: Props) {
  const { campaignId, sessionId, players, presentIds, entities, bookText, bookEntityId, bookSectionId } = props;
  const fromBook = Boolean(bookText);
  const id = bookSectionId ?? bookEntityId ?? "libre";
  return (
    <details className="group rounded-xl border border-line bg-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold text-accent">
        {props.label ?? "Révéler…"}
        <span aria-hidden="true" className="text-muted group-open:rotate-90">›</span>
      </summary>
      <form action={reveal.bind(null, campaignId)} className="flex flex-col gap-4 border-t border-wash p-4">
        {sessionId && <input type="hidden" name="session_id" value={sessionId} />}
        {bookEntityId && <input type="hidden" name="book_entity_id" value={bookEntityId} />}
        {bookSectionId && <input type="hidden" name="book_section_id" value={bookSectionId} />}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold">Révéler à</legend>
          <div className="flex flex-wrap gap-2">
            {players.map((p, i) => (
              <label key={p.user_id} className="flex min-h-10 items-center gap-2 rounded-full border border-line-strong px-3 text-sm has-[:checked]:border-accent has-[:checked]:bg-sage-wash">
                <input type="checkbox" name="recipients" value={p.user_id} defaultChecked={presentIds.includes(p.user_id)} className="h-4 w-4 accent-accent" />
                {playerLabel(p, i)}
              </label>
            ))}
          </div>
          {players.length === 0 && <p className="text-sm text-muted">Aucun joueur n&apos;a encore rejoint la campagne : la révélation remplit quand même les carnets, et tu la vois dans « Vue joueurs ».</p>}
          <p className="text-xs text-muted">Cochés par défaut : les présents de la session en cours.</p>
        </fieldset>

        {fromBook && (
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-sm font-semibold">Ce qui est révélé</legend>
            <label className="flex min-h-10 items-center gap-2 text-sm">
              <input type="radio" name="mode" value="book" defaultChecked={Boolean(bookEntityId)} className="h-4 w-4 accent-accent" /> Le texte et le nom du livre
            </label>
            <label className="flex min-h-10 items-center gap-2 text-sm">
              <input type="radio" name="mode" value="own_words" defaultChecked={!bookEntityId} className="h-4 w-4 accent-accent" /> Avec mes propres mots
            </label>
            <p className="text-xs text-muted">
              Avec tes mots, le vrai nom reste caché : donne ci-dessous le nom que verront les joueurs (sans nom, la fiche s&apos;appellera « Personnage mystérieux », « Lieu mystérieux »…). Claude ne reliera pas leurs notes à la fiche du livre.
            </p>
          </fieldset>
        )}
        {!fromBook && <input type="hidden" name="mode" value="own_words" />}

        <div className="flex flex-col gap-1">
          <label htmlFor={`text-${id}`} className="text-sm font-semibold">Ce que les joueurs verront</label>
          <textarea id={`text-${id}`} name="text" rows={4} required defaultValue={bookText} className="rounded-xl border border-line-strong bg-card p-3 leading-relaxed" />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold">Ranger sur la fiche du groupe</legend>
          <label htmlFor={`entity-${id}`} className="sr-only">Fiche existante</label>
          <select id={`entity-${id}`} name="table_entity_id" defaultValue={props.defaultEntityId ?? ""} className={field}>
            <option value="">Nouvelle fiche (nom ci-dessous, ou nom du livre)</option>
            {entities.map((e) => (
              <option key={e.id} value={e.id}>
                {KIND_LABELS[e.kind].one} · {e.name}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-2">
            <label htmlFor={`kind-${id}`} className="sr-only">Type de la nouvelle fiche</label>
            <select id={`kind-${id}`} name="new_entity_kind" defaultValue={props.suggestedKind ?? "npc"} className={field}>
              {(Object.keys(KIND_LABELS) as EntityKind[]).map((k) => (
                <option key={k} value={k}>{KIND_LABELS[k].one}</option>
              ))}
            </select>
            <label htmlFor={`name-${id}`} className="sr-only">Nom de la nouvelle fiche</label>
            <input id={`name-${id}`} name="new_entity_name" placeholder="Nom vu par les joueurs (ex. le grand demi-dragon)" className={`${field} min-w-0 flex-1`} />
          </div>
        </fieldset>

        <SubmitButton className="min-h-12 rounded-xl bg-accent font-semibold text-white">Révéler</SubmitButton>
      </form>
    </details>
  );
}
