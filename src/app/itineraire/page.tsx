import { pageMetadata } from "@/lib/seo/page-metadata";
import { VenueItineraryPanel } from "@/components/fftt/VenueItineraryPanel";
import { parseVenueDestination } from "@/lib/fftt/venue-itinerary";

export const metadata = pageMetadata("Itinéraire");

interface ItinerairePageProps {
  searchParams: Promise<{
    lat?: string | string[];
    lng?: string | string[];
    q?: string | string[];
  }>;
}

export default async function ItinerairePage({ searchParams }: ItinerairePageProps) {
  const params = await searchParams;
  const destination = parseVenueDestination(params);
  return <VenueItineraryPanel destination={destination} />;
}
