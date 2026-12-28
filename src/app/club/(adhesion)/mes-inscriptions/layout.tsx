import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Mes dossiers");

export default function MesInscriptionsTitleLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
