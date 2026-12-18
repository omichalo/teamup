import { SQYPING_COLORS, SQYPING_SECRETARIAT_EMAIL } from "@/lib/email/brand";
import { buildVerificationEmail } from "@/lib/email/auth-emails";
import { buildPasswordResetEmail } from "@/lib/email/auth-emails";
import { buildSqyPingEmailLayout } from "@/lib/email/layout";
import { buildPaymentRequestEmail, buildPaymentRequestEmailSubject } from "@/lib/email/payment-email";
import {
  buildRemainingBalancePaymentEmail,
  buildRemainingBalancePaymentEmailSubject,
} from "@/lib/email/remaining-balance-payment-email";
import { adaptEmailHtmlForFilePreview } from "@/lib/email/preview";
import { buildPaymentConfirmedEmail } from "@/lib/email/payment-confirmed-email";
import { buildPaymentInstructionsEmail } from "@/lib/email/payment-instructions-email";
import { BNPL_COPY_TEST_MARKER } from "@/lib/club-registration/payment/bnpl-checkout-copy";
import { CHECK_PAYABLE_TO } from "@/lib/club-registration/payment-constants";
import { buildRegistrationSubmittedEmail } from "@/lib/email/registration-submitted-email";
import { buildRegistrationCreatedSecretaryEmail } from "@/lib/email/registration-created-secretary-email";
import { buildCampEnrollmentSecretaryEmail } from "@/lib/email/camp-enrollment-secretary-email";
import type { PriceQuote } from "@/lib/pricing/types";

const APP_ORIGIN = "https://teamup.sqyping.fr";

describe("buildSqyPingEmailLayout", () => {
  it("injecte les couleurs de la charte SQY Ping", () => {
    const html = buildSqyPingEmailLayout({
      title: "Test",
      bodyHtml: "<p>Corps</p>",
      appOrigin: APP_ORIGIN,
      primaryAction: { label: "Action", url: "https://example.com" },
    });

    expect(html).toContain(SQYPING_COLORS.primary.main);
    expect(html).toContain(SQYPING_COLORS.surface.background);
    expect(html).toContain("Figtree");
    expect(html).toContain(APP_ORIGIN);
    expect(html).toContain("cid:logo-sqyping");
  });

  it("accepte une source de logo personnalisée pour la prévisualisation", () => {
    const html = buildSqyPingEmailLayout({
      title: "Test",
      bodyHtml: "<p>Corps</p>",
      appOrigin: APP_ORIGIN,
      logoSrc: "../../public/sqyping-logo.jpg",
    });

    expect(html).toContain('src="../../public/sqyping-logo.jpg"');
    expect(html).not.toContain("cid:logo-sqyping");
  });
});

describe("adaptEmailHtmlForFilePreview", () => {
  it("remplace le CID logo par un chemin fichier", () => {
    const html = buildSqyPingEmailLayout({
      title: "Test",
      bodyHtml: "<p>Corps</p>",
      appOrigin: APP_ORIGIN,
    });

    const adapted = adaptEmailHtmlForFilePreview(html, "/logo.jpg");
    expect(adapted).toContain('src="/logo.jpg"');
    expect(adapted).not.toContain("cid:logo-sqyping");
  });
});

describe("buildVerificationEmail", () => {
  it("produit un HTML et un texte avec le lien d'action", () => {
    const link = "https://teamup.sqyping.fr/auth/verify-email?oobCode=abc";
    const { html, text } = buildVerificationEmail({
      actionUrl: link,
      appOrigin: APP_ORIGIN,
    });

    expect(html).toContain(link);
    expect(html).toContain("Vérifier mon adresse e-mail");
    expect(text).toContain(link);
    expect(text).toContain("SQY Ping - Team Up");
  });
});

