-- Mentions @personnage et #lieu dans les notes.
-- Chaque mention relie une note à une fiche du groupe. Une mention est
-- visible exactement quand la note l'est : une mention dans une note privée
-- ne révèle rien aux autres joueurs.

create table note_mentions (
  note_id uuid not null references notes (id) on delete cascade,
  table_entity_id uuid not null references table_entities (id) on delete cascade,
  primary key (note_id, table_entity_id)
);

create index on note_mentions (table_entity_id);

alter table note_mentions enable row level security;

-- La sous-requête sur notes est elle-même filtrée par les règles de notes.
create policy mentions_read on note_mentions for select
  using (exists (select 1 from notes n where n.id = note_id));
create policy mentions_author on note_mentions for all
  using (exists (select 1 from notes n where n.id = note_id and n.author_id = auth.uid()))
  with check (exists (select 1 from notes n where n.id = note_id and n.author_id = auth.uid()));
