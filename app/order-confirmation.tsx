import QRCode from "qrcode";
import { describeItems, event } from "@/lib/event";
import type { Order } from "@/lib/orders";
import { Icon } from "./icons";
import { BackButton, OrderDialog, PrintButton } from "./order-dialog";
import WalletTicket from "./wallet-ticket";

/** "G · Confirmation — you're in": the ticket with its door QR code. */
export default async function OrderConfirmation({ order }: { order: Order }) {
  const qr = await QRCode.toDataURL(`NEON-NIGHTS:${order.id}:${order.code.replace(/ · /g, "-")}`, {
    width: 360,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#0a0710", light: "#ffffff" },
  });

  return (
    <OrderDialog labelledBy="order-title">
      <div className="confirmation-inner">
        <header>
          <p className="mono-m accent">Order {order.id} · Paid</p>
          <h2 id="order-title" className="confirmation-title">
            You’re in{" "}
            <span className="emoji" aria-hidden="true">
              🪩
            </span>
          </h2>
        </header>

        <article className="door-ticket" aria-label="Your ticket">
          <div className="door-ticket-main">
            <p className="mono-s secondary">Urban Entertainment presents</p>
            <p className="door-ticket-title">Neon Nights</p>
            <dl className="door-facts">
              <div>
                <dt className="mono-s tertiary">Date</dt>
                <dd>{event.dateShort.replace("SA", "Sa")}</dd>
              </div>
              <div>
                <dt className="mono-s tertiary">Doors</dt>
                <dd>23:00</dd>
              </div>
              <div>
                <dt className="mono-s tertiary">Venue</dt>
                <dd>{event.venue}</dd>
              </div>
              <div>
                <dt className="mono-s tertiary">Tickets</dt>
                <dd>{describeItems(order.items)}</dd>
              </div>
            </dl>
            <div className="holder-row">
              <div>
                <p className="mono-s tertiary">Holder</p>
                <p className="strong">{order.name}</p>
              </div>
              <p className="chip chip-ok mono-s">
                <Icon name="shield" size={16} /> 18+ verified · EU Wallet
              </p>
            </div>
          </div>
          <div className="door-ticket-stub">
            <div className="door-qr">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL generated on the server */}
              <img src={qr} alt={`Door QR code for order ${order.id}`} width={175} height={175} />
            </div>
            <p className="mono-m">{order.code}</p>
            <p className="mono-s tertiary">Admit {order.tickets} · scan at the door</p>
          </div>
        </article>

        <WalletTicket />

        <footer className="confirmation-foot">
          <div>
            {/* The design says "Sent to": this demo sends no email. */}
            <p className="strong">Booked for {order.email}</p>
            <p className="body-s secondary">At the door, just show this QR — your age check is already done.</p>
          </div>
          <div className="confirmation-actions">
            <PrintButton />
            <BackButton />
          </div>
        </footer>
      </div>
    </OrderDialog>
  );
}
