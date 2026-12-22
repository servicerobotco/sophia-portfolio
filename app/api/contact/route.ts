import { Resend } from "resend";
import { CONTACT_EMAIL, FIELD_LIMITS } from "../../_lib/contact";

/** Resend's shared sender. Works on the free tier with no domain of your own. */
const FALLBACK_FROM = "onboarding@resend.dev";

/** The form posts ~3 KB at most; anything larger is not a booking enquiry. */
const MAX_BODY_BYTES = 16 * 1024;

/** Best-effort, per-instance throttle so a bot cannot burn the free send quota. */
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const recentSends = new Map<string, number[]>();

const rateLimited = (key: string) => {
  const now = Date.now();
  const hits = (recentSends.get(key) ?? []).filter((at) => now - at < RATE_WINDOW_MS);
  hits.push(now);
  recentSends.set(key, hits);

  if (recentSends.size > 500) {
    for (const [id, times] of recentSends) {
      if (times.every((at) => now - at >= RATE_WINDOW_MS)) recentSends.delete(id);
    }
  }

  return hits.length > RATE_MAX;
};

/** Tab and newline survive inside the message body; nothing else does. */
const KEEP_IN_MESSAGE = new Set([0x09, 0x0a]);

const stripControl = (value: string, multiline: boolean) => {
  let out = "";
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (code > 0x1f && code !== 0x7f) out += char;
    else if (multiline) {
      if (KEEP_IN_MESSAGE.has(code)) out += char;
    } else out += " ";
  }
  return out;
};

/**
 * Trim to the shared limit and drop control characters. Single-line fields also
 * collapse whitespace, which is what stops a newline in `firstName` from
 * injecting extra lines into the subject.
 */
const clean = (value: unknown, limit: number, multiline = false) => {
  if (typeof value !== "string") return "";
  const stripped = stripControl(value, multiline);
  const collapsed = multiline ? stripped : stripped.replace(/\s+/g, " ");
  return collapsed.trim().slice(0, limit);
};

/**
 * A deliverable public address: one `@`, a dot in the domain, and a TLD of two
 * or more *letters* in any script — `\p{L}` rather than `[A-Za-z]` so a real
 * internationalised TLD (`.рф`, `.中国`) is not rejected as a typo.
 */
const validEmail = (email: string) =>
  email.length <= FIELD_LIMITS.email && /^[^\s@,;:<>"]+@[^\s@,;:<>"]+\.\p{L}{2,}$/u.test(email);

export async function POST(request: Request) {
  const declaredSize = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredSize) && declaredSize > MAX_BODY_BYTES) {
    return Response.json({ error: "Message is too long." }, { status: 413 });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return Response.json({ error: "Message is too long." }, { status: 413 });
  }

  let body: Record<string, unknown>;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  // Bots fill every field they find. Accept silently so they do not retry, and
  // return before the Resend client is ever constructed.
  if (clean(body.website, FIELD_LIMITS.website)) {
    return Response.json({ ok: true });
  }

  const firstName = clean(body.firstName, FIELD_LIMITS.firstName);
  const lastName = clean(body.lastName, FIELD_LIMITS.lastName);
  const email = clean(body.email, FIELD_LIMITS.email);
  const phone = clean(body.phone, FIELD_LIMITS.phone);
  const company = clean(body.company, FIELD_LIMITS.company);
  const message = clean(body.message, FIELD_LIMITS.message, true);

  const missing: string[] = [];
  if (!firstName) missing.push("firstName");
  if (!lastName) missing.push("lastName");
  if (!validEmail(email)) missing.push("email");
  if (!message) missing.push("message");

  if (missing.length > 0) {
    return Response.json(
      { error: "Please complete the required fields.", fields: missing },
      { status: 400 },
    );
  }

  const clientKey =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    email;

  if (rateLimited(clientKey)) {
    return Response.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Contact delivery is unavailable." }, { status: 503 });
  }

  // A verified domain sends as contact@<domain>; without one, Resend's free
  // shared sender still delivers to the account owner's inbox.
  const domain = process.env.RESEND_EMAIL_DOMAIN?.trim();
  const from = `Sophia Portfolio <${domain ? `contact@${domain}` : FALLBACK_FROM}>`;
  // Test-redirect hook: point deliveries at delivered@resend.dev to exercise the
  // real send path without mailing a real person.
  const to = process.env.RESEND_TO?.trim() || CONTACT_EMAIL;

  const lines = [
    `Name: ${firstName} ${lastName}`,
    `Email: ${email}`,
    `Phone: ${phone || "Not provided"}`,
    `Company: ${company || "Not provided"}`,
    "",
    "Message:",
    message,
  ];

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: [to],
      replyTo: email,
      subject: `Portfolio inquiry — ${firstName} ${lastName}`,
      text: lines.join("\n"),
    });

    if (error) {
      console.error("Contact form delivery failed", error.name);
      return Response.json({ error: "Message could not be sent." }, { status: 502 });
    }
  } catch (error) {
    console.error("Contact form delivery threw", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ error: "Message could not be sent." }, { status: 502 });
  }

  return Response.json({ ok: true });
}
