import { cardTemplate } from "@/lib/ticket-type";

/** The SVG template wallets draw the entry ticket with. */
export function GET() {
  return new Response(new Uint8Array(cardTemplate()), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-cache",
    },
  });
}
