-- Invitation des joueurs par code.
-- Le MJ communique le code de la campagne ; un joueur connecté le saisit
-- et devient membre avec le rôle « player ». Le code peut être renouvelé
-- par le MJ pour fermer la porte.

alter table campaigns
  add column invite_code text not null unique
  default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

-- Un joueur ne peut pas lire le code d'une campagne dont il n'est pas
-- membre (règle campaigns_read), d'où cette fonction security definer.
create function join_campaign(code text, p_character text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  c uuid;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise';
  end if;
  select id into c from campaigns where invite_code = upper(trim(code));
  if c is null then
    raise exception 'Code d''invitation inconnu';
  end if;
  insert into campaign_members (campaign_id, user_id, role, character_name)
    values (c, auth.uid(), 'player', nullif(trim(p_character), ''))
    on conflict (campaign_id, user_id) do nothing;
  return c;
end;
$$;

create function renew_invite_code(c uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  code text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  if not is_gm(c) then
    raise exception 'Réservé au MJ';
  end if;
  update campaigns set invite_code = code where id = c;
  return code;
end;
$$;

revoke execute on function join_campaign(text, text) from anon;
revoke execute on function renew_invite_code(uuid) from anon;
