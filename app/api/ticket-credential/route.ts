import QRCode from "qrcode";
import { cookies } from "next/headers";
import { createTicketOffer, getSession } from "@/lib/eudiplo";
import { describeItems, event } from "@/lib/event";
import { getOrder, ORDER_COOKIE } from "@/lib/orders";

const OFFER_LIFETIME_SECONDS = 600;

/** The order of this browser: only the browser that bought the tickets gets them into a wallet. */
async function currentOrder() {
  return getOrder((await cookies()).get(ORDER_COOKIE)?.value);
}

/** Offers the entry ticket to the guest's wallet. */
export async function POST() {
  const order = await currentOrder();
  if (!order) return Response.json({ error: "No order found." }, { status: 404 });

  try {
    const offer = await createTicketOffer(
      {
        event: event.title,
        date: event.isoDate,
        doors: event.doorsAt,
        venue: `${event.venue}, ${event.city}`,
        // Capitals, as printed on a ticket and on the wallet card.
        holder: order.name.toUpperCase(),
        tickets: describeItems(order.items).toUpperCase(),
        admits: order.tickets,
        order_id: order.id,
      },
      OFFER_LIFETIME_SECONDS,
    );
    const expiresAt = Date.now() + OFFER_LIFETIME_SECONDS * 1000;
    order.walletOffer = { sessionId: offer.session, expiresAt };
    const qr = await QRCode.toDataURL(offer.uri, { width: 320, margin: 2, errorCorrectionLevel: "M" });
    return Response.json({ qr, uri: offer.uri, expiresAt: new Date(expiresAt).toISOString() });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Adding the ticket to your wallet is unavailable right now." }, { status: 502 });
  }
}

/** Reports whether the wallet has picked up the ticket. */
export async function GET() {
  const offer = (await currentOrder())?.walletOffer;
  if (!offer) return Response.json({ state: "failed", message: "Please try again." });

  try {
    const session = await getSession(offer.sessionId);
    if (session.status === "fetched" || session.status === "completed") {
      return Response.json({ state: "done", message: "Your ticket is in your wallet." });
    }
    if (session.status === "failed") return Response.json({ state: "failed", message: "Your wallet reported an error." });
    if (session.status === "expired" || Date.now() > offer.expiresAt + 5_000) {
      return Response.json({ state: "expired", message: "The code expired. Please try again." });
    }
    return Response.json({ state: "pending" });
  } catch (error) {
    console.error(error);
    return Response.json({ state: "pending" });
  }
}
