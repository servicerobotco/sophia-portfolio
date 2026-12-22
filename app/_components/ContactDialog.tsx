"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { FIELD_LIMITS } from "../_lib/contact";

const DIALOG_ID = "contact-dialog";
const ERROR_ID = "contact-form-error";
const GENERIC_ERROR = "Message could not be sent.";

/** Lower-case, so the server's field names read back as an ordinary sentence. */
const FIELD_LABELS: Record<string, string> = {
  firstName: "first name",
  lastName: "last name",
  email: "email address",
  message: "message",
};

const namedFields = (fields: string[]) => {
  const labels = fields.map((field) => FIELD_LABELS[field]).filter(Boolean);
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
};

const askToFix = (fields: string[]) => {
  const named = namedFields(fields);
  return named ? `Please check your ${named}.` : "Please complete the required fields.";
};

/**
 * `invalid` is a rejected-but-fixable submission — the visitor corrects a field
 * and tries again. `error` is a failure they cannot do anything about, and is
 * the only state that offers the mailto escape hatch.
 */
type Feedback =
  | { kind: "idle" | "sending" | "sent" }
  | { kind: "invalid"; message: string; fields: string[] }
  | { kind: "error"; message: string };

const readBody = (body: unknown) => {
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  return {
    fields: Array.isArray(record.fields)
      ? record.fields.filter((value): value is string => typeof value === "string")
      : [],
    error: typeof record.error === "string" ? record.error : GENERIC_ERROR,
  };
};

export function ContactTrigger({ children, className = "" }: { children: ReactNode; className?: string }) {
  const openDialog = () => {
    const dialog = document.getElementById(DIALOG_ID);
    if (dialog instanceof HTMLDialogElement) dialog.showModal();
  };

  return <button className={`contact-trigger ${className}`} type="button" onClick={openDialog}>{children}</button>;
}

export function ContactDialog({ email }: { email: string }) {
  const [feedback, setFeedback] = useState<Feedback>({ kind: "idle" });
  const invalidFields = feedback.kind === "invalid" ? feedback.fields : [];

  const submitMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setFeedback({ kind: "sending" });

    const payload = Object.fromEntries(new FormData(form));

    try {
      const response = await fetch("/api/contact/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        form.reset();
        setFeedback({ kind: "sent" });
        return;
      }

      const { fields, error } = readBody(await response.json().catch(() => null));

      // A 400 lists exactly which fields the server rejected. Name them and mark
      // them rather than reporting a fixable typo as an unfixable failure.
      if (response.status === 400 && fields.length > 0) {
        setFeedback({ kind: "invalid", fields, message: askToFix(fields) });
        const offender = form.elements.namedItem(fields[0]);
        if (offender instanceof HTMLElement) offender.focus();
        return;
      }

      setFeedback({ kind: "error", message: error });
    } catch {
      setFeedback({ kind: "error", message: GENERIC_ERROR });
    }
  };

  /** Drop a field's invalid mark the moment the visitor starts correcting it. */
  const clearFieldError = (event: FormEvent<HTMLFormElement>) => {
    if (feedback.kind !== "invalid") return;

    const target: EventTarget = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    if (!feedback.fields.includes(target.name)) return;

    const remaining = feedback.fields.filter((name) => name !== target.name);
    setFeedback(
      remaining.length > 0
        ? { kind: "invalid", fields: remaining, message: askToFix(remaining) }
        : { kind: "idle" },
    );
  };

  const errorProps = (name: string) =>
    invalidFields.includes(name) ? { "aria-invalid": true, "aria-describedby": ERROR_ID } : {};

  return (
    <dialog
      className="contact-dialog"
      id={DIALOG_ID}
      aria-labelledby="contact-dialog-title"
    >
      <form className="dialog-close-form" method="dialog">
        <button className="dialog-close" type="submit" aria-label="Close booking details">Close</button>
      </form>
      <p className="dialog-label">Bookings &amp; inquiries</p>
      <h2 id="contact-dialog-title">Contact Sophia</h2>
      <form className="contact-form" onSubmit={submitMessage} onInput={clearFieldError}>
        <div className="contact-field">
          <label htmlFor="contact-first-name">First name</label>
          <input id="contact-first-name" name="firstName" autoComplete="given-name" required maxLength={FIELD_LIMITS.firstName} {...errorProps("firstName")} />
        </div>
        <div className="contact-field">
          <label htmlFor="contact-last-name">Last name</label>
          <input id="contact-last-name" name="lastName" autoComplete="family-name" required maxLength={FIELD_LIMITS.lastName} {...errorProps("lastName")} />
        </div>
        <div className="contact-field">
          <label htmlFor="contact-email">Email</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={FIELD_LIMITS.email} {...errorProps("email")} />
        </div>
        <div className="contact-field">
          <label htmlFor="contact-phone">Phone number</label>
          <input id="contact-phone" name="phone" type="tel" autoComplete="tel" maxLength={FIELD_LIMITS.phone} />
        </div>
        <div className="contact-field contact-field-wide">
          <label htmlFor="contact-company">Company</label>
          <input id="contact-company" name="company" autoComplete="organization" maxLength={FIELD_LIMITS.company} />
        </div>
        <div className="contact-field contact-field-wide">
          <label htmlFor="contact-message">Message</label>
          <textarea id="contact-message" name="message" required maxLength={FIELD_LIMITS.message} rows={5} {...errorProps("message")} />
        </div>
        <div className="contact-honeypot" aria-hidden="true">
          <label htmlFor="contact-website">Website</label>
          <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" maxLength={FIELD_LIMITS.website} />
        </div>
        <div className="contact-actions contact-field-wide">
          <button className="contact-submit" type="submit" disabled={feedback.kind === "sending"}>
            {feedback.kind === "sending" ? "Sending…" : "Send message"}
          </button>
          {/* Both live regions stay mounted so assistive tech announces the change
              in place — a region inserted at the same moment as its text is
              unreliably announced. */}
          <div className="contact-feedback">
            <p className="contact-status" role="status">{feedback.kind === "sent" ? "Message sent." : ""}</p>
            <p className="contact-status contact-error" id={ERROR_ID} role="alert">
              {feedback.kind === "invalid" ? feedback.message : null}
              {feedback.kind === "error" ? (
                <>{feedback.message} Email <a href={`mailto:${email}`}>{email}</a> instead.</>
              ) : null}
            </p>
          </div>
        </div>
      </form>
      <p className="dialog-email-line">Or email <a className="dialog-email" href={`mailto:${email}`}>{email}</a></p>
    </dialog>
  );
}
