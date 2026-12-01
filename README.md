# Carnet de campagne (rpg-handy-notes)

Application web partagée par une table de jeu de rôle : les joueurs prennent leurs notes de session, le MJ suit ce qu'il a révélé et à qui, et le Claude du MJ range les notes dans les carnets (personnages, lieux, bestiaire, points d'intérêt, journal).

Campagne de test : *La Tyrannie des Dragons* (D&D 5e). Usage privé pour une seule table : le texte des livres n'est jamais versé dans ce dépôt.

## Principes

- **Cloisonnement des spoilers dans la base.** Les règles de sécurité par ligne (RLS) de Supabase empêchent un compte joueur de lire le livre, les fiches du livre, ou une révélation qui ne lui est pas destinée. L'application et le connecteur s'appuient dessus au lieu de les réimplémenter.
- **Deux mondes.** Le livre (chapitres, sections, entités, alias) n'est visible que du MJ. La table (fiches du groupe, notes, faits, points d'intérêt) est partagée entre joueurs, avec des notes privées. Les révélations font le pont, joueur par joueur, avec le texte du livre ou avec les propres mots du MJ.
- **L'IA propose, les joueurs décident.** Le rangement passe par le compte Claude du MJ, via un connecteur personnalisé (MCP). Il écrit des propositions ; chaque joueur accepte ou ignore les siennes. Une proposition qui cite quelque chose de non révélé est bloquée jusqu'à la décision du MJ.

## Pile

- Next.js (App Router, TypeScript, Tailwind)
- Supabase (PostgreSQL, authentification, RLS)
- Hébergement prévu : Vercel
- IA : abonnement Claude du MJ (Pro suffit), via un connecteur MCP distant. Pas de clé API.

## Structure

```
src/app/                 écrans
src/lib/supabase/        clients Supabase (navigateur et serveur)
supabase/migrations/     schéma de la base et règles RLS
supabase/tests/          tests du cloisonnement des spoilers
```

## Démarrer en local

1. `npm install`
2. Créer un projet sur [supabase.com](https://supabase.com), puis appliquer les migrations de `supabase/migrations/` (avec la CLI Supabase : `supabase db push`, ou en collant le SQL dans l'éditeur SQL du projet).
3. Dans Supabase, *Authentication > URL Configuration* : mettre l'adresse du site (en local `http://localhost:3000`) dans *Site URL*, et ajouter `http://localhost:3000/auth/confirm` (plus l'adresse Vercel, une fois en ligne) aux *Redirect URLs*. C'est la page où arrive le lien de connexion envoyé par e-mail.
4. Copier `.env.example` en `.env.local` et y mettre l'URL et la clé `anon` du projet.
5. `npm run dev`

## Tests

```
npm run test:unit   # repérage des @mentions et #lieux
```

Les tests du cloisonnement tournent sur un PostgreSQL local, sans Supabase :

```
npm run test:db
```

Le script crée une base jetable, simule le schéma `auth` de Supabase, applique les migrations, puis vérifie, compte par compte, ce que le MJ, un joueur et un compte extérieur peuvent lire et écrire.
