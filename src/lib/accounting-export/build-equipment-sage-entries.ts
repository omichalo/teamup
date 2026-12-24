import { resolveEquipmentInvoiceSnapshot } from "@/lib/equipment/invoice-snapshot";
import type { EquipmentOrder } from "@/lib/equipment/types";
import { SAGE_ACCOUNTS, SAGE_JOURNALS, treasuryForReceivedMethod } from "./chart";
import { isoDateInSeasonYears, seasonCalendarYears } from "./equipment-season";
import { movementsToLines, settlementLines } from "./entry-lines";
import {
  buildThirdPartyCode,
  compactPieceNumber,
  formatParisDate,
  readAdherentName,
  readSeasonLabel,
  readStringField,
  sageEntryLabel,
} from "./format-sage";
import type {
  RegistrationSageExport,
  SageEntryLine,
  SageExportAnomaly,
  SagePartyContext,
  SageThirdParty,
} from "./types";

type RegistrationLookup = {
  id: string;
  data: Record<string, unknown>;
} | null;

function fallbackAuxiliary(order: EquipmentOrder): string {
  return `M${order.id.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase()}`;
}

function resolveParty(params: {
  order: EquipmentOrder;
  registration: RegistrationLookup;
  seasonLabel: string;
}): {
  auxiliary: string;
  context: SagePartyContext;
  thirdParty: SageThirdParty | null;
  anomalies: SageExportAnomaly[];
} {
  const anomalies: SageExportAnomaly[] = [];
  if (params.registration) {
    const adherentName =
      readAdherentName(params.registration.data) || params.order.beneficiaryName;
    const party = buildThirdPartyCode(
      params.registration.data,
      params.registration.id
    );
    const context = {
      registrationId: params.registration.id,
      adherentName,
      seasonLabel: params.seasonLabel,
    };
    if (party.unfrozen) {
      anomalies.push({
        ...context,
        code: "tiers_code_non_fige",
        severity: "review",
        message: `Code auxiliaire non persisté : repli temporaire ${party.code}. Relancer le backfill / sync FAC.`,
        documentNumber: "",
        amountCents: null,
      });
    }
    if (party.licenseMissing) {
      anomalies.push({
        ...context,
        code: "licence_absente",
        severity: "review",
        message: `Licence FFTT absente sur la fiche tiers (code auxiliaire ${party.code}).`,
        documentNumber: "",
        amountCents: null,
      });
    }
    return {
      auxiliary: party.code,
      context,
      thirdParty: {
        code: party.code,
        licenseMissing: party.licenseMissing,
        lastName: readStringField(params.registration.data, "lastName"),
        firstName: readStringField(params.registration.data, "firstName"),
        license: party.license,
        addressLine1: readStringField(params.registration.data, "addressLine1"),
        postalCode: readStringField(params.registration.data, "postalCode"),
        city: readStringField(params.registration.data, "city"),
        email:
          readStringField(params.registration.data, "adherentEmail") ||
          params.order.beneficiaryEmail ||
          "",
        registrationId: params.registration.id,
        seasonLabel:
          readSeasonLabel(params.registration.data) || params.seasonLabel,
      },
      anomalies,
    };
  }

  const context = {
    registrationId: params.order.id,
    adherentName: params.order.beneficiaryName || "Adhérent",
    seasonLabel: params.seasonLabel,
  };
  const auxiliary = fallbackAuxiliary(params.order);
  anomalies.push({
    ...context,
    code: "materiel_sans_dossier",
    severity: "review",
    message: `Commande matériel sans dossier d’adhésion : auxiliaire provisoire ${auxiliary}.`,
    documentNumber: params.order.invoiceNumber ?? params.order.orderNumber,
    amountCents: params.order.totalCents,
  });
  return {
    auxiliary,
    context,
    thirdParty: {
      code: auxiliary,
      licenseMissing: true,
      lastName: params.order.beneficiaryName,
      firstName: "",
      license: "",
      addressLine1: "",
      postalCode: "",
      city: "",
      email: params.order.beneficiaryEmail ?? "",
      registrationId: params.order.id,
      seasonLabel: params.seasonLabel,
    },
    anomalies,
  };
}

function appendMerchandisePiece(params: {
  lines: SageEntryLine[];
  anomalies: SageExportAnomaly[];
  context: SagePartyContext;
  auxiliary: string;
  documentNumber: string;
  issuedAt: string;
  totalCents: number;
  nature: string;
  productNature: string;
}): void {
  const date = formatParisDate(params.issuedAt);
  if (!date) {
    params.anomalies.push({
      ...params.context,
      code: "date_manquante",
      severity: "blocking",
      message: "Date de pièce matériel invalide : pièce exclue de l’export.",
      documentNumber: params.documentNumber,
      amountCents: params.totalCents,
    });
    return;
  }
  const pieceLines = movementsToLines({
    context: params.context,
    journal: SAGE_JOURNALS.sales,
    date,
    piece: compactPieceNumber(params.documentNumber),
    teamupDocumentNumber: params.documentNumber,
    auxiliary: params.auxiliary,
    clientLabel: sageEntryLabel(
      params.context.adherentName,
      params.nature,
      params.context.seasonLabel
    ),
    totalCents: params.totalCents,
    splits: [{ account: SAGE_ACCOUNTS.merchandise, signedCents: params.totalCents }],
    splitNature: () => params.productNature,
  });
  if (!pieceLines) {
    params.anomalies.push({
      ...params.context,
      code: "piece_desequilibree",
      severity: "blocking",
      message: "Écriture matériel déséquilibrée : pièce exclue.",
      documentNumber: params.documentNumber,
      amountCents: params.totalCents,
    });
    return;
  }
  params.lines.push(...pieceLines);
}

