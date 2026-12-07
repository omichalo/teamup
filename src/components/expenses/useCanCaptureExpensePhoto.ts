"use client";

import { useEffect, useState } from "react";

/**
 * Affiche « Prendre une photo » surtout sur mobile / tactile.
 * Sur desktop, le sélecteur de fichier reste l’action principale.
 */
export function useCanCaptureExpensePhoto(): boolean {
  const [canCapture, setCanCapture] = useState(false);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    setCanCapture(coarse || mobileUa);
  }, []);

  return canCapture;
}
