"use client";

import { SignInButton } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { safeRedirectPath } from "@/lib/clerk-redirect";

/** Ruta actual con su query, para volver aquí después de entrar. */
export function useReturnTo(override?: string): string {
  const pathname = usePathname();
  if (override) return safeRedirectPath(override) ?? "/";
  const search = typeof window === "undefined" ? "" : window.location.search;
  return safeRedirectPath(`${pathname ?? "/"}${search}`) ?? "/";
}

/**
 * Botón que abre el login en modal y, al entrar o registrarse, deja a la
 * persona donde estaba (o en `returnTo`). Sin esto Clerk la manda al home.
 */
export function SignInHere({
  children,
  returnTo,
}: {
  children: ReactNode;
  returnTo?: string;
}) {
  const target = useReturnTo(returnTo);
  return (
    <SignInButton
      mode="modal"
      forceRedirectUrl={target}
      fallbackRedirectUrl={target}
      signUpForceRedirectUrl={target}
      signUpFallbackRedirectUrl={target}
    >
      {children}
    </SignInButton>
  );
}
