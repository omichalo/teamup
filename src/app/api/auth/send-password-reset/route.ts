import { jsonNoStore } from "@/lib/http/cache-headers";
import { adminAuth } from "@/lib/firebase-admin";
import { buildPasswordResetEmail } from "@/lib/email/auth-emails";
import { getSqyPingLogoAttachment } from "@/lib/email/logo-attachment";
import { sendMail } from "@/lib/mailer";
import {
  authEmailRateLimitExceededMessage,
  checkAuthEmailAndIpRateLimit,
} from "@/lib/auth/auth-email-rate-limit";
import { getClientIp } from "@/lib/auth/request-ip";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import {
  getAuthErrorCode,
  isFirebaseUserNotFoundError,
} from "@/lib/auth/firebase-auth-errors";
import {
  buildDirectAppActionLink,
  isAuthOriginDebugEnabled,
  resolveAppOrigin,
} from "@/lib/auth/resolve-app-origin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!validateOrigin(req)) {
      return jsonNoStore({ error: "Invalid origin" }, { status: 403 });
    }

    const { email } = await req.json();
    if (!email || typeof email !== "string") {
      return jsonNoStore({ error: "Email requis" }, { status: 400 });
    }

    // Validation du format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return jsonNoStore(
        { error: "Format d'email invalide" },
        { status: 400 }
      );
    }

    const origin = resolveAppOrigin(req);
    const redirectUrl = `${origin}/reset-password`;

    if (isAuthOriginDebugEnabled()) {
      console.log("[send-password-reset] Environment variables:", {
        APP_URL: process.env.APP_URL ? "***" : undefined,
        NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ? "***" : undefined,
        NODE_ENV: process.env.NODE_ENV,
      });
      console.log("[send-password-reset] Headers:", {
        host: req.headers.get("host"),
        origin: req.headers.get("origin"),
        "x-forwarded-host": req.headers.get("x-forwarded-host"),
        "x-forwarded-proto": req.headers.get("x-forwarded-proto"),
      });
      console.log("[send-password-reset] Final origin:", origin);
      console.log("[send-password-reset] Redirect URL:", redirectUrl);
    }

    const rateLimitResult = await checkAuthEmailAndIpRateLimit(
      "password-reset",
      email,
      getClientIp(req)
    );
    if (!rateLimitResult.allowed) {
      return jsonNoStore(
        {
          error: "Trop de requêtes",
          message: authEmailRateLimitExceededMessage(rateLimitResult.resetAt),
        },
        { status: 429 }
      );
    }

    // Même réponse si le compte n'existe pas : pas d'énumération d'e-mails.
    try {
      await adminAuth.getUserByEmail(email);
    } catch (error) {
      if (isFirebaseUserNotFoundError(error)) {
        return jsonNoStore({ ok: true });
      }
      console.error("[send-password-reset] Erreur lookup utilisateur:", error);
      return jsonNoStore(
        { error: "Erreur serveur", message: "Impossible de traiter la demande" },
        { status: 500 }
      );
    }

    // Générer le lien de réinitialisation via Firebase Admin
    let link: string;
    try {
      link = buildDirectAppActionLink(
        await adminAuth.generatePasswordResetLink(email, {
          url: redirectUrl,
          handleCodeInApp: false,
        }),
        origin,
        "/reset-password"
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      const authCode = getAuthErrorCode(error);

      if (isFirebaseUserNotFoundError(error)) {
        return jsonNoStore({ ok: true });
      }
      
      if (
        authCode === "auth/invalid-email" ||
        errorMessage.includes("invalid-email") ||
        errorMessage.includes("INVALID_EMAIL")
      ) {
        return jsonNoStore(
          { error: "Email invalide", message: "L'adresse email n'est pas valide" },
          { status: 400 }
        );
      }

      // Autres erreurs Firebase (souvent domaine non autorisé dans Firebase Console)
      console.error("[send-password-reset] Erreur Firebase:", {
        redirectUrl,
        origin,
        authCode,
      });
      return jsonNoStore(
        {
          error: "Erreur lors de la génération du lien",
          message: "Impossible de préparer l'e-mail de réinitialisation",
        },
        { status: 500 }
      );
    }

    const { html, text } = buildPasswordResetEmail({
      actionUrl: link,
      appOrigin: origin,
    });

    // Envoyer l'email
    try {
      await sendMail({
        to: email,
        subject: "Réinitialisation de votre mot de passe",
        html,
        text,
        attachments: [getSqyPingLogoAttachment()],
      });
    } catch (error) {
      console.error("[send-password-reset] Erreur lors de l'envoi de l'email:", error);
      return jsonNoStore(
        { error: "Erreur lors de l'envoi de l'email", message: "Impossible d'envoyer l'email de réinitialisation" },
        { status: 500 }
      );
    }

    // Ne pas révéler si l'utilisateur existe ou non (sécurité)
    // Toujours retourner 200 pour éviter l'énumération d'emails
    return jsonNoStore({ ok: true });
  } catch (error) {
    console.error("[send-password-reset] error", error);
    return jsonNoStore(
      { error: "Impossible de traiter la demande" },
      { status: 500 }
    );
  }
}
