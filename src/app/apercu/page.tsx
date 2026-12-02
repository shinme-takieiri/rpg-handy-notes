import Image from "next/image";
import { Banner } from "@/components/Banner";
import { CampaignNavBar } from "@/components/CampaignNav";
import { EntityCard, GmEntityCard, InfoContext, KindTabs, SectionTitle, UnknownCard, ViewSwitch } from "@/components/carnets";

export const metadata = { title: "Aperçu du design" };

// Page de démonstration du design, avec des données inventées (aucun
// contenu de campagne). Elle sert à vérifier l'apparence sans se connecter.
export default async function ApercuPage({ searchParams }: PageProps<"/apercu">) {
  const { vue } = await searchParams;
  const view = vue === "mj" ? "mj" : "joueurs";
  const counts = {
    npc: { known: 3, unknown: 5 },
    location: { known: 2, unknown: 7 },
    faction: { known: 1, unknown: 3 },
    creature: { known: 0, unknown: 4 },
    item: { known: 1, unknown: 2 },
  };
  return (
    <div className="flex flex-1 flex-col">
      <Banner />
      <KindTabs campaignId="demo" current="npc" counts={counts} view={view} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-3xl">Personnages</h1>
          <ViewSwitch campaignId="demo" kind="npc" view={view} />
        </header>
        {view === "joueurs" ? (
          <>
            <section className="flex flex-col gap-3">
              <SectionTitle hint="3 fiches">Connus de la table</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                <EntityCard href="#" kind="npc" name="Le vieux gouverneur" aliases={["Maître Aubrun"]} />
                <EntityCard href="#" kind="npc" name="La moine au bâton" aliases={[]} />
                <EntityCard href="#" kind="npc" name="Le grand guerrier masqué" aliases={["le champion"]} />
              </div>
            </section>
            <Image src="/theme/separateur-clef.webp" alt="" width={900} height={61} className="mx-auto w-full max-w-md opacity-90" />
            <section className="flex flex-col gap-3">
              <SectionTitle hint="5 à découvrir">Encore inconnus</SectionTitle>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                {Array.from({ length: 5 }, (_, i) => (
                  <UnknownCard key={i} kind="npc" />
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="flex flex-col gap-3">
            <SectionTitle hint="3 fiches">Fiches du livre</SectionTitle>
            <div className="grid gap-3 lg:grid-cols-2">
              <GmEntityCard
                href="#"
                kind="npc"
                name="Aubrun Valmont"
                description="Gouverneur du bourg, blessé pendant l'attaque. Il engage le groupe."
                origin="Chapitre 1 · Le bourg en flammes · scène « Le donjon » · p. 12"
                condition="Si les personnages demandent qui commande, on les dirige vers lui."
                status={{ state: "own_words", as: "Le vieux gouverneur", tableEntityId: "demo" }}
              />
              <GmEntityCard
                href="#"
                kind="npc"
                name="Sœur Ilse"
                description="Moine venue enquêter sur le culte."
                origin="Chapitre 2 · Le camp · p. 31"
                condition=""
                status={{ state: "hidden" }}
              />
              <GmEntityCard
                href="#"
                kind="location"
                name="Fort des Brumes"
                description="Repaire du culte au milieu du marais."
                origin="Chapitre 6 · Le fort · p. 64"
                condition="Une fois que les personnages ont suivi la caravane jusqu'au bout."
                status={{ state: "known", as: "Fort des Brumes", tableEntityId: "demo" }}
              />
            </div>
            <InfoContext origin="Exemple de bloc seul" condition="" note="Note libre du MJ." />
          </section>
        )}
      </main>
      <CampaignNavBar campaignId="demo" current="/carnets" isGm />
    </div>
  );
}
