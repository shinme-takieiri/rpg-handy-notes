-- Tests du cloisonnement des spoilers.
-- Chaque bloc se met dans la peau d'un compte (MJ ou joueur) et vérifie ce
-- qu'il peut lire ou écrire. Un échec lève une exception et arrête le script.

\set ON_ERROR_STOP on

-- Identifiants fixes pour lisibilité.
\set gm  '''00000000-0000-0000-0000-0000000000a0'''
\set p1  '''00000000-0000-0000-0000-0000000000a1'''
\set p2  '''00000000-0000-0000-0000-0000000000a2'''
\set out '''00000000-0000-0000-0000-0000000000ff'''

create or replace function pg_temp.check(ok boolean, label text) returns void
language plpgsql as $$
begin
  if not ok then raise exception 'ÉCHEC : %', label; end if;
  raise notice 'ok : %', label;
end $$;

create or replace function pg_temp.as_user(u uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', u::text, false);
end $$;

insert into auth.users values (:gm), (:p1), (:p2), (:out);

-- ---------------------------------------------------------------------------
-- Préparation, en tant que MJ
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_user(:gm);

insert into campaigns (id, name, created_by)
  values ('10000000-0000-0000-0000-000000000001', 'La Tyrannie des Dragons', :gm);
insert into campaign_members values ('10000000-0000-0000-0000-000000000001', :gm, 'gm', null);
insert into campaign_members values
  ('10000000-0000-0000-0000-000000000001', :p1, 'player', 'PJ 1'),
  ('10000000-0000-0000-0000-000000000001', :p2, 'player', 'PJ 2');

insert into chapters (id, campaign_id, position, title) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 1, 'Greenest en flammes'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 2, 'Camp des pillards'),
  ('20000000-0000-0000-0000-000000000017', '10000000-0000-0000-0000-000000000001', 17, 'Le Retour de Tiamat');

insert into book_sections (chapter_id, position, kind, title, body) values
  ('20000000-0000-0000-0000-000000000002', 1, 'npc', 'Langdedrosa Cyanwrath', 'Texte secret du livre');

insert into book_entities (id, campaign_id, kind, name, description) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'npc', 'Langdedrosa Cyanwrath', 'Demi-dragon bleu, champion du culte');
insert into book_entity_aliases values ('30000000-0000-0000-0000-000000000001', 'le demi-dragon');
-- Une fiche du livre que la table n'a pas encore découverte.
insert into book_entities (id, campaign_id, kind, name, description, origin, reveal_condition) values
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'location', 'Château Naerytar', 'Repaire du culte',
   'Ch. 6', 'Si les personnages suivent la caravane');

insert into sessions (id, campaign_id, number) values
  ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 1),
  ('40000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', 4);
insert into session_chapters values
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000002');

