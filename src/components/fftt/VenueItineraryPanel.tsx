"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import { ContentCopy, Navigation } from "@mui/icons-material";
import { PageHeader, SectionCard } from "@/components/ui";
import {
  buildVenueNavigationLinks,
  type VenueDestination,
} from "@/lib/fftt/venue-itinerary";

interface VenueItineraryPanelProps {
  destination: VenueDestination | null;
}

export function VenueItineraryPanel({ destination }: VenueItineraryPanelProps) {
  const [copied, setCopied] = useState(false);

  if (!destination) {
    return (
      <Container maxWidth="sm" sx={{ py: { xs: 3, md: 5 } }}>
        <PageHeader
          title="Itinéraire"
          subtitle="Ce lien ne contient pas d'adresse de gymnase."
        />
      </Container>
    );
  }

  const links = buildVenueNavigationLinks(destination);
  const deviceLink = links.find((link) => link.id === "device");
  const appLinks = links.filter((link) => link.id !== "device");

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(destination.address);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 3, md: 5 } }}>
      <Stack spacing={2.5}>
        <PageHeader
          eyebrow="Match à l'extérieur"
          title="Itinéraire vers le gymnase"
          subtitle="Choisissez l'application GPS à utiliser sur votre téléphone."
        />
        <SectionCard title="Adresse" titleComponent="h2">
          <Stack spacing={1.5}>
            <Typography variant="body1">{destination.address}</Typography>
            <Button
              variant="outlined"
              startIcon={<ContentCopy />}
              onClick={() => void copyAddress()}
              sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}
            >
              {copied ? "Adresse copiée" : "Copier l'adresse"}
            </Button>
          </Stack>
        </SectionCard>
        <SectionCard
          title="Ouvrir l'itinéraire"
          titleComponent="h2"
          description="Si cette page s'est ouverte dans Discord, ouvrez-la d'abord dans le navigateur du téléphone."
        >
          <Stack spacing={1.25}>
            {deviceLink && (
              <Button
                component="a"
                href={deviceLink.href}
                variant="contained"
                startIcon={<Navigation />}
                sx={{ minHeight: 48 }}
              >
                {deviceLink.label}
              </Button>
            )}
            {appLinks.map((link) => (
              <Button
                key={link.id}
                component="a"
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                variant="outlined"
                sx={{ minHeight: 48 }}
              >
                {link.label}
              </Button>
            ))}
          </Stack>
        </SectionCard>
        <Alert severity="info">
          Plans, Waze, Google Maps ou OpenStreetMap : choisissez l&apos;application
          que vous utilisez déjà.
        </Alert>
      </Stack>
    </Container>
  );
}
