"use client";

import type { ButtonHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";

// Bouton d'envoi de formulaire avec retour visuel : il s'enfonce au clic
// (voir globals.css), puis reste grisé avec une roue tant que le serveur
// n'a pas répondu, ce qui évite aussi les doubles envois.
export function SubmitButton({ children, className = "", disabled, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      {...rest}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={`${className} relative`}
    >
      <span className={pending ? "invisible contents" : "contents"}>{children}</span>
      {pending && (
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        </span>
      )}
    </button>
  );
}
