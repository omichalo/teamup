import { redirect } from "next/navigation";

/** Ancienne vue debug Firestore : le listing coach passe par /joueurs. */
export default function JoueursFirestoreRedirectPage() {
  redirect("/joueurs");
}
