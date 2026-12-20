const MAX_ADDRESS_LENGTH = 240;

export interface VenueDestination {
  address: string;
  latitude: number | null;
  longitude: number | null;
}

export interface VenueNavigationLink {
  id: "device" | "apple" | "waze" | "google" | "osm";
  label: string;
  href: string;
}

function parseCoordinate(
  value: string | null | undefined,
  min: number,
  max: number
): number | null {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return null;
  }
  return parsed;
}

function cleanAddress(value: string | null | undefined): string {
  if (!value) return "";
  return value.replace(/\s+/g, " ").trim().slice(0, MAX_ADDRESS_LENGTH);
}

function hasCoordinates(
  destination: Pick<VenueDestination, "latitude" | "longitude">
): destination is { latitude: number; longitude: number } {
  return destination.latitude !== null && destination.longitude !== null;
}

function destinationQuery(destination: VenueDestination): string {
  if (hasCoordinates(destination)) {
    return `${destination.latitude},${destination.longitude}`;
  }
  return destination.address;
}

export function parseVenueDestination(input: {
  lat?: string | string[] | null;
  lng?: string | string[] | null;
  q?: string | string[] | null;
}): VenueDestination | null {
  const latRaw = Array.isArray(input.lat) ? input.lat[0] : input.lat;
  const lngRaw = Array.isArray(input.lng) ? input.lng[0] : input.lng;
  const qRaw = Array.isArray(input.q) ? input.q[0] : input.q;
  const latitude = parseCoordinate(latRaw, -90, 90);
  const longitude = parseCoordinate(lngRaw, -180, 180);
  const address = cleanAddress(qRaw);

  if (!address && (latitude === null || longitude === null)) {
    return null;
  }

  return {
    address: address || `${latitude}, ${longitude}`,
    latitude: latitude !== null && longitude !== null ? latitude : null,
    longitude: latitude !== null && longitude !== null ? longitude : null,
  };
}

export function buildVenueItineraryPath(destination: VenueDestination): string {
  const params = new URLSearchParams();
  if (hasCoordinates(destination)) {
    params.set("lat", String(destination.latitude));
    params.set("lng", String(destination.longitude));
  }
  if (destination.address) {
    params.set("q", destination.address);
  }
  return `/itineraire?${params.toString()}`;
}

export function buildVenueItineraryUrl(
  origin: string,
  destination: VenueDestination
): string {
  return `${origin.replace(/\/$/, "")}${buildVenueItineraryPath(destination)}`;
}

export function buildVenueNavigationLinks(
  destination: VenueDestination
): VenueNavigationLink[] {
  const query = destinationQuery(destination);
  const encodedQuery = encodeURIComponent(query);
  const links: VenueNavigationLink[] = [];

  if (hasCoordinates(destination)) {
    const label = encodeURIComponent(destination.address);
    links.push({
      id: "device",
      label: "Application GPS du téléphone",
      href: `geo:${destination.latitude},${destination.longitude}?q=${destination.latitude},${destination.longitude}(${label})`,
    });
  }

  links.push(
    {
      id: "apple",
      label: "Plans",
      href: `https://maps.apple.com/?daddr=${encodedQuery}&dirflg=d`,
    },
    {
      id: "waze",
      label: "Waze",
      href: hasCoordinates(destination)
        ? `https://waze.com/ul?ll=${destination.latitude},${destination.longitude}&navigate=yes`
        : `https://waze.com/ul?q=${encodedQuery}&navigate=yes`,
    },
    {
      id: "google",
      label: "Google Maps",
      href: `https://www.google.com/maps/dir/?api=1&destination=${encodedQuery}`,
    },
    {
      id: "osm",
      label: "OpenStreetMap",
      href: hasCoordinates(destination)
        ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=%3B${destination.latitude}%2C${destination.longitude}`
        : `https://www.openstreetmap.org/search?query=${encodedQuery}`,
    }
  );

  return links;
}
