import "server-only";

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * SD-JWT VC type metadata of the entry ticket. The credential's `vct` is the
 * URL of this metadata, so a wallet can fetch it and draw the ticket from the
 * guest's own order with the SVG template.
 */

export const TYPE_PATH = "/vct/ticket";
export const TEMPLATE_PATH = `${TYPE_PATH}/card.svg`;

let template: Buffer | undefined;

/** The card template: wallets fill each `{{svg_id}}` with a claim value. */
export function cardTemplate(): Buffer {
  template ??= readFileSync(path.join(process.cwd(), "wallet", "card-template.svg"));
  return template;
}

/**
 * The scheme and host the wallet used to reach this app. The `vct` of the
 * metadata must match the credential's `vct` exactly, so it is built from
 * what the wallet asked for, not from the app's own address.
 */
export function publicOrigin(request: Request): string {
  const url = new URL(request.url);
  const first = (value: string | null) => value?.split(",")[0].trim() || undefined;
  const host = first(request.headers.get("x-forwarded-host")) ?? first(request.headers.get("host")) ?? url.host;
  const proto = first(request.headers.get("x-forwarded-proto")) ?? url.protocol.slice(0, -1);
  return `${proto}://${host}`;
}

type Label = { en: string; de: string };

const label = ({ en, de }: Label) => [
  { locale: "en-US", label: en },
  { locale: "de-DE", label: de },
];

/**
 * Claims with labels, and the `svg_id` of each one the card shows. The event
 * itself is printed on the card, not filled in.
 */
const claims: { path: string[]; label: Label; svgId?: string }[] = [
  { path: ["event"], label: { en: "Event", de: "Veranstaltung" } },
  { path: ["date"], label: { en: "Date", de: "Datum" } },
  { path: ["doors"], label: { en: "Doors", de: "Einlass" } },
  { path: ["venue"], label: { en: "Venue", de: "Ort" } },
  { path: ["holder"], label: { en: "Holder", de: "Name" }, svgId: "holder" },
  { path: ["tickets"], label: { en: "Tickets", de: "Tickets" }, svgId: "tickets" },
  { path: ["admits"], label: { en: "Admits", de: "Personen" } },
  { path: ["order_id"], label: { en: "Order", de: "Bestellung" } },
];

export function ticketTypeMetadata(origin: string) {
  const integrity = `sha256-${createHash("sha256").update(cardTemplate()).digest("base64")}`;
  const rendering = {
    // For wallets that can't draw the template.
    simple: { background_color: "#0a0710", text_color: "#f5f0f8" },
    svg_templates: [
      {
        uri: `${origin}${TEMPLATE_PATH}`,
        "uri#integrity": integrity,
        // No color_scheme: the dark card suits a light and a dark wallet alike.
        properties: { orientation: "landscape", contrast: "normal" },
      },
    ],
  };

  return {
    vct: `${origin}${TYPE_PATH}`,
    name: "Neon Nights entry ticket",
    description: "An entry ticket for Neon Nights, a demo event of Urban Entertainment. Not a real ticket.",
    display: [
      {
        locale: "en-US",
        name: "Neon Nights ticket",
        description: "Entry ticket for Neon Nights at Halle Ost, Berlin",
        rendering,
      },
      {
        locale: "de-DE",
        name: "Neon Nights Ticket",
        description: "Eintrittskarte für Neon Nights in der Halle Ost, Berlin",
        rendering,
      },
    ],
    claims: claims.map((claim) => ({
      path: claim.path,
      display: label(claim.label),
      ...(claim.svgId && { svg_id: claim.svgId }),
    })),
  };
}
