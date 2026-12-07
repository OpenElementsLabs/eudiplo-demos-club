import { publicOrigin, ticketTypeMetadata } from "@/lib/ticket-type";

/** The type metadata of the entry ticket, at the URL that is its `vct`. */
export function GET(request: Request) {
  return Response.json(ticketTypeMetadata(publicOrigin(request)), {
    headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache" },
  });
}
