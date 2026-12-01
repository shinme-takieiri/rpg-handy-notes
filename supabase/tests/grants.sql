-- Sur Supabase, ces droits sont donnés par défaut aux rôles de l'API.
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
