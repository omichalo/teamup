export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase-admin";
import { hasAnyRole, USER_ROLES, resolveRole } from "@/lib/auth/roles";

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const DISCORD_SERVER_ID = process.env.DISCORD_SERVER_ID;

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("__session")?.value;

    if (!sessionCookie) {
      return jsonNoStore(
        { success: false, error: "Non authentifié" },
        { status: 401 }
      );
    }

    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    if (!decoded.email_verified) {
      return jsonNoStore(
        { success: false, error: "Email non vérifié" },
        { status: 403 }
      );
    }

    const role = resolveRole(decoded.role as string | undefined);
    if (!hasAnyRole(role, [USER_ROLES.ADMIN, USER_ROLES.COACH])) {
      return jsonNoStore(
        { success: false, error: "Accès refusé" },
        { status: 403 }
      );
    }

    if (!DISCORD_TOKEN || !DISCORD_SERVER_ID) {
      return jsonNoStore(
        { success: false, error: "Configuration Discord manquante" },
        { status: 500 }
      );
    }

    const members: Array<{
      id: string;
      username: string;
      displayName: string;
      discriminator: string;
    }> = [];
    let after: string | null = null;
    const limit = 1000;

    do {
      const url = `https://discord.com/api/v10/guilds/${DISCORD_SERVER_ID}/members?limit=${limit}${after ? `&after=${after}` : ""}`;

      const response: Response = await fetch(url, {
        headers: {
          Authorization: `Bot ${DISCORD_TOKEN}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[Discord Members] Erreur Discord:", response.status);

        let errorMessage = "Erreur lors de la récupération des membres Discord";
        try {
          const errorData = JSON.parse(errorText) as { code?: number };
          if (errorData.code === 50001) {
            errorMessage =
              "Le bot Discord n'a pas les permissions nécessaires. Vérifiez :\n1. L'intent 'Server Members Intent' est activé dans le portail développeur Discord\n2. Le bot est présent dans le serveur\n3. Le bot a la permission 'View Server Members'";
          } else if (errorData.code === 10004) {
            errorMessage =
              "Serveur Discord introuvable. Vérifiez que DISCORD_SERVER_ID est correct.";
          }
        } catch {
          // Corps non JSON : message générique uniquement.
        }

        return jsonNoStore(
          { success: false, error: errorMessage },
          { status: response.status }
        );
      }

      const data: Array<{
        user?: {
          id: string;
          username: string;
          bot?: boolean;
          global_name?: string;
          discriminator?: string;
        };
        nick?: string;
      }> = await response.json();

      for (const member of data) {
        if (member.user && !member.user.bot) {
          members.push({
            id: member.user.id,
            username: member.user.username,
            displayName: member.nick || member.user.global_name || member.user.username,
            discriminator: member.user.discriminator || "0",
          });
        }
      }

      if (data.length === limit && data[data.length - 1].user) {
        after = data[data.length - 1].user!.id;
      } else {
        after = null;
      }
    } while (after);

    members.sort((a, b) => a.displayName.localeCompare(b.displayName));

    return jsonNoStore({ success: true, members });
  } catch (error) {
    console.error("[Discord] Erreur:", error);
    return jsonNoStore(
      { success: false, error: "Erreur lors de la récupération des membres" },
      { status: 500 }
    );
  }
}
