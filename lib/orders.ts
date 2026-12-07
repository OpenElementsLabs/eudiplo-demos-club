import "server-only";
import { randomInt } from "node:crypto";
import type { TierId } from "./event";

/**
 * Demo orders, kept in memory: fine for a single-process demo, lost on
 * restart. No payment is taken.
 */
export type Order = {
  id: string; // NN-2611-0482
  code: string; // NN26 · 7QK4 · X9RM, printed under the QR code
  name: string;
  email: string;
  method: string;
  items: { tierId: TierId; quantity: number }[];
  tickets: number;
  total: number;
  /** EUDIPLO session of the wallet ticket offer (server only). */
  walletOffer?: { sessionId: string; expiresAt: number };
};

const store: Map<string, Order> = ((globalThis as { __urbanOrders?: Map<string, Order> }).__urbanOrders ??= new Map());

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const chunk = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export const ORDER_COOKIE = "ue_order";

export function createOrder(order: Omit<Order, "id" | "code">) {
  const now = new Date();
  const ddmm = `${String(now.getDate()).padStart(2, "0")}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const saved: Order = {
    ...order,
    id: `NN-${ddmm}-${String(randomInt(10_000)).padStart(4, "0")}`,
    code: `NN26 · ${chunk()} · ${chunk()}`,
  };
  store.set(saved.id, saved);
  return saved;
}

export const getOrder = (id: string | undefined) => (id ? store.get(id) : undefined);
