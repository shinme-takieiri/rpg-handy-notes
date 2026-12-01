-- Schéma initial de rpg-handy-notes.
--
-- Principe central : le cloisonnement des spoilers se fait ici, dans la base,
-- par des règles de sécurité par ligne (RLS). Un compte joueur ne peut
-- physiquement pas lire le texte du livre, les fiches du livre, ni une
-- révélation qui ne lui est pas destinée. L'application et le connecteur du
-- MJ s'appuient sur ces règles au lieu de les réimplémenter.
--
-- Deux mondes coexistent :
--   * le livre (côté MJ) : chapitres, sections, entités du livre, alias ;
--   * la table (côté joueurs) : fiches du groupe, notes, faits, points
--     d'intérêt, propositions de rangement.
-- Les révélations font le pont, joueur par joueur.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type member_role as enum ('gm', 'player');
create type entity_kind as enum ('npc', 'location', 'faction', 'item', 'creature');
create type section_kind as enum ('read_aloud', 'npc', 'location', 'encounter', 'treasure', 'text');
create type visibility as enum ('private', 'group');
create type revelation_mode as enum ('book', 'own_words');
create type interest_kind as enum ('question', 'item', 'promise', 'other');
create type proposal_status as enum ('blocked', 'pending', 'accepted', 'ignored', 'dropped');

