import { SQYPING_COLORS } from "@/lib/email/brand";
import {
  buildExpenseApprovedEmail,
  buildExpenseRejectedEmail,
  buildExpenseReimbursedEmail,
  buildExpenseSubmittedManagerEmail,
  buildExpenseSubmittedSubmitterEmail,
} from "@/lib/email/expense-emails";

const APP_ORIGIN = "https://teamup.sqyping.fr";

describe("expense emails", () => {
  it("wraps manager submit mail in the SQY Ping layout", () => {
    const { html, subject, text } = buildExpenseSubmittedManagerEmail({
      claimId: "abc",
      submitterDisplayName: "Camille Dupont",
      mission: "Achat balles",
      location: "SQY",
      totalTtcCents: 3290,
      submittedAt: "2026-12-04T10:00:00.000Z",
      appOrigin: APP_ORIGIN,
    });

    expect(subject).toContain("Camille Dupont");
    expect(subject).toContain("32,90");
    expect(html).toContain(SQYPING_COLORS.primary.main);
    expect(html).toContain("cid:logo-sqyping");
    expect(html).toContain("Ouvrir la file de validation");
    expect(html).toContain("/club/notes-de-frais/gestion?id=abc");
    expect(text).toContain("Achat balles");
    expect(text).toContain("SQY Ping - Team Up");
  });

  it("confirms submission to the submitter", () => {
    const { html, subject } = buildExpenseSubmittedSubmitterEmail({
      claimId: "abc",
      submitterDisplayName: "Trésorier Test",
      mission: "Achat balles",
      totalTtcCents: 3290,
      appOrigin: APP_ORIGIN,
    });

    expect(subject).toContain("bien reçue");
    expect(html).toContain("Voir ma note");
    expect(html).toContain("Trésorier Test");
  });

  it("marks manager and submitter mails as resubmission after a refusal", () => {
    const manager = buildExpenseSubmittedManagerEmail({
      claimId: "abc",
      submitterDisplayName: "Camille Dupont",
      mission: "Achat balles",
      location: "SQY",
      totalTtcCents: 3290,
      submittedAt: "2026-12-05T10:00:00.000Z",
      appOrigin: APP_ORIGIN,
      isResubmission: true,
    });
    const submitter = buildExpenseSubmittedSubmitterEmail({
      claimId: "abc",
      submitterDisplayName: "Camille Dupont",
      mission: "Achat balles",
      totalTtcCents: 3290,
      appOrigin: APP_ORIGIN,
      isResubmission: true,
    });

    expect(manager.subject).toContain("à revalider");
    expect(manager.html).toContain("corrigée et resoumise");
    expect(manager.text).toContain("Resoumise le");
    expect(submitter.subject).toContain("renvoyée");
    expect(submitter.html).toContain("version corrigée");
  });

  it("includes mission and reviewer on approval", () => {
    const { html, text } = buildExpenseApprovedEmail({
      claimId: "abc",
      submitterDisplayName: "Camille",
      mission: "Fournitures",
      totalTtcCents: 2450,
      reviewedByDisplayName: "Trésorier Test",
      appOrigin: APP_ORIGIN,
    });

    expect(html).toContain("Fournitures");
    expect(html).toContain("Trésorier Test");
    expect(text).toContain("24,50");
  });

  it("surfaces rejection reason and correction CTA", () => {
    const { html, subject } = buildExpenseRejectedEmail({
      claimId: "abc",
      submitterDisplayName: "Camille",
      mission: "Fournitures",
      reason: "Justificatif illisible",
      appOrigin: APP_ORIGIN,
    });

    expect(subject).toContain("refusée");
    expect(html).toContain("Justificatif illisible");
    expect(html).toContain("Corriger ma note");
  });

  it("details reimbursement with French date and amount in words", () => {
    const { html, text } = buildExpenseReimbursedEmail({
      claimId: "abc",
      submitterDisplayName: "Camille",
      mission: "Fournitures",
      totalTtcCents: 3290,
      amountInWords: "trente-deux euros et quatre-vingt-dix centimes",
      paidAt: "2026-12-04",
      methodLabel: "Virement",
      reference: "VIR-1",
      appOrigin: APP_ORIGIN,
    });

    expect(html).toContain("04/12/2026");
    expect(html).toContain("quatre-vingt-dix");
    expect(html).toContain("VIR-1");
    expect(text).toContain("Virement");
  });
});