export function buildSageExportForEquipmentOrder(params: {
  order: EquipmentOrder;
  registration: RegistrationLookup;
  seasonLabel: string | null;
}): RegistrationSageExport {
  const years = seasonCalendarYears(params.seasonLabel);
  const seasonLabel = params.seasonLabel?.trim() || "";
  const party = resolveParty({
    order: params.order,
    registration: params.registration,
    seasonLabel,
  });
  const lines: SageEntryLine[] = [];
  const anomalies: SageExportAnomaly[] = [];
  const snapshot = resolveEquipmentInvoiceSnapshot(params.order);

  if (params.order.invoiceNumber && snapshot) {
    if (!params.order.invoiceSnapshot) {
      anomalies.push({
        ...party.context,
        code: "snapshot_absent",
        severity: "review",
        message:
          "Facture MAT sans snapshot figé : pièce reconstruite depuis la commande courante.",
        documentNumber: params.order.invoiceNumber,
        amountCents: snapshot.totalCents,
      });
    }
    if (isoDateInSeasonYears(snapshot.issuedAt, years)) {
      appendMerchandisePiece({
        lines,
        anomalies,
        context: party.context,
        auxiliary: party.auxiliary,
        documentNumber: params.order.invoiceNumber,
        issuedAt: snapshot.issuedAt,
        totalCents: snapshot.totalCents,
        nature: "Facture matériel",
        productNature: "Vente matériel",
      });
    }
  }

  if (params.order.creditNoteNumber && snapshot) {
    const issuedAt =
      params.order.creditNoteIssuedAt ?? params.order.updatedAt;
    if (isoDateInSeasonYears(issuedAt, years)) {
      appendMerchandisePiece({
        lines,
        anomalies,
        context: party.context,
        auxiliary: party.auxiliary,
        documentNumber: params.order.creditNoteNumber,
        issuedAt,
        totalCents: -snapshot.totalCents,
        nature: "Avoir matériel",
        productNature: "Avoir matériel",
      });
    }
  }

  if (params.order.paymentStatus === "paid" && !params.order.invoiceNumber) {
    anomalies.push({
      ...party.context,
      code: "piece_manquante",
      severity: "blocking",
      message: "Vente matériel payée sans facture MAT : exclue de l’export.",
      documentNumber: params.order.orderNumber,
      amountCents: params.order.totalCents,
    });
  }

  if (params.order.paymentStatus === "paid" && !params.order.receiptNumber) {
    anomalies.push({
      ...party.context,
      code: "piece_manquante",
      severity: "blocking",
      message: "Encaissement matériel sans numéro RMT : exclu de l’export.",
      documentNumber: params.order.invoiceNumber ?? params.order.orderNumber,
      amountCents: params.order.totalCents,
    });
  }

  if (params.order.receiptNumber) {
    const issuedAt =
      params.order.paidAt ??
      params.order.receiptIssuedAt ??
      params.order.updatedAt;
    if (isoDateInSeasonYears(issuedAt, years)) {
      const method = params.order.paymentMethod ?? "other";
      const treasury = treasuryForReceivedMethod(method);
      if (!treasury.known) {
        anomalies.push({
          ...party.context,
          code: "moyen_inconnu",
          severity: "review",
          message: `Moyen « ${method} » passé au compte d’attente ${treasury.account}.`,
          documentNumber: params.order.receiptNumber,
          amountCents: params.order.totalCents,
        });
      }
      const date = formatParisDate(issuedAt);
      if (!date) {
        anomalies.push({
          ...party.context,
          code: "date_manquante",
          severity: "blocking",
          message: "Date d’encaissement matériel invalide : reçu exclu.",
          documentNumber: params.order.receiptNumber,
          amountCents: params.order.totalCents,
        });
      } else {
        lines.push(
          ...settlementLines({
            context: party.context,
            journal: treasury.journal,
            date,
            piece: compactPieceNumber(params.order.receiptNumber),
            teamupDocumentNumber: params.order.receiptNumber,
            auxiliary: party.auxiliary,
            treasuryAccount: treasury.account,
            amountCents: snapshot?.totalCents ?? params.order.totalCents,
            clientNature: treasury.nature,
            treasuryNature: treasury.nature,
            reverse: false,
          })
        );
      }
    }
  }

  if (
    params.order.status === "cancelled" &&
    params.order.paymentStatus === "paid" &&
    params.order.creditNoteNumber
  ) {
    anomalies.push({
      ...party.context,
      code: "materiel_remboursement",
      severity: "review",
      message:
        "Commande matériel payée puis annulée : le reçu reste encaissé, l’avoir crée un solde à rembourser.",
      documentNumber: params.order.creditNoteNumber,
      amountCents: params.order.totalCents,
    });
  }

  const relevant = lines.length > 0 || anomalies.length > 0;
  return {
    lines,
    anomalies: relevant ? [...party.anomalies, ...anomalies] : [],
    thirdParty: lines.length > 0 ? party.thirdParty : null,
  };
}
