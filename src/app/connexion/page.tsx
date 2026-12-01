import { sendMagicLink } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Banner } from "@/components/Banner";

const ERRORS: Record<string, string> = {
  email: "Indique ton adresse e-mail.",
  envoi: "Le lien n'a pas pu être envoyé. Réessaie dans un instant.",
  limite: "Trop de liens demandés en peu de temps. Réessaie dans une heure.",
  lien: "Ce lien de connexion n'est plus valable. Demandes-en un nouveau.",
};

export default async function ConnexionPage({ searchParams }: PageProps<"/connexion">) {
  const params = await searchParams;
  const sent = params.envoye === "1";
  const error = typeof params.erreur === "string" ? ERRORS[params.erreur] : undefined;
  const detail = typeof params.detail === "string" && params.detail ? params.detail : undefined;

  return (
    <>
    <Banner />
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 px-5 py-10">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-[#6E5A50]">Carnet de campagne</p>
        <h1 className="font-serif text-3xl font-bold">Connexion</h1>
      </div>
      {sent ? (
        <p className="rounded-xl border border-[#C5D0BC] bg-[#E9EEE4] p-4 leading-relaxed">
          C&apos;est envoyé. Ouvre le lien reçu par e-mail sur cet appareil pour te connecter.
        </p>
      ) : (
        <form action={sendMagicLink} className="flex flex-col gap-3">
          <label htmlFor="email" className="text-sm font-medium">
            Adresse e-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="min-h-12 rounded-xl border border-[#D9C9AE] bg-white px-4 text-base"
          />
          {error && (
            <p className="text-sm text-[#8A2B12]">
              {error}
              {detail && <span className="block text-xs text-[#6E5A50]">Code : {detail}</span>}
            </p>
          )}
          <SubmitButton className="min-h-12 rounded-xl bg-accent font-semibold text-white">
            Recevoir un lien de connexion
          </SubmitButton>
        </form>
      )}
    </main>
    </>
  );
}
