"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import { ADHERENT_PAYMENT_EMAIL_LANDING_ALERT, ADHERENT_PAYMENT_PENDING_ALERT, ADHERENT_SUPPLEMENT_DUE_ALERT } from "@/lib/club-registration/payment/bnpl-checkout-copy";
import { canSelfServiceCheckout } from "@/lib/club-registration/self-service-checkout";
import { resolveMesInscriptionSupplementDue } from "@/lib/club-registration/mes-inscription-supplement-display";
import { MesInscriptionRegistrationCard } from "@/components/club-registration/MesInscriptionRegistrationCard";
import { AdhesionCheckoutHandoff } from "@/components/club-registration/AdhesionCheckoutHandoff";
import { MesInscriptionsPageSkeleton } from "@/components/club-registration/AdhesionRouteSkeletons";
import {
  isMesInscriptionPaid,
  type MesInscriptionSummary,
  type MesInscriptionsApiResponse,
} from "@/components/club-registration/mes-inscriptions-shared";

export function MesInscriptionsClient() {
  const params = useSearchParams();
  const createdId = params?.get("created") ?? null;
  const registrationFocusId = params?.get("registration") ?? null;
  const paymentBanner =
    params?.get("payment") === "success"
      ? "success"
      : params?.get("payment") === "cancelled"
        ? "cancelled"
        : null;
  const [loading, setLoading] = useState(true);
  const [registrations, setRegistrations] = useState<MesInscriptionSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const [checkoutPending, setCheckoutPending] = useState(false);
  const highlightCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setCheckoutPending(false);
      }
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load(showSpinner: boolean) {
      if (showSpinner) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await fetch("/api/club/registrations", {
          credentials: "include",
        });
        const json = (await res.json()) as MesInscriptionsApiResponse;
        if (cancelled) return;
        if (!res.ok || "error" in json) {
          setError("error" in json ? json.error : "Impossible de charger vos dossiers.");
          setRegistrations([]);
        } else {
          setRegistrations(json.registrations);
        }
      } catch {
        if (!cancelled) {
          setError("Connexion impossible avec le serveur.");
        }
      } finally {
        if (!cancelled && showSpinner) setLoading(false);
      }
    }
    void load(true);
    return () => {
      cancelled = true;
    };
  }, []);

  const justCreated = useMemo(
    () => registrations.find((r) => r.id === createdId) ?? null,
    [registrations, createdId]
  );

  const paymentJustCompleted = useMemo(
    () =>
      paymentBanner === "success" && registrationFocusId
        ? registrations.find((r) => r.id === registrationFocusId) ?? null
        : null,
    [registrations, paymentBanner, registrationFocusId]
  );

  const awaitingStripeConfirm = Boolean(
    paymentBanner === "success" &&
      paymentJustCompleted &&
      !isMesInscriptionPaid(paymentJustCompleted) &&
      canSelfServiceCheckout(paymentJustCompleted) &&
      !pollTimedOut
  );

  useEffect(() => {
    if (!awaitingStripeConfirm) {
      return;
    }
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      void fetch("/api/club/registrations", { credentials: "include" })
        .then(async (res) => {
          const json = (await res.json()) as MesInscriptionsApiResponse;
          if (res.ok && !("error" in json)) {
            setRegistrations(json.registrations);
          }
        })
        .catch(() => undefined);
      if (attempts >= 20) {
        window.clearInterval(timer);
        setPollTimedOut(true);
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [awaitingStripeConfirm]);

  const paymentCancelledRegistration = useMemo(
    () =>
      paymentBanner === "cancelled" && registrationFocusId
        ? registrations.find((r) => r.id === registrationFocusId) ?? null
        : null,
    [registrations, paymentBanner, registrationFocusId]
  );

  const paymentLandingRegistration = useMemo(
    () =>
      !paymentBanner && registrationFocusId
        ? registrations.find((r) => r.id === registrationFocusId) ?? null
        : null,
    [registrations, paymentBanner, registrationFocusId]
  );

  const highlightRegistrationId = useMemo(() => {
    if (!registrationFocusId || paymentBanner === "success") {
      return null;
    }
    return registrations.some((r) => r.id === registrationFocusId) ? registrationFocusId : null;
  }, [registrationFocusId, paymentBanner, registrations]);

  useEffect(() => {
    if (!highlightRegistrationId || loading) {
      return;
    }
    highlightCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightRegistrationId, loading]);

  const hasPendingSelfServicePayment = useMemo(
    () => registrations.some((r) => canSelfServiceCheckout(r)),
    [registrations]
  );

  const hasSupplementDue = useMemo(
    () => registrations.some((r) => resolveMesInscriptionSupplementDue(r)),
    [registrations]
  );

  if (checkoutPending) {
    return <AdhesionCheckoutHandoff />;
  }

  if (loading) {
    return <MesInscriptionsPageSkeleton />;
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }}>
      <Stack spacing={3}>
        <PageHeader
          eyebrow="Mon espace"
          title="Mes dossiers"
          subtitle="Retrouvez l’historique de vos demandes au club et leur statut."
          actions={
            <Button
              component={NextLink}
              href="/club/inscription"
              variant="contained"
              color="secondary"
              startIcon={<AddIcon fontSize="small" />}
            >
              Nouvelle adhésion
            </Button>
          }
        />

        {justCreated ? (
          <Alert severity="success">
            Votre demande pour{" "}
            <strong>
              {formatPersonDisplayName(justCreated.firstName, justCreated.lastName)}
            </strong>{" "}
            a bien été envoyée au club. Un e-mail de confirmation vous a été adressé à
            l’adresse de votre compte.
          </Alert>
        ) : null}

        {paymentBanner === "success" &&
        paymentJustCompleted &&
        isMesInscriptionPaid(paymentJustCompleted) ? (
          <Alert severity="success">
            Paiement enregistré pour{" "}
            <strong>
              {formatPersonDisplayName(
                paymentJustCompleted.firstName,
                paymentJustCompleted.lastName
              )}
            </strong>
            .{" "}
            {paymentJustCompleted.invoiceAvailable ||
            paymentJustCompleted.situationAvailable ||
            paymentJustCompleted.receiptAvailable ||
            paymentJustCompleted.registrationCertificateAvailable ? (
              <>
                Votre <em>état de situation</em>, vos <em>reçus</em>, votre{" "}
                <em>attestation d&apos;inscription</em> (si le dossier est soldé) et, le
                cas échéant, votre <em>facture</em> sont disponibles ci-dessous.
              </>
            ) : (
              <>Les justificatifs apparaîtront d’ici quelques instants sur cette page.</>
            )}
          </Alert>
        ) : null}

        {awaitingStripeConfirm ? (
          <Alert severity="info">
            Confirmation du paiement en cours. Cette page se met à jour toute seule.
          </Alert>
        ) : null}

        {paymentBanner === "success" &&
        pollTimedOut &&
        paymentJustCompleted &&
        !isMesInscriptionPaid(paymentJustCompleted) ? (
          <Alert severity="warning">
            La confirmation bancaire n’est pas encore arrivée. Rechargez la page dans un
            instant.
          </Alert>
        ) : null}

        {paymentCancelledRegistration ? (
          <Alert severity="info">
            Paiement annulé pour{" "}
            <strong>
              {formatPersonDisplayName(
                paymentCancelledRegistration.firstName,
                paymentCancelledRegistration.lastName
              )}
            </strong>
            . Vous pouvez réessayer avec le bouton <em>Payer en ligne</em> ci-dessous.
          </Alert>
        ) : null}

        {paymentLandingRegistration && canSelfServiceCheckout(paymentLandingRegistration) ? (
          <Alert severity="info">{ADHERENT_PAYMENT_EMAIL_LANDING_ALERT}</Alert>
        ) : null}

        {hasPendingSelfServicePayment &&
        !paymentLandingRegistration &&
        !awaitingStripeConfirm ? (
          <Alert severity="warning">
            {hasSupplementDue ? ADHERENT_SUPPLEMENT_DUE_ALERT : ADHERENT_PAYMENT_PENDING_ALERT}
          </Alert>
        ) : null}

        {error ? <Alert severity="error">{error}</Alert> : null}

        {registrations.length === 0 ? (
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body1" color="text.secondary">
                Vous n’avez pas encore de dossier d’inscription. Cliquez sur{" "}
                <em>Nouvelle adhésion</em> pour préparer un dossier.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <Stack spacing={2}>
            {registrations.map((r) => (
              <MesInscriptionRegistrationCard
                key={r.id}
                ref={r.id === highlightRegistrationId ? highlightCardRef : undefined}
                registration={r}
                highlighted={r.id === highlightRegistrationId}
                hidePayOnline={awaitingStripeConfirm && r.id === registrationFocusId}
                onPaymentError={(message) => {
                  if (message) setCheckoutPending(false);
                  setError(message);
                }}
                onCheckoutStart={() => setCheckoutPending(true)}
              />
            ))}
          </Stack>
        )}
      </Stack>
    </Container>
  );
}
