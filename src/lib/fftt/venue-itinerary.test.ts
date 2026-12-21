import {
  buildVenueItineraryPath,
  buildVenueItineraryUrl,
  buildVenueNavigationLinks,
  parseVenueDestination,
} from "./venue-itinerary";

describe("parseVenueDestination", () => {
  it("accepte des coordonnées et une adresse", () => {
    expect(
      parseVenueDestination({
        lat: "48.810014",
        lng: "2.285384",
        q: "STADE MUNICIPAL, 92320 CHATILLON",
      })
    ).toEqual({
      address: "STADE MUNICIPAL, 92320 CHATILLON",
      latitude: 48.810014,
      longitude: 2.285384,
    });
  });

  it("accepte une adresse seule", () => {
    expect(parseVenueDestination({ q: "Gymnase test" })).toEqual({
      address: "Gymnase test",
      latitude: null,
      longitude: null,
    });
  });

  it("rejette une destination vide ou des coordonnées hors bornes", () => {
    expect(parseVenueDestination({})).toBeNull();
    expect(parseVenueDestination({ lat: "120", lng: "2" })).toBeNull();
  });
});

describe("buildVenueItineraryUrl", () => {
  it("construit une URL TeamUp partageable", () => {
    expect(
      buildVenueItineraryUrl("https://teamup.example/", {
        address: "Gymnase test",
        latitude: 48.81,
        longitude: 2.28,
      })
    ).toBe(
      "https://teamup.example/itineraire?lat=48.81&lng=2.28&q=Gymnase+test"
    );
  });

  it("n'ajoute que l'adresse sans coordonnées", () => {
    expect(
      buildVenueItineraryPath({
        address: "Gymnase test",
        latitude: null,
        longitude: null,
      })
    ).toBe("/itineraire?q=Gymnase+test");
  });
});

describe("buildVenueNavigationLinks", () => {
  it("propose le choix d'application GPS à partir des coordonnées", () => {
    const links = buildVenueNavigationLinks({
      address: "STADE MUNICIPAL",
      latitude: 48.810014,
      longitude: 2.285384,
    });
    expect(links.map((link) => link.id)).toEqual([
      "device",
      "apple",
      "waze",
      "google",
      "osm",
    ]);
    expect(links[0]?.href).toContain("geo:48.810014,2.285384");
    expect(links.find((link) => link.id === "apple")?.href).toContain(
      "https://maps.apple.com/?daddr="
    );
    expect(links.find((link) => link.id === "waze")?.href).toBe(
      "https://waze.com/ul?ll=48.810014,2.285384&navigate=yes"
    );
  });
});
