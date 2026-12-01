// Affiché pendant le chargement des pages qui dépendent du compte connecté
// (toutes, sauf l'accueil) : Next.js le sert immédiatement puis le remplace.
export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-5 py-16">
      <p className="text-sm text-[#6B6257]" role="status">Chargement…</p>
    </main>
  );
}
