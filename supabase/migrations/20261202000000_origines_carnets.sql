-- Origine, conditions et notes du MJ sur chaque information du livre, et
-- carnets remplis par défaut avec des fiches « inconnues ».

-- D'où vient l'info (chapitre, scène, page), à quelles conditions la donner,
-- et une note libre du MJ. Remplis par l'import, modifiables à la main.
-- Tout cela reste dans le monde du livre : MJ seulement (RLS inchangée).
alter table book_sections
  add column origin text not null default '',
  add column reveal_condition text not null default '',
  add column gm_note text not null default '';
alter table book_entities
  add column origin text not null default '',
  add column reveal_condition text not null default '',
  add column gm_note text not null default '';

-- Un lien « caché » relie une fiche du groupe à la fiche du livre quand le
-- MJ a révélé avec ses propres mots : la fiche n'est plus « inconnue » dans
-- les carnets, mais le vrai nom reste secret. Le connecteur de Claude ne
-- doit jamais se servir d'un lien caché pour rapprocher des notes.
alter table table_entity_links add column hidden boolean not null default false;

-- Nombre de fiches du livre que la table n'a pas encore découvertes, par
-- type. Les joueurs n'obtiennent que des nombres : ni nom, ni description.
create function unknown_entity_counts(p_campaign uuid)
returns table (kind entity_kind, unknown bigint)
language sql stable security definer set search_path = public as $$
  select e.kind, count(*)
  from book_entities e
  where e.campaign_id = p_campaign
    and is_member(p_campaign)
    and not exists (select 1 from table_entity_links l where l.book_entity_id = e.id)
  group by e.kind;
$$;
revoke all on function unknown_entity_counts(uuid) from public;
grant execute on function unknown_entity_counts(uuid) to authenticated;
