export const event = {
  name: "NEON NIGHTS",
  /** The name in the ticket credential. */
  title: "Neon Nights",
  tagline: "Techno all-nighter · 18+ only",
  date: "Saturday, 12 December 2026",
  dateShort: "SA 12.12.26",
  /** The ticket credential's `date` and `doors`. */
  isoDate: "2026-12-12",
  doorsAt: "23:00",
  doors: "23:00 → open end",
  doorsNote: "Last entry 04:00",
  venue: "Halle Ost",
  city: "Berlin",
  address: "Köpenicker Str. 112, 10179 Berlin",
  lineup: ["Mila Kováč", "Oskar Lindqvist", "Nadia Ferré", "Kalt & Klar (live)"],
  /** "From €16": the cheapest tier. */
  priceEur: 16,
  bookingFeeEur: 3,
  /** Tickets per order, all tiers together. */
  maxPerOrder: 4,
};

export const tiers = [
  {
    id: "early",
    no: "01 — Early",
    flag: "41 left",
    name: "Early Entry",
    blurb: "For the opening set and the shortest queue.",
    perks: ["Entry until 00:30", "Mobile ticket, no print"],
    priceEur: 16,
  },
  {
    id: "regular",
    no: "02 — Regular",
    flag: "Most picked",
    name: "Regular",
    blurb: "The full night, whenever you arrive.",
    perks: ["Entry all night", "One re-entry before 04:00"],
    priceEur: 22,
  },
  {
    id: "night-plus",
    no: "03 — Night+",
    name: "Night+",
    blurb: "All night, fast lane, coat sorted.",
    perks: ["Entry all night", "Fast lane at the door", "Cloakroom included"],
    priceEur: 34,
  },
] as const;

export type Tier = (typeof tiers)[number];
export type TierId = Tier["id"];

export const paymentMethods = ["Card", "PayPal", "SEPA"] as const;

/** "€44.00" */
export const euro = (amount: number) => `€${amount.toFixed(2)}`;

/** "2 × Regular", "1 × Early Entry + 2 × Night+" */
export function describeItems(items: { tierId: TierId; quantity: number }[]) {
  return items
    .filter((item) => item.quantity > 0)
    .map((item) => `${item.quantity} × ${tiers.find((tier) => tier.id === item.tierId)?.name ?? item.tierId}`)
    .join(" + ");
}