insert into table_entities (id, campaign_id, kind, name, created_by) values
  ('50000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'npc', 'Le grand demi-dragon', :gm);
insert into table_entity_links values
  ('50000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001');

-- Révélation « avec mes mots », à PJ 1 seulement.
insert into revelations (id, campaign_id, session_id, mode, text, table_entity_id, book_entity_id, created_by) values
  ('60000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
   '40000000-0000-0000-0000-000000000004', 'own_words',
   'Un grand demi-dragon aux écailles bleues commande les gardes du camp.',
   '50000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', :gm);
insert into revelation_recipients values ('60000000-0000-0000-0000-000000000001', :p1);

-- Deux propositions pour PJ 2 : une bloquée, une en attente.
insert into proposals (id, campaign_id, session_id, recipient_id, kind, payload, status, block_reason) values
  ('70000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
   '40000000-0000-0000-0000-000000000004', :p2, 'create_entity',
   '{"name": "Langdedrosa Cyanwrath"}', 'blocked', 'Nom non révélé à PJ 2'),
  ('70000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
   '40000000-0000-0000-0000-000000000004', :p2, 'add_fact',
   '{"text": "Nighthill nous paie"}', 'pending', null);

select pg_temp.check((select count(*) from book_sections) = 1, 'le MJ lit le livre');
select pg_temp.check((select count(*) from chapters) = 3, 'le MJ voit tous les chapitres');

-- ---------------------------------------------------------------------------
-- PJ 1
-- ---------------------------------------------------------------------------
select pg_temp.as_user(:p1);

select pg_temp.check((select count(*) from book_sections) = 0, 'PJ 1 ne lit pas le livre');
select pg_temp.check((select count(*) from book_entities) = 0, 'PJ 1 ne lit pas les fiches du livre');
select pg_temp.check((select count(*) from book_entity_aliases) = 0, 'PJ 1 ne lit pas les alias du livre');
select pg_temp.check((select count(*) from table_entity_links) = 0, 'PJ 1 ne voit pas le lien fiche du groupe / fiche du livre');
select pg_temp.check((select count(*) from chapters) = 2, 'PJ 1 ne voit que les chapitres joués');
select pg_temp.check(not exists (select 1 from chapters where title = 'Le Retour de Tiamat'), 'le titre d''un chapitre futur reste caché');
select pg_temp.check((select count(*) from revelations) = 0, 'PJ 1 n''a pas accès direct à la table des révélations');
select pg_temp.check((select count(*) from player_revelations) = 1, 'PJ 1 lit sa révélation via la vue');
select pg_temp.check((select mode from player_revelations) = 'own_words', 'la révélation est bien « avec mes mots »');
select pg_temp.check((select count(*) from table_entities) = 1, 'PJ 1 voit les fiches du groupe');
select pg_temp.check(
  (select unknown from unknown_entity_counts('10000000-0000-0000-0000-000000000001') where kind = 'location') = 1
  and not exists (select 1 from unknown_entity_counts('10000000-0000-0000-0000-000000000001') where kind = 'npc'),
  'PJ 1 sait combien de fiches restent inconnues, sans rien d''autre');

insert into notes (id, campaign_id, session_id, author_id, visibility, body) values
  ('80000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000004', :p1, 'private', 'Note privée de PJ 1 sur @Mystère'),
  ('80000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000004', :p1, 'group', 'Note partagée de PJ 1 sur @[Le grand demi-dragon]');
insert into table_entities (id, campaign_id, kind, name, created_by) values
  ('50000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'npc', 'Mystère', :p1);
insert into note_mentions values
  ('80000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000002'),
  ('80000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001');
select pg_temp.check((select count(*) from note_mentions) = 2, 'PJ 1 voit les mentions de ses deux notes');
insert into interest_points (campaign_id, kind, text, author_id) values
  ('10000000-0000-0000-0000-000000000001', 'question', 'Qui est la reine ?', :p1);

do $$ begin
  begin
    insert into notes (campaign_id, author_id, body)
      values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a2', 'usurpation');
    raise exception 'ÉCHEC : PJ 1 a écrit une note au nom de PJ 2';
  exception when insufficient_privilege then
    raise notice 'ok : PJ 1 ne peut pas écrire au nom d''un autre';
  end;
end $$;

-- ---------------------------------------------------------------------------
-- PJ 2
-- ---------------------------------------------------------------------------
select pg_temp.as_user(:p2);

select pg_temp.check((select count(*) from player_revelations) = 0, 'PJ 2 ne voit pas la révélation faite à PJ 1');
select pg_temp.check((select count(*) from notes) = 1, 'PJ 2 voit la note partagée de PJ 1, pas la privée');
select pg_temp.check((select count(*) from note_mentions) = 1, 'PJ 2 ne voit pas les mentions d''une note privée');

do $$ begin
  begin
    insert into note_mentions values
      ('80000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000002');
    raise exception 'ÉCHEC : PJ 2 a ajouté une mention à la note de PJ 1';
  exception when insufficient_privilege then
    raise notice 'ok : PJ 2 ne peut pas modifier les mentions d''une note d''un autre';
  end;
end $$;
select pg_temp.check((select count(*) from interest_points) = 1, 'PJ 2 voit le point d''intérêt partagé');
select pg_temp.check((select count(*) from proposals) = 1, 'PJ 2 ne voit pas sa proposition bloquée');

update proposals set status = 'accepted' where id = '70000000-0000-0000-0000-000000000002';
select pg_temp.check((select status from proposals where id = '70000000-0000-0000-0000-000000000002') = 'accepted', 'PJ 2 accepte sa proposition');

-- Remettre en attente pour tester la modification du contenu (en tant que MJ).
select pg_temp.as_user(:gm);
update proposals set status = 'pending' where id = '70000000-0000-0000-0000-000000000002';
select pg_temp.as_user(:p2);

do $$ begin
  begin
    update proposals set payload = '{"text": "falsifié"}' where id = '70000000-0000-0000-0000-000000000002';
    raise exception 'ÉCHEC : PJ 2 a modifié le contenu d''une proposition';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
    raise notice 'ok : PJ 2 ne peut pas modifier le contenu d''une proposition';
  end;
end $$;

update proposals set status = 'accepted' where id = '70000000-0000-0000-0000-000000000001';
select pg_temp.as_user(:gm);
select pg_temp.check((select status from proposals where id = '70000000-0000-0000-0000-000000000001') = 'blocked', 'PJ 2 ne peut pas débloquer une proposition bloquée');

-- ---------------------------------------------------------------------------
-- MJ et compte extérieur
-- ---------------------------------------------------------------------------
select pg_temp.check((select count(*) from notes) = 2, 'le MJ lit toutes les notes, privées comprises');

select pg_temp.as_user(:out);
select pg_temp.check((select count(*) from campaigns) = 0, 'un compte extérieur ne voit pas la campagne');
select pg_temp.check((select count(*) from notes) = 0, 'un compte extérieur ne voit aucune note');
select pg_temp.check((select count(*) from table_entities) = 0, 'un compte extérieur ne voit aucune fiche');
select pg_temp.check((select count(*) from unknown_entity_counts('10000000-0000-0000-0000-000000000001')) = 0, 'un compte extérieur ne connaît pas le nombre de fiches inconnues');

reset role;
\echo 'Tous les tests de cloisonnement passent.'

-- ---------------------------------------------------------------------------
-- Invitations
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ff');
do $$ begin
  begin
    perform join_campaign('MAUVAIS1');
    raise exception 'ÉCHEC : un code inconnu a été accepté';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
    raise notice 'ok : un code inconnu est refusé';
  end;
end $$;

reset role;
select invite_code as code from campaigns where id = '10000000-0000-0000-0000-000000000001' \gset
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ff');
select join_campaign(lower(:'code'), 'PJ 3');
select pg_temp.check((select role from campaign_members where user_id = '00000000-0000-0000-0000-0000000000ff') = 'player', 'le code d''invitation fait entrer comme joueur');
select pg_temp.check((select count(*) from book_sections) = 0, 'le nouveau joueur ne lit pas le livre');

do $$ begin
  begin
    perform renew_invite_code('10000000-0000-0000-0000-000000000001');
    raise exception 'ÉCHEC : un joueur a renouvelé le code';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
    raise notice 'ok : seul le MJ renouvelle le code';
  end;
end $$;
reset role;

-- Suppression d'une campagne : refusée à un joueur, acceptée pour le MJ,
-- et tout le contenu part en cascade.
set role authenticated;
select pg_temp.as_user(:p1);
delete from campaigns where id = '10000000-0000-0000-0000-000000000001';
reset role;
select pg_temp.check((select count(*) from campaigns where id = '10000000-0000-0000-0000-000000000001') = 1, 'un joueur ne peut pas supprimer la campagne');
set role authenticated;
select pg_temp.as_user(:gm);
delete from campaigns where id = '10000000-0000-0000-0000-000000000001';
reset role;
select pg_temp.check(
  (select count(*) from campaigns where id = '10000000-0000-0000-0000-000000000001') = 0
  and (select count(*) from notes where campaign_id = '10000000-0000-0000-0000-000000000001') = 0
  and (select count(*) from revelation_recipients) = 0
  and (select count(*) from book_sections) = 0,
  'le MJ supprime la campagne et tout son contenu');
