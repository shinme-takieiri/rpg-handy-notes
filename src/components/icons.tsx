import type { ReactNode } from "react";
import type { EntityKind } from "@/lib/types";

// Petites icônes au trait, dessinées pour le site (aucune image à charger).
function Svg({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ?? "h-5 w-5"}
    >
      {children}
    </svg>
  );
}

const KIND_PATHS: Record<EntityKind, ReactNode> = {
  // Buste encapuchonné
  npc: (
    <>
      <path d="M12 3c-3 0-5 2.4-5 5.6 0 1.6.6 3 1.6 4L7 14.5C5 15.4 4 17 4 19v2h16v-2c0-2-1-3.600-3-4.500l-1.600-1.900c1-1 1.600-2.400 1.600-4C17 5.400 15 3 12 3Z" />
      <path d="M9.500 9.500c.8.700 1.600 1 2.500 1s1.700-.3 2.500-1" />
    </>
  ),
  // Tour crénelée
  location: (
    <>
      <path d="M6 21V9l-1.500-1V4h3v1.500h2V4h5v1.500h2V4h3v4L18 9v12Z" />
      <path d="M10 21v-4a2 2 0 0 1 4 0v4M3 21h18M12 11v2" />
    </>
  ),
  // Tête de dragon de profil
  creature: (
    <>
      <path d="M4 14c2-1 3-3 3-5 2 0 3-1 4-3 1 2 3 3 5 3l4 4-2 1 1 2-3 1-2 3c-3 0-5-1-6-3l-4-1Z" />
      <path d="M13.500 11.500h.01M7 9 4.500 5.500M11 6l-.5-3" />
    </>
  ),
  // Bannière
  faction: (
    <>
      <path d="M6 3v18M6 4h12v11l-3-2-3 2-3-2-3 2" />
      <path d="M12 7.500l.9 1.800 2 .3-1.450 1.400.35 2L12 12l-1.800 1 .35-2L9.100 9.600l2-.3Z" />
    </>
  ),
  // Clef
  item: (
    <>
      <circle cx="8" cy="8" r="4" />
      <path d="m11 11 9 9M16 16l2-2M18.500 18.500l2-2" />
    </>
  ),
};

export function KindIcon({ kind, className }: { kind: EntityKind; className?: string }) {
  return <Svg className={className}>{KIND_PATHS[kind]}</Svg>;
}

export type NavIconName = "sessions" | "carnets" | "interet" | "journal" | "mj";

const NAV_PATHS: Record<NavIconName, ReactNode> = {
  sessions: (
    <>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M4 10h16M8 3v4M16 3v4" />
    </>
  ),
  carnets: (
    <>
      <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z" />
      <path d="M5 17a3 3 0 0 1 3-3h11M9 8h6" />
    </>
  ),
  interet: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 1-1 1.700M12 17h.01" />
    </>
  ),
  journal: (
    <>
      <path d="M20 4c-7 0-12 4-13 12l-2 4" />
      <path d="M7 16c5 0 9-2 11-6M10 12h5" />
    </>
  ),
  mj: (
    <>
      <path d="M2 12s3.500-6 10-6 10 6 10 6-3.500 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.500" />
    </>
  ),
};

export function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  return <Svg className={className}>{NAV_PATHS[name]}</Svg>;
}

export function UnknownIcon({ className }: { className?: string }) {
  return (
    <Svg className={className}>
      <path d="M9 9a3 3 0 1 1 4.500 2.600c-1 .600-1.500 1.300-1.500 2.400M12 18h.01" />
    </Svg>
  );
}
