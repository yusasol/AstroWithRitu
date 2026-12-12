"use client";

import { FormEvent, useState } from "react";

export function FeedbackForm() {
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setStatus("");
    const form = new FormData(event.currentTarget);
    const consentToPublish = form.get("consentToPublish") === "on";
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name") || ""),
          contact: String(form.get("contact") || ""),
          review: String(form.get("review") || ""),
          rating: Number(form.get("rating")),
          consentToPublish,
          website: String(form.get("website") || ""),
        }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not submit feedback.");
      event.currentTarget.reset();
      setStatus(consentToPublish
        ? "Thank you. Your feedback stays private until Ritu reviews it for publication."
        : "Thank you. Your feedback will stay private.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not submit feedback.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="feedback-form" onSubmit={submit}>
      <label>Your name<input name="name" maxLength={100} required /></label>
      <label>Contact (optional)<input name="contact" maxLength={160} /></label>
      <label>Rating<select name="rating" defaultValue="5"><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Helpful</option><option value="2">2</option><option value="1">1</option></select></label>
      <label>Your feedback<textarea name="review" rows={4} maxLength={1200} required /></label>
      <label className="consent-row"><input type="checkbox" name="consentToPublish" /><span>Optional: I agree that Ritu may publish this feedback with my name after review. Leave this unchecked to keep it private.</span></label>
      <label className="feedback-trap">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <button className="button" disabled={sending}>{sending ? "Sending…" : "Submit feedback"}</button>
      <p role="status" className="form-status">{status}</p>
    </form>
  );
}
