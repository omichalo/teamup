"use client";

import React, { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  IconButton,
  Tooltip,
  Typography,
} from "@mui/material";
import { Close, Message, Send } from "@mui/icons-material";
import { CustomMessageField } from "@/components/compositions/CustomMessageField";
import type { MentionableMember } from "@/components/compositions/MentionSuggestions";
import type { MentionAnchorState } from "@/lib/compositions/mention-autocomplete";
import type { DiscordSentState } from "@/lib/compositions/discord-send";
import type { Match } from "@/types";
import { appendAwayVenueToDiscordMessage } from "@/lib/fftt/club-venue";
import { buildVenueItineraryUrl } from "@/lib/fftt/venue-itinerary";
import { useOpponentVenue } from "@/hooks/useOpponentVenue";

interface DiscordMatchMessageCardProps {
  teamId: string;
  match: Match | null;
  matchInfo: string;
  channelName: string | undefined;
  hasDiscordChannel: boolean;
  hasLocationConfigured: boolean;
  sentStatus?: DiscordSentState;
  sending: boolean;
  customMessageValue: string;
  mentionAnchor: MentionAnchorState | null;
  mentionQuery: string;
  discordMembers: MentionableMember[];
  onClose: (teamId: string) => void;
  onSend: (content: string) => void;
  onChange: (
    teamId: string,
    value: string,
    target: HTMLInputElement | HTMLTextAreaElement,
    cursorPos: number
  ) => void;
  onKeyDown: (teamId: string, event: React.KeyboardEvent) => void;
  onBlur: (teamId: string, event: React.FocusEvent) => void;
  onSelectMention: (teamId: string, startPos: number, member: MentionableMember) => void;
}

export function DiscordMatchMessageCard({
  teamId,
  match,
  matchInfo,
  channelName,
  hasDiscordChannel,
  hasLocationConfigured,
  sentStatus,
  sending,
  customMessageValue,
  mentionAnchor,
  mentionQuery,
  discordMembers,
  onClose,
  onSend,
  onChange,
  onKeyDown,
  onBlur,
  onSelectMention,
}: DiscordMatchMessageCardProps) {
  const { venue, loading: venueLoading } = useOpponentVenue(match);
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  const itineraryUrl =
    venue && origin
      ? buildVenueItineraryUrl(origin, {
          address: venue.address,
          latitude: venue.latitude,
          longitude: venue.longitude,
        })
      : null;
  const displayedMatchInfo = appendAwayVenueToDiscordMessage(
    matchInfo,
    venue,
    itineraryUrl
  );
  const itineraryPending = Boolean(venue && !itineraryUrl);
  const sendDisabled =
    sending ||
    venueLoading ||
    itineraryPending ||
    !displayedMatchInfo ||
    !hasDiscordChannel ||
    !hasLocationConfigured;

  const sendTooltip = !hasDiscordChannel
    ? "Aucun canal Discord configure pour cette equipe. Configurez-le dans la page des equipes."
    : !hasLocationConfigured
    ? "Aucun lieu configure pour cette equipe. Configurez-le dans la page des equipes."
    : venueLoading || itineraryPending
    ? "Chargement de l'adresse du gymnase adverse…"
    : sentStatus?.sent
    ? "Renvoyer le message sur Discord"
    : "Envoyer le message sur Discord";

  return (
    <Card
      elevation={2}
      sx={{
        minWidth: 300,
        maxWidth: 400,
        borderLeft: "4px solid",
        borderLeftColor: "primary.main",
        backgroundColor: "action.hover",
        position: "relative",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          p: 1,
          pb: 0.5,
          borderBottom: "1px solid",
          borderBottomColor: "divider",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Message fontSize="small" color="primary" />
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
              Message Discord
            </Typography>
            {hasDiscordChannel && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontSize: "0.7rem", fontStyle: "italic" }}
              >
                Canal: #{channelName || "Canal configure"}
              </Typography>
            )}
          </Box>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            {sentStatus?.sent && (
              <Chip
                label="Envoye"
                size="small"
                color="success"
                variant="outlined"
                sx={{ height: 20, fontSize: "0.65rem" }}
                title={
                  sentStatus.sentAt
                    ? `Envoye le ${new Date(sentStatus.sentAt).toLocaleString("fr-FR")}`
                    : "Message deja envoye"
                }
              />
            )}
            <Tooltip title={sendTooltip}>
              <span>
                <IconButton
                  size="small"
                  onClick={() => onSend(displayedMatchInfo)}
                  disabled={sendDisabled}
                  sx={{ p: 0.5 }}
                  color={sentStatus?.sent ? "warning" : "primary"}
                >
                  {sending ? <CircularProgress size={16} /> : <Send fontSize="small" />}
                </IconButton>
              </span>
            </Tooltip>
          </Box>
          <IconButton
            size="small"
            onClick={() => onClose(teamId)}
            sx={{ p: 0.5 }}
            title="Fermer le message"
          >
            <Close fontSize="small" />
          </IconButton>
        </Box>
      </Box>
      <CardContent sx={{ pt: 1.5, pb: "16px !important" }}>
        <Typography
          variant="body2"
          component="pre"
          sx={{
            whiteSpace: "pre-wrap",
            fontFamily: "monospace",
            fontSize: "0.75rem",
            lineHeight: 1.8,
            m: 0,
            mb: 2,
            color: "text.primary",
          }}
        >
          {displayedMatchInfo}
        </Typography>
        {venueLoading && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
            Chargement de l&apos;adresse du gymnase adverse…
          </Typography>
        )}
        <CustomMessageField
          teamId={teamId}
          value={customMessageValue}
          mentionAnchor={mentionAnchor}
          mentionQuery={mentionQuery}
          discordMembers={discordMembers}
          onChange={onChange}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          onSelectMention={onSelectMention}
        />
      </CardContent>
    </Card>
  );
}