describe("buildPasswordResetEmail", () => {
  it("inclut un encart d'avertissement", () => {
    const link = "https://teamup.sqyping.fr/reset-password?oobCode=xyz";
    const { html, text } = buildPasswordResetEmail({
      actionUrl: link,
      appOrigin: APP_ORIGIN,
    });

    expect(html).toContain("1 heure");
    expect(html).toContain(SQYPING_COLORS.secondary.main);
    expect(html).toContain("Réinitialiser mon mot de passe");
    expect(html).toContain(SQYPING_SECRETARIAT_EMAIL);
    expect(text).toContain(SQYPING_SECRETARIAT_EMAIL);
  });
});

describe("buildRegistrationSubmittedEmail", () => {
  it("inclut le lien vers Mes inscriptions", () => {
    const { html, text } = buildRegistrationSubmittedEmail({
      adherentName: "Marie Dupont",
      registrationId: "reg_abc",
      appOrigin: APP_ORIGIN,
    });

    expect(html).toContain("Suivre mon dossier");
    expect(html).toContain("created=reg_abc");
    expect(text).toContain(`${APP_ORIGIN}/club/mes-inscriptions?created=reg_abc`);
  });
});

describe("buildRegistrationCreatedSecretaryEmail", () => {
  it("inclut les informations adhérent et le lien vers le dossier secrétariat", () => {
    const { html, text, subject } = buildRegistrationCreatedSecretaryEmail({
      adherentName: "Marie Dupont",
      birthDate: "2010-05-12",
      adherentRole: "minor_dependent",
      sectionLabel: "Loisir",
      contactEmail: "parent@example.com",
      contactPhone: "0612345678",
      ffttLicense: "1234567",
      isMinor: true,
      submitterAccountEmail: "parent@example.com",
      applicantNotes: "Disponible le mercredi après-midi.",
      registrationId: "reg_secretary",
      appOrigin: APP_ORIGIN,
    });

    expect(subject).toContain("Marie Dupont");
    expect(html).toContain("Ouvrir le dossier");
    expect(html).toContain("12/05/2010");
    expect(html).toContain("Loisir");
    expect(html).toContain("1234567");
    expect(html).toContain("Disponible le mercredi");
    expect(html).toContain(
      `${APP_ORIGIN}/club/demandes-adhesion?status=actionable&amp;id=reg_secretary`
    );
    expect(text).toContain("parent@example.com");
    expect(text).toContain(
      `${APP_ORIGIN}/club/demandes-adhesion?status=actionable&id=reg_secretary`
    );
  });
});

describe("buildPaymentInstructionsEmail", () => {
  it("détaille les consignes pour un règlement par chèque", () => {
    const { html, text } = buildPaymentInstructionsEmail({
      adherentName: "Marie Dupont",
      amountCents: 12000,
      registrationId: "reg_chq",
      appOrigin: APP_ORIGIN,
      paymentMethod: "cheque",
      paymentInstallments: 2,
      expectedPayments: [
        {
          id: "ep1",
          method: "cheque",
          label: "Chèque 1/2",
          expectedAmountCents: 6000,
          status: "expected",
        },
      ],
      quote: null,
    });

    expect(html).toContain(CHECK_PAYABLE_TO);
    expect(html).toContain("Chèque 1/2");
    expect(html).toContain(SQYPING_SECRETARIAT_EMAIL);
    expect(text).toContain(CHECK_PAYABLE_TO);
    expect(text).toContain(SQYPING_SECRETARIAT_EMAIL);
  });

  it("mentionne le complément pour les chèques vacances", () => {
    const { html } = buildPaymentInstructionsEmail({
      adherentName: "Lucas",
      amountCents: 15000,
      registrationId: "reg_cv",
      appOrigin: APP_ORIGIN,
      paymentMethod: "holiday_vouchers",
      paymentInstallments: 1,
      expectedPayments: [],
      holidayVoucherAmountCents: 10000,
      remainingPaymentMethod: "cheque",
    });

    expect(html).toContain("chèques vacances");
    expect(html).toContain("Chèque");
  });

  it("mentionne le BNPL pour la carte bancaire", () => {
    const { html, text } = buildPaymentInstructionsEmail({
      adherentName: "Paul",
      amountCents: 25_000,
      registrationId: "reg_cb",
      appOrigin: APP_ORIGIN,
      paymentMethod: "card",
      paymentInstallments: 1,
      expectedPayments: [],
    });

    expect(html).toContain(BNPL_COPY_TEST_MARKER);
    expect(html).toContain("lien de paiement Stripe");
    expect(text).toContain(BNPL_COPY_TEST_MARKER);
  });
});

