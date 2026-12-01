import Image from "next/image";

// Bandeau illustré en haut des pages principales, avec un filet doré et
// une étoile, comme sur la maquette de Camille.
export function Banner() {
  return (
    <div className="relative w-full" aria-hidden>
      <div className="relative h-28 w-full overflow-hidden sm:h-40">
        <Image src="/theme/bandeau.webp" alt="" fill priority sizes="100vw" className="object-cover object-center" />
      </div>
      <div className="relative -mt-px flex items-center px-3">
        <span className="h-px flex-1 bg-gold" />
        <Image src="/theme/etoile.png" alt="" width={34} height={31} className="-my-4" />
        <span className="h-px flex-1 bg-gold" />
      </div>
    </div>
  );
}
