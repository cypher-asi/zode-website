"use client";

import { useState, type FormEvent } from "react";
import styles from "./DeckGate.module.css";

export function DeckGate() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    try {
      const response = await fetch("/deck/enter", {
        method: "POST",
        // Send an Origin for the CSRF check without forwarding the room URL.
        referrerPolicy: "strict-origin",
        mode: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (response.status === 204) {
        window.location.reload();
        return;
      }
      setError(response.status === 400 ? "Enter a valid email address." : "Could not open the deck. Please try again.");
    } catch {
      setError("Could not reach the deck. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <main className={styles.gate}>
      <section aria-labelledby="deck-title" className={styles.card}>
        <p className={styles.brand}>ZODE</p>
        <h1 id="deck-title">Investor deck</h1>
        <p id="deck-disclosure">Enter your email to view the presentation and download the PDF. ZODE records your visits, the slides you view and your active viewing time under this email for its team to review.</p>
        <form method="post" action="/deck/enter" onSubmit={submit}>
          <label htmlFor="deck-email">Email address</label>
          <input id="deck-email" name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={254} aria-describedby="deck-disclosure" />
          <button disabled={pending}>{pending ? "Opening…" : "Open investor deck"}</button>
          <p role="alert" className={styles.error}>{error}</p>
        </form>
      </section>
    </main>
  );
}
