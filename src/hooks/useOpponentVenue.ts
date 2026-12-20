"use client";

import { useEffect, useState } from "react";
import type { Match } from "@/types";
import {
  extractOpponentClubNumber,
  type ClubVenue,
} from "@/lib/fftt/club-venue";

const venueCache = new Map<string, ClubVenue | null>();
const inflight = new Map<string, Promise<ClubVenue | null>>();

async function loadClubVenue(clubNumber: string): Promise<ClubVenue | null> {
  if (venueCache.has(clubNumber)) {
    return venueCache.get(clubNumber) ?? null;
  }
  const pending = inflight.get(clubNumber);
  if (pending) {
    return pending;
  }

  const request = fetch(`/api/fftt/club-venue?club=${encodeURIComponent(clubNumber)}`, {
    method: "GET",
    credentials: "include",
  })
    .then(async (response) => {
      if (response.status === 404) {
        venueCache.set(clubNumber, null);
        return null;
      }
      if (!response.ok) {
        throw new Error("Impossible de charger l'adresse du gymnase");
      }
      const payload = (await response.json()) as { venue?: ClubVenue };
      const venue = payload.venue ?? null;
      venueCache.set(clubNumber, venue);
      return venue;
    })
    .finally(() => {
      inflight.delete(clubNumber);
    });

  inflight.set(clubNumber, request);
  return request;
}

export function useOpponentVenue(match: Match | null): {
  venue: ClubVenue | null;
  loading: boolean;
} {
  const clubNumber =
    match && !match.isHome && !match.isExempt
      ? extractOpponentClubNumber(match.lienDetails || match.ffttId)
      : null;

  const [venue, setVenue] = useState<ClubVenue | null>(
    clubNumber ? venueCache.get(clubNumber) ?? null : null
  );
  const [loading, setLoading] = useState(Boolean(clubNumber && !venueCache.has(clubNumber)));

  useEffect(() => {
    if (!clubNumber) {
      setVenue(null);
      setLoading(false);
      return;
    }

    if (venueCache.has(clubNumber)) {
      setVenue(venueCache.get(clubNumber) ?? null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    loadClubVenue(clubNumber)
      .then((result) => {
        if (!cancelled) {
          setVenue(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setVenue(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clubNumber]);

  return { venue, loading };
}