describe("buildPaymentConfirmedEmail", () => {
  it("mentionne le reçu et la facture pour un paiement Stripe", () => {
    const { html, text } = buildPaymentConfirmedEmail({
      adherentName: "Marie Dupont",
      amountCents: 15000,
      registrationId: "reg_paid",
      appOrigin: APP_ORIGIN,
      source: "stripe",
      invoiceAvailable: true,
      receiptAvailable: true,
    });

    expect(html).toContain("Stripe");
    expect(html).toContain("reçu");
    expect(html).toContain("facture");
    expect(html).toContain("150,00");
    expect(html).toContain(SQYPING_SECRETARIAT_EMAIL);
    expect(text).toContain("reçu");
    expect(text).toContain("facture");
    expect(text).toContain(SQYPING_SECRETARIAT_EMAIL);
  });

  it("mentionne le reçu pour un encaissement secrétariat", () => {
    const { html } = buildPaymentConfirmedEmail({
      adherentName: "Paul Martin",
      amountCents: 8000,
      registrationId: "reg_manual",
      appOrigin: APP_ORIGIN,
      source: "secretariat",
    });

    expect(html).toContain("secrétariat");
    expect(html).toContain("reçu");
    expect(html).not.toContain("facture");
  });
});

describe("buildPaymentRequestEmail", () => {
  const quote: PriceQuote = {
    catalogVersion: "v1",
    segmentLabel: "Loisir",
    subtotalCents: 15000,
    totalCents: 15000,
    warnings: [],
    requiresAdminReview: false,
    lines: [
      {
        id: "cotisation",
        label: "Cotisation loisir",
        amountCents: 12000,
        kind: "membership",
        source: "catalog",
      },
      {
        id: "licence",
        label: "Licence",
        amountCents: 3000,
        kind: "fftt_license",
        source: "catalog",
      },
    ],
  };

  it("affiche un tableau détaillé quand un devis est fourni", () => {
    const mesInscriptionsUrl = `${APP_ORIGIN}/club/mes-inscriptions?registration=reg-test-1`;
    const { html, text } = buildPaymentRequestEmail({
      registrationId: "reg-test-1",
      adherentName: "Marie Dupont",
      amountCents: 15000,
      appOrigin: APP_ORIGIN,
      quote,
    });

    expect(html).toContain("Marie Dupont");
    expect(html).toContain("Cotisation loisir");
    expect(html).toContain("150,00");
    expect(html).toContain(mesInscriptionsUrl);
    expect(html).toContain("Finaliser mon adhésion");
    expect(html).not.toContain("checkout.stripe.com");
    expect(html).toContain(BNPL_COPY_TEST_MARKER);
    expect(html).toContain(SQYPING_SECRETARIAT_EMAIL);
    expect(text).toContain("Cotisation loisir");
    expect(text).toContain(BNPL_COPY_TEST_MARKER);
    expect(text).toContain(SQYPING_SECRETARIAT_EMAIL);
    expect(text).toContain(mesInscriptionsUrl);
    expect(text).toContain("Mes dossiers");
    expect(text).toContain("24 heures");
  });

  it("adapte l'objet et l'intro pour un renvoi", () => {
    const mesInscriptionsUrl = `${APP_ORIGIN}/club/mes-inscriptions?registration=reg-test-1`;
    const { html, text } = buildPaymentRequestEmail({
      registrationId: "reg-test-1",
      adherentName: "Marie Dupont",
      amountCents: 15000,
      appOrigin: APP_ORIGIN,
      variant: "resend",
    });

    expect(buildPaymentRequestEmailSubject("Marie Dupont", "resend")).toContain("Rappel");
    expect(html).toContain("attend encore votre règlement");
    expect(html).not.toContain("validé administrativement");
    expect(html).toContain(mesInscriptionsUrl);
    expect(text).toContain("attend encore votre règlement");
  });

  it("affiche le net après aides secrétariat dans le total", () => {
    const { html } = buildPaymentRequestEmail({
      registrationId: "reg-test-1",
      adherentName: "Test User",
      amountCents: 35_400,
      appOrigin: APP_ORIGIN,
      quote,
      donationPricing: {
        voluntaryDonationCents: 20_000,
        donationDiscountCents: 5_000,
        membershipNetCents: 16_000,
        invoiceTotalCents: 37_400,
      },
      secretariatAids: [{ type: "pass_sport", label: "Pass Sport", amountCents: 2_000 }],
    });

    expect(html).toContain("Pass Sport");
    expect(html).toContain("354,00");
    expect(html).not.toMatch(/Total à régler[\s\S]*374,00/);
  });
});

