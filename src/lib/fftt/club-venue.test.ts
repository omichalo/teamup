import {
  appendAwayVenueToDiscordMessage,
  extractOpponentClubNumber,
  formatClubVenueAddress,
  toClubVenue,
} from "./club-venue";

describe("extractOpponentClubNumber", () => {
  it("prend le club qui n'est pas SQY, même si les clubnum sont inversés", () => {
    expect(
      extractOpponentClubNumber(
        "renc_id=1&clubnum_1=08781477&clubnum_2=11820008"
      )
    ).toBe("11820008");
    expect(
      extractOpponentClubNumber(
        "renc_id=1&clubnum_1=13830029&clubnum_2=08781477"
      )
    ).toBe("13830029");
  });

  it("ignore un exempt sans club adverse", () => {
    expect(
      extractOpponentClubNumber("renc_id=1&clubnum_1=08781477&clubnum_2=")
    ).toBeNull();
  });
});

describe("formatClubVenueAddress", () => {
  it("assemble salle, rues et ville", () => {
    expect(
      formatClubVenueAddress({
        nomSalle: "Gymnase Eric SRECKI",
        adresseSalle1: "152, rue Danton",
        codePostaleSalle: "92300",
        villeSalle: "LEVALLOIS PERRET",
      })
    ).toBe("Gymnase Eric SRECKI, 152, rue Danton, 92300 LEVALLOIS PERRET");
  });
});

describe("toClubVenue", () => {
  it("retourne null sans adresse exploitable", () => {
    expect(toClubVenue("11820008", { nom: "Club" })).toBeNull();
  });
});

describe("appendAwayVenueToDiscordMessage", () => {
  const message = [
    "E3 – Régionale 1 – LEVALLOIS SPORT 5",
    "Montigny",
    "Vendredi – Extérieur",
    "🔹 Alice Martin",
  ].join("\n");

  it("insère l'adresse et l'itinéraire après la ligne Extérieur", () => {
    const venue = toClubVenue("08921458", {
      nom: "LEVALLOIS SPORTING CLUB TT",
      nomSalle: "Gymnase Eric SRECKI",
      adresseSalle1: "152, rue Danton",
      codePostaleSalle: "92300",
      villeSalle: "LEVALLOIS PERRET",
      latitude: 48.896309,
      longitude: 2.278291,
    });
    expect(
      appendAwayVenueToDiscordMessage(
        message,
        venue,
        "https://teamup.example/itineraire?lat=48.896309&lng=2.278291&q=Gymnase"
      )
    ).toBe(
      [
        "E3 – Régionale 1 – LEVALLOIS SPORT 5",
        "Montigny",
        "Vendredi – Extérieur",
        "Gymnase Eric SRECKI, 152, rue Danton, 92300 LEVALLOIS PERRET",
        "Itinéraire : https://teamup.example/itineraire?lat=48.896309&lng=2.278291&q=Gymnase",
        "🔹 Alice Martin",
      ].join("\n")
    );
  });

  it("laisse le message inchangé sans adresse", () => {
    expect(appendAwayVenueToDiscordMessage(message, null)).toBe(message);
  });
});
