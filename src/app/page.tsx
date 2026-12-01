import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-5 py-16">
      <p className="text-xs font-medium uppercase tracking-wide text-[#6B6257]">Carnet de campagne</p>
      <h1 className="font-serif text-3xl font-bold">Notes de session, carnets et révélations</h1>
      <p className="leading-relaxed text-[#4A4238]">
        Les joueurs prennent leurs notes de session, le MJ suit ce qu&apos;il a révélé et à qui, et les carnets se
        remplissent au fil de la campagne.
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/campagnes" className="flex min-h-11 items-center rounded-xl bg-accent px-5 font-semibold text-white">
          Mes campagnes
        </Link>
        <Link href="/connexion" className="flex min-h-11 items-center rounded-xl border border-[#D8D1C4] bg-white px-5">
          Se connecter
        </Link>
      </div>
    </main>
  );
}
