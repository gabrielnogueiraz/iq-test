"use client";

import * as React from "react";

/**
 * Registra o service worker que dá ao app o comportamento offline:
 * o shell e as telas já visitadas continuam abrindo sem rede.
 */
export function RegistrarServiceWorker() {
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;

    const registrar = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Falha no registro não deve quebrar o app — segue online normalmente.
      });
    };

    if (document.readyState === "complete") registrar();
    else window.addEventListener("load", registrar, { once: true });
  }, []);

  return null;
}