-- ---------------------------------------------------------------------------
-- Comptes et campagnes
-- ---------------------------------------------------------------------------

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table campaign_members (
  campaign_id uuid not null references campaigns (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role member_role not null,
  character_name text,
  primary key (campaign_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Le livre (MJ seulement)
-- ---------------------------------------------------------------------------

create table chapters (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns (id) on delete cascade,
  position int not null,
  part text,
  title text not null,
  unique (campaign_id, position)
);

create table book_sections (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters (id) on delete cascade,
  position int not null,
  kind section_kind not null default 'text',
  title text not null,
  body text not null default '',
  page int,
  unique (chapter_id, position)
);

create table book_entities (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns (id) on delete cascade,
  kind entity_kind not null,
  name text not null,
  description text not null default '',
  first_chapter_id uuid references chapters (id) on delete set null,
  unique (campaign_id, kind, name)
);

create table book_entity_aliases (
  entity_id uuid not null references book_entities (id) on delete cascade,
  alias text not null,
  primary key (entity_id, alias)
);

-- ---------------------------------------------------------------------------
-- Les sessions de jeu
-- ---------------------------------------------------------------------------

create table sessions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns (id) on delete cascade,
  number int not null,
  played_on date,
  title text,
  unique (campaign_id, number)
);

-- Une session peut couvrir plusieurs chapitres, un chapitre plusieurs sessions.
create table session_chapters (
  session_id uuid not null references sessions (id) on delete cascade,
  chapter_id uuid not null references chapters (id) on delete cascade,
  primary key (session_id, chapter_id)
);

create table session_attendance (
  session_id uuid not null references sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  present boolean not null default true,
  primary key (session_id, user_id)
);

-- ---------------------------------------------------------------------------
-- La table (côté joueurs)
-- ---------------------------------------------------------------------------

-- Fiche du groupe : ce que la table appelle « le moine » ou « Leosin ».
-- Le nom est celui que la table a choisi, pas forcément celui du livre.
create table table_entities (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns (id) on delete cascade,
  kind entity_kind not null,
  name text not null,
  aliases text[] not null default '{}',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Lien entre une fiche du groupe et une fiche du livre. MJ seulement :
-- connaître ce lien reviendrait à connaître l'identité réelle du PNJ.
create table table_entity_links (
  table_entity_id uuid primary key references table_entities (id) on delete cascade,
  book_entity_id uuid not null references book_entities (id) on delete cascade
);

-- Une information donnée par le MJ, à un ou plusieurs joueurs.
-- mode = 'book' : le texte vient du livre ; 'own_words' : le MJ l'a
-- reformulée pour ne pas tout dévoiler. Dans les deux cas, `text` est
-- exactement ce que les destinataires voient.
create table revelations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns (id) on delete cascade,
  session_id uuid references sessions (id) on delete set null,
  mode revelation_mode not null,
  text text not null,
  table_entity_id uuid references table_entities (id) on delete set null,
  -- Références au livre : visibles du MJ seulement (voir la vue
  -- player_revelations, qui ne les expose pas).
  book_entity_id uuid references book_entities (id) on delete set null,
  book_section_id uuid references book_sections (id) on delete set null,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table revelation_recipients (
  revelation_id uuid not null references revelations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (revelation_id, user_id)
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns (id) on delete cascade,
  session_id uuid references sessions (id) on delete set null,
  author_id uuid not null references auth.users (id) on delete cascade,
  visibility visibility not null default 'private',
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Un fait écrit par la table sur une fiche (« Écrit par la table »).
create table facts (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns (id) on delete cascade,
  table_entity_id uuid not null references table_entities (id) on delete cascade,
  session_id uuid references sessions (id) on delete set null,
  author_id uuid not null references auth.users (id) on delete cascade,
  visibility visibility not null default 'group',
  text text not null,
  created_at timestamptz not null default now()
);

create table interest_points (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns (id) on delete cascade,
  kind interest_kind not null,
  text text not null,
  table_entity_id uuid references table_entities (id) on delete set null,
  session_id uuid references sessions (id) on delete set null,
  author_id uuid not null references auth.users (id) on delete cascade,
  visibility visibility not null default 'group',
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- Proposition de rangement préparée par le Claude du MJ pour un joueur.
-- 'blocked' : elle cite quelque chose que le joueur n'est pas censé savoir ;
-- seul le MJ la voit jusqu'à ce qu'il la débloque.
create table proposals (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns (id) on delete cascade,
  session_id uuid references sessions (id) on delete set null,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  payload jsonb not null,
  status proposal_status not null default 'pending',
  block_reason text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create index on notes (campaign_id, session_id);
create index on facts (table_entity_id);
create index on proposals (recipient_id, status);
create index on revelation_recipients (user_id);

-- ---------------------------------------------------------------------------
-- Fonctions d'appartenance (security definer pour éviter la récursion RLS)
-- ---------------------------------------------------------------------------

create function is_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from campaign_members
    where campaign_id = c and user_id = auth.uid()
  );
$$;

create function is_gm(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from campaign_members
    where campaign_id = c and user_id = auth.uid() and role = 'gm'
  );
$$;

-- Un chapitre n'est visible d'un joueur qu'une fois joué : son titre seul
-- peut déjà trahir la suite (« Le Retour de Tiamat »).
create function chapter_played(ch uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from session_chapters where chapter_id = ch);
$$;

-- Un joueur ne peut changer que le statut de ses propositions, et seulement
-- vers « acceptée » ou « ignorée ».
create function guard_proposal_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_gm(old.campaign_id) then
    return new;
  end if;
  if new.payload is distinct from old.payload
     or new.recipient_id is distinct from old.recipient_id
     or new.campaign_id is distinct from old.campaign_id
     or new.kind is distinct from old.kind
     or new.block_reason is distinct from old.block_reason
     or new.status not in ('accepted', 'ignored') then
    raise exception 'Un joueur ne peut qu''accepter ou ignorer une proposition';
  end if;
  new.decided_at := now();
  return new;
end;
$$;

create trigger proposals_guard before update on proposals
for each row execute function guard_proposal_update();

-- ---------------------------------------------------------------------------
-- Règles de sécurité par ligne
-- ---------------------------------------------------------------------------

alter table profiles enable row level security;
alter table campaigns enable row level security;
alter table campaign_members enable row level security;
alter table chapters enable row level security;
alter table book_sections enable row level security;
alter table book_entities enable row level security;
alter table book_entity_aliases enable row level security;
alter table sessions enable row level security;
alter table session_chapters enable row level security;
alter table session_attendance enable row level security;
alter table table_entities enable row level security;
alter table table_entity_links enable row level security;
alter table revelations enable row level security;
alter table revelation_recipients enable row level security;
alter table notes enable row level security;
alter table facts enable row level security;
alter table interest_points enable row level security;
alter table proposals enable row level security;

-- Profils : chacun gère le sien ; les membres d'une même campagne se voient.
create policy profiles_self on profiles for all
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_same_campaign on profiles for select
  using (exists (
    select 1 from campaign_members me
    join campaign_members other on other.campaign_id = me.campaign_id
    where me.user_id = auth.uid() and other.user_id = profiles.id
  ));

-- Campagnes : visibles des membres ; créées par n'importe quel compte,
-- modifiées par le MJ.
create policy campaigns_read on campaigns for select using (is_member(id) or created_by = auth.uid());
create policy campaigns_create on campaigns for insert with check (created_by = auth.uid());
create policy campaigns_gm on campaigns for update using (is_gm(id)) with check (is_gm(id));
create policy campaigns_gm_delete on campaigns for delete using (is_gm(id));

-- Membres : visibles des membres, gérés par le MJ. Le créateur d'une
-- campagne peut s'en déclarer MJ (amorçage).
create policy members_read on campaign_members for select using (is_member(campaign_id));
create policy members_gm on campaign_members for all
  using (is_gm(campaign_id)) with check (is_gm(campaign_id));
create policy members_bootstrap on campaign_members for insert
  with check (
    user_id = auth.uid() and role = 'gm'
    and exists (select 1 from campaigns where id = campaign_id and created_by = auth.uid())
    and not exists (select 1 from campaign_members m where m.campaign_id = campaign_members.campaign_id)
  );

-- Chapitres : MJ en entier ; joueurs seulement pour les chapitres déjà joués.
create policy chapters_gm on chapters for all
  using (is_gm(campaign_id)) with check (is_gm(campaign_id));
create policy chapters_played on chapters for select
  using (is_member(campaign_id) and chapter_played(id));

-- Le livre : MJ seulement, sans exception.
create policy sections_gm on book_sections for all
  using (exists (select 1 from chapters c where c.id = chapter_id and is_gm(c.campaign_id)))
  with check (exists (select 1 from chapters c where c.id = chapter_id and is_gm(c.campaign_id)));
create policy book_entities_gm on book_entities for all
  using (is_gm(campaign_id)) with check (is_gm(campaign_id));
create policy aliases_gm on book_entity_aliases for all
  using (exists (select 1 from book_entities e where e.id = entity_id and is_gm(e.campaign_id)))
  with check (exists (select 1 from book_entities e where e.id = entity_id and is_gm(e.campaign_id)));
create policy links_gm on table_entity_links for all
  using (exists (select 1 from table_entities t where t.id = table_entity_id and is_gm(t.campaign_id)))
  with check (exists (select 1 from table_entities t where t.id = table_entity_id and is_gm(t.campaign_id)));

-- Sessions : lues par tous les membres, gérées par le MJ.
create policy sessions_read on sessions for select using (is_member(campaign_id));
create policy sessions_gm on sessions for all
  using (is_gm(campaign_id)) with check (is_gm(campaign_id));
create policy session_chapters_read on session_chapters for select
  using (exists (select 1 from sessions s where s.id = session_id and is_member(s.campaign_id)));
create policy session_chapters_gm on session_chapters for all
  using (exists (select 1 from sessions s where s.id = session_id and is_gm(s.campaign_id)))
  with check (exists (select 1 from sessions s where s.id = session_id and is_gm(s.campaign_id)));
create policy attendance_read on session_attendance for select
  using (exists (select 1 from sessions s where s.id = session_id and is_member(s.campaign_id)));
create policy attendance_gm on session_attendance for all
  using (exists (select 1 from sessions s where s.id = session_id and is_gm(s.campaign_id)))
  with check (exists (select 1 from sessions s where s.id = session_id and is_gm(s.campaign_id)));

-- Fiches du groupe : partagées par toute la table.
create policy table_entities_member on table_entities for all
  using (is_member(campaign_id)) with check (is_member(campaign_id));

-- Révélations : MJ en entier ; un joueur ne lit que les siennes, et
-- seulement à travers la vue player_revelations (pas d'accès direct à la
-- table, qui porte les références au livre).
create policy revelations_gm on revelations for all
  using (is_gm(campaign_id)) with check (is_gm(campaign_id));
create policy recipients_gm on revelation_recipients for all
  using (exists (select 1 from revelations r where r.id = revelation_id and is_gm(r.campaign_id)))
  with check (exists (select 1 from revelations r where r.id = revelation_id and is_gm(r.campaign_id)));
create policy recipients_self on revelation_recipients for select using (user_id = auth.uid());

-- Notes, faits, points d'intérêt : l'auteur gère les siens ; les membres
-- lisent ce qui est partagé ; le MJ lit tout.
create policy notes_author on notes for all
  using (author_id = auth.uid() and is_member(campaign_id))
  with check (author_id = auth.uid() and is_member(campaign_id));
create policy notes_shared on notes for select
  using (is_member(campaign_id) and (visibility = 'group' or is_gm(campaign_id)));

create policy facts_author on facts for all
  using (author_id = auth.uid() and is_member(campaign_id))
  with check (author_id = auth.uid() and is_member(campaign_id));
create policy facts_shared on facts for select
  using (is_member(campaign_id) and (visibility = 'group' or is_gm(campaign_id)));

create policy interest_author on interest_points for all
  using (author_id = auth.uid() and is_member(campaign_id))
  with check (author_id = auth.uid() and is_member(campaign_id));
create policy interest_shared on interest_points for select
  using (is_member(campaign_id) and (visibility = 'group' or is_gm(campaign_id)));
-- Tout membre peut marquer un point partagé comme résolu.
create policy interest_resolve on interest_points for update
  using (is_member(campaign_id) and visibility = 'group')
  with check (is_member(campaign_id) and visibility = 'group');

-- Propositions : le MJ (et son connecteur) gère tout ; un joueur voit et
-- tranche les siennes, sauf celles bloquées.
create policy proposals_gm on proposals for all
  using (is_gm(campaign_id)) with check (is_gm(campaign_id));
create policy proposals_recipient_read on proposals for select
  using (recipient_id = auth.uid() and status <> 'blocked');
create policy proposals_recipient_decide on proposals for update
  using (recipient_id = auth.uid() and status = 'pending')
  with check (recipient_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Vue joueur des révélations : uniquement le texte, jamais le livre.
-- security_invoker = false : la vue lit la table avec les droits de son
-- propriétaire, et filtre elle-même sur le destinataire.
-- ---------------------------------------------------------------------------

create view player_revelations with (security_invoker = false) as
  select r.id, r.campaign_id, r.session_id, r.mode, r.text,
         r.table_entity_id, r.created_at
  from revelations r
  join revelation_recipients rr on rr.revelation_id = r.id
  where rr.user_id = auth.uid();

revoke all on player_revelations from anon;
grant select on player_revelations to authenticated;