describe("buildRemainingBalancePaymentEmail", () => {
  it("pointe vers le lien Stripe du solde", () => {
    const checkoutUrl = "https://checkout.stripe.com/c/pay/cs_test_remaining";
    const { html, text } = buildRemainingBalancePaymentEmail({
      adherentName: "Lucille Mougeotte",
      remainingAmountCents: 20_200,
      paidAmountCents: 500,
      amountToPayCents: 20_700,
      checkoutUrl,
      appOrigin: APP_ORIGIN,
      originalPaymentMethod: "holiday_vouchers",
    });

    expect(buildRemainingBalancePaymentEmailSubject("Lucille Mougeotte")).toContain(
      "Solde"
    );
    expect(html).toContain(checkoutUrl);
    expect(html).toContain("202,00");
    expect(html).toContain("5,00");
    expect(html).toContain("Chèques vacances");
    expect(html).toContain(BNPL_COPY_TEST_MARKER);
    expect(html).toContain("24 heures");
    expect(text).toContain(checkoutUrl);
    expect(text).toContain("Solde à régler : 202,00");
  });
});

describe("buildCampEnrollmentSecretaryEmail", () => {
  it("détaille le participant, les créneaux et le lien stage", () => {
    const { html, text, subject } = buildCampEnrollmentSecretaryEmail({
      stageTitle: "Stage de Noël SQY PING",
      stageDateRangeLabel: "21/12/2026 → 23/12/2026",
      participantName: "Léa DURAND",
      participantKindLabel: "Extérieur",
      participantPhone: "06 12 34 56 78",
      participantEmail: "parent.durand@example.com",
      sessionsSummary: "2 créneaux",
      sessionLabels: [
        "lundi 21 décembre 2026 · 10:00 – 12:00 · Matin",
        "lundi 21 décembre 2026 · 14:00 – 16:00 · Après-midi",
      ],
      createdByRoleLabel: "coach",
      createdByEmail: "olivier.michalowicz+coach5@gmail.com",
      stageId: "stage_noel",
      appOrigin: APP_ORIGIN,
    });

    expect(subject).toContain("Léa DURAND");
    expect(subject).toContain("Stage de Noël SQY PING");
    expect(html).toContain("Ouvrir le stage");
    expect(html).toContain("Extérieur");
    expect(html).toContain("2 créneaux");
    expect(html).toContain("10:00 – 12:00");
    expect(html).toContain("coach");
    expect(html).toContain(`${APP_ORIGIN}/club/stages/stage_noel`);
    expect(text).toContain("parent.durand@example.com");
    expect(text).toContain(`${APP_ORIGIN}/club/stages/stage_noel`);
  });
});
