"use client";

import { useEffect, useState } from "react";
import { useCountdown } from "./age-gate";
import { Icon } from "./icons";

type Started = { qr: string; uri: string; expiresAt: string };
type Phase = "idle" | "starting" | "ready" | "done" | "failed";

/**
 * "Add to wallet": offers the entry ticket as a credential. The server keeps
 * EUDIPLO's session to itself; this panel only shows the QR code and polls.
 */
export default function WalletTicket() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [started, setStarted] = useState<Started>();
  const [message, setMessage] = useState<string>();
  const remaining = useCountdown(phase === "ready" ? started?.expiresAt : undefined);

  useEffect(() => {
    if (phase !== "ready") return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      if (stopped) return;
      try {
        const res = await fetch("/api/ticket-credential", { cache: "no-store" });
        const body = (await res.json()) as { state: "pending" | "done" | "failed" | "expired"; message?: string };
        if (stopped) return;
        if (body.state !== "pending") {
          setMessage(body.message);
          setPhase(body.state === "done" ? "done" : "failed");
          return;
        }
      } catch {
        // Try again on the next tick.
      }
      timer = setTimeout(poll, 2000);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [phase]);

  async function start() {
    setPhase("starting");
    setMessage(undefined);
    try {
      const res = await fetch("/api/ticket-credential", { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setStarted(body as Started);
      setPhase("ready");
    } catch (error) {
      setMessage(error instanceof Error && error.message ? error.message : "This is unavailable right now.");
      setPhase("failed");
    }
  }

  return (
    <section className="wallet-ticket" aria-labelledby="wallet-ticket-title">
      <div className="wallet-ticket-copy">
        <p className="mono-s accent">EU Digital Identity Wallet</p>
        <h3 id="wallet-ticket-title" className="wallet-ticket-title">
          Add your ticket to your wallet
        </h3>
        <p className="body-s secondary">
          One scan, and your ticket sits in your EU Digital Identity Wallet, next to your ID.
        </p>
      </div>

      <div className="wallet-ticket-action" aria-live="polite">
        {phase === "ready" && started ? (
          <>
            <div className="wallet-ticket-qr">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL from the server */}
              <img src={started.qr} alt="QR code to add the ticket to your EU Digital Identity Wallet" width={160} height={160} />
            </div>
            <div className="wallet-ticket-side">
              <p className="mono-s tertiary timer" role="status">
                <Icon name="clock" size={14} /> Single use · expires in {remaining}
              </p>
              <a className="same-device" href={started.uri}>
                <Icon name="phone" size={18} />
                <span className="secondary">Wallet on this phone?</span>
                <span className="open-it">Open it</span>
              </a>
            </div>
          </>
        ) : phase === "done" ? (
          <>
            <p className="chip chip-ok mono-s">
              <Icon name="check" size={16} /> {message ?? "Your ticket is in your wallet."}
            </p>
            <button type="button" className="link-btn" onClick={start}>
              Add it again
            </button>
          </>
        ) : phase === "failed" ? (
          <>
            <p className="body-s secondary" role="alert">
              <Icon name="alert" size={16} /> {message ?? "Something went wrong."}
            </p>
            <button type="button" className="btn btn-ghost" onClick={start}>
              Try again
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" onClick={start} disabled={phase === "starting"}>
            <Icon name="wallet" size={20} /> {phase === "starting" ? "Preparing…" : "Add to wallet"}
          </button>
        )}
      </div>
    </section>
  );
}
