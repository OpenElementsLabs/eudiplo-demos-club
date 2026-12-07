"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { event } from "@/lib/event";
import { Icon } from "./icons";

type Started = { qr: string; sameDeviceUri?: string; expiresAt: string };
type State =
  | "idle"
  | "starting"
  | "pending"
  | "verified"
  | "failed"
  | "expired";

const steps = ["Scan the code", "Approve in your wallet", "Tickets unlock"];
const withheld = ["Name", "Date of birth", "Address", "Photo", "ID number"];

function Stepper({ active }: { active: 0 | 1 | 2 }) {
  return (
    <ol className="stepper" aria-label="Progress">
      {steps.map((label, i) => (
        <li key={label} className={i < active ? "step done" : i === active ? "step active" : "step"} aria-current={i === active ? "step" : undefined}>
          <span className="step-badge">{i < active ? <Icon name="check" size={14} /> : i + 1}</span>
          <span className="step-label">{label}</span>
        </li>
      ))}
    </ol>
  );
}

export function useCountdown(expiresAt: string | undefined) {
  const [left, setLeft] = useState<number>();
  useEffect(() => {
    if (!expiresAt) return;
    const target = Date.parse(expiresAt);
    const tick = () => setLeft(Math.max(0, Math.round((target - Date.now()) / 1000)));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [expiresAt]);
  if (left === undefined) return "--:--";
  return `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
}

function Modal({ onClose, labelledBy, size, children }: { onClose: () => void; labelledBy: string; size: "wide" | "narrow"; children: React.ReactNode }) {
  return (
    <dialog
      className={`modal modal-${size}`}
      aria-labelledby={labelledBy}
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {children}
    </dialog>
  );
}

export default function AgeGate() {
  const router = useRouter();
  const [state, setState] = useState<State>("idle");
  const [started, setStarted] = useState<Started>();
  const [message, setMessage] = useState<string>();
  const [unavailable, setUnavailable] = useState(false);
  const remaining = useCountdown(state === "pending" ? started?.expiresAt : undefined);

  useEffect(() => {
    if (state !== "pending") return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      if (stopped) return;
      try {
        const res = await fetch("/api/age-check", { cache: "no-store" });
        const body = (await res.json()) as {
          state: State | "none";
          message?: string;
        };
        if (stopped) return;
        if (body.state === "verified") {
          setState("verified");
          router.refresh();
          router.push("/club#tickets");
          return;
        }
        if (body.state === "failed" || body.state === "expired") {
          setState(body.state);
          setMessage(body.message);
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
  }, [state, router]);

  async function start() {
    setState("starting");
    setMessage(undefined);
    setUnavailable(false);
    try {
      const res = await fetch("/api/age-check", { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setStarted(body as Started);
      setState("pending");
    } catch (error) {
      setUnavailable(true);
      setState("failed");
      setMessage(
        error instanceof Error && error.message
          ? error.message
          : "The age check is unavailable right now.",
      );
    }
  }

  const close = () => setState("idle");

  return (
    <>
      <div className="nudge">
        <span className="nudge-icon"><Icon name="shield" size={28} /></span>
        <div className="nudge-copy">
          <p className="strong">Verify first — tickets unlock in about 10 seconds</p>
          <p className="body-s secondary">One scan with your EU Digital Identity Wallet. We only learn that you’re 18+.</p>
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={start} disabled={state === "starting"}>
          Verify age with EU Wallet <Icon name="arrow-right" size={20} />
        </button>
      </div>

      {state === "pending" && started && (
        <Modal onClose={close} labelledBy="gate-title" size="wide">
          <div className="modal-header">
            <Stepper active={0} />
            <button type="button" className="icon-btn" onClick={close} aria-label="Close">
              <Icon name="close" size={18} />
            </button>
          </div>
          <div className="modal-body">
            <div className="scan-col">
              <div className="qr-frame">
                <span className="bracket bracket-tl" />
                <span className="bracket bracket-tr" />
                <span className="bracket bracket-bl" />
                <span className="bracket bracket-br" />
                <div className="qr-tile">
                  {/* eslint-disable-next-line @next/next/no-img-element -- data URL from the server */}
                  <img src={started.qr} alt="QR code for the age check. Scan it with your EU Digital Identity Wallet." width={240} height={240} />
                  <span className="qr-badge"><Icon name="wallet" size={22} /></span>
                </div>
                <span className="scan-line" aria-hidden="true" />
              </div>
              <p className="body-s secondary center">
                Open your EU Digital Identity Wallet<br />and scan this code
              </p>
              {started.sameDeviceUri && (
                <a className="same-device" href={started.sameDeviceUri}>
                  <Icon name="phone" size={18} />
                  <span className="secondary">Wallet on this phone?</span>
                  <span className="open-it">Open it</span>
                  <Icon name="arrow-right" size={16} />
                </a>
              )}
              <p className="mono-s tertiary timer" role="status">
                <Icon name="clock" size={14} /> Code expires in {remaining}
              </p>
            </div>
            <div className="explain-col">
              <p className="mono-m accent">Age check · 18+</p>
              <h2 id="gate-title" className="display-modal">Verify you’re 18+ with your EU Digital Identity Wallet</h2>
              <p className="body-m secondary">
                {event.name.charAt(0) + event.name.slice(1).toLowerCase()} is 18+. No ID upload, no selfie, no account — one scan and your tickets unlock. Takes about ten seconds.
              </p>
              <div className="promise">
                <Icon name="shield" size={28} />
                <p>We only learn that you’re 18+.<br />Never your name, never your birthday.</p>
              </div>
              <div className="shared">
                <div className="shared-col">
                  <p className="mono-s secondary">Shared with Urban</p>
                  <p className="claim">
                    <Icon name="check" size={18} /> <strong>Over 18</strong> <span className="tag">Yes</span>
                  </p>
                </div>
                <div className="shared-col">
                  <p className="mono-s secondary">Stays in your wallet</p>
                  <ul className="withheld">
                    {withheld.map((item) => (
                      <li key={item}><Icon name="eye-off" size={12} /> <s>{item}</s></li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="mono-s tertiary">EU Digital Identity Wallet · eIDAS 2.0 · Verified by EUDIPLO</p>
            </div>
          </div>
        </Modal>
      )}

      {(state === "starting" || state === "verified") && (
        <Modal onClose={close} labelledBy="gate-title" size="narrow">
          <div className="verifying" role="status">
            <div className="rings" aria-hidden="true">
              <span className="ring ring-outer" />
              <span className="ring ring-mid" />
              <span className="ring ring-inner"><span className="ring-core"><Icon name="phone" size={28} /></span></span>
            </div>
            <h2 id="gate-title" className="display-modal center">{state === "verified" ? "You’re 18+" : "Verifying…"}</h2>
            <p className="body-s secondary center">
              {state === "verified"
                ? "Age confirmed. Taking you to the tickets…"
                : "Getting your age check ready. This takes a moment."}
            </p>
            <Stepper active={state === "verified" ? 2 : 0} />
            <p className="body-s secondary center privacy-line">
              <Icon name="shield" size={14} /> We only learn that you’re 18+. Never your name, never your birthday.
            </p>
            {state === "starting" && (
              <button type="button" className="link-btn" onClick={close}>Cancel</button>
            )}
          </div>
        </Modal>
      )}

      {(state === "failed" || state === "expired") && (
        <Modal onClose={close} labelledBy="gate-title" size="narrow">
          <div className="error-tape" aria-hidden="true">
            <span>{"See you on your 18th  ✕  ".repeat(8)}</span>
          </div>
          <div className="error-body" role="alert">
            <p className="mono-s accent error-kicker">
              <span className="alert-badge"><Icon name="alert" size={18} /></span>
              {state === "expired" ? "Age check · Code expired" : unavailable ? "Age check · Unavailable" : "Age check · Not passed"}
            </p>
            <h2 id="gate-title" className="display-modal">
              {state === "expired"
                ? "That code ran out of time."
                : unavailable
                  ? "We couldn’t start the age check."
                  : "Your ID doesn’t show that you’re 18 or older."}
            </h2>
            <p className="body-m secondary">
              {state === "failed" && !unavailable
                ? `So we can’t sell you a ticket for ${event.name.charAt(0) + event.name.slice(1).toLowerCase()}. That’s the house rule at ${event.venue} — no exceptions, no hard feelings.`
                : message ?? "We couldn't verify your age."}
            </p>
            <div className="note">
              <Icon name="shield" size={16} />
              <p className="body-s secondary">
                {state === "failed" && !unavailable && message
                  ? `${message} Nothing was stored — we still don’t know your name or birthday.`
                  : "Nothing was stored. We still don’t know your name or birthday."}
              </p>
            </div>
            <p className="body-s tertiary">Think that’s wrong? Make sure the ID in your wallet is up to date, then try again.</p>
            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={close}>Back to {event.name.charAt(0) + event.name.slice(1).toLowerCase()}</button>
              <button type="button" className="btn btn-ghost" onClick={start}>Try again</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
