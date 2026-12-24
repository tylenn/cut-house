"use server";

import { client } from "@/sanity/lib/client";
import { INQUIRY_RECIPIENT_QUERY } from "@/sanity/lib/queries";

export type InquiryState =
  | { status: "idle" }
  | { status: "sent" }
  | {
      status: "error";
      message: string;
      /** What the visitor typed, so a failed send does not cost them it. */
      values: Record<string, string>;
    };

const FIELDS = {
  name: { label: "Name", max: 200, required: true },
  email: { label: "Email", max: 320, required: true },
  company: { label: "Company / agency", max: 200, required: false },
  description: { label: "Project", max: 5000, required: true },
  source: { label: "Heard about Cut House", max: 500, required: false },
} as const;

type Field = keyof typeof FIELDS;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sends an inquiry to the contact email in Site settings, through Resend.
 *
 * Needs RESEND_API_KEY in the deployment's environment. Until a sending domain
 * is verified with Resend, mail goes from onboarding@resend.dev, which Resend
 * only delivers to the address the Resend account was opened with — so that
 * account should be opened with the contact email. INQUIRY_FROM overrides the
 * sender once a domain is verified; INQUIRY_TO overrides the recipient.
 */
export async function sendInquiry(
  _previous: InquiryState,
  formData: FormData,
): Promise<InquiryState> {
  const values = Object.fromEntries(
    (Object.keys(FIELDS) as Field[]).map((key) => [
      key,
      String(formData.get(key) ?? "").trim(),
    ]),
  ) as Record<Field, string>;

  // A field people cannot see: anything in it came from a bot. Answer as if it
  // worked, so the bot learns nothing.
  if (String(formData.get("website") ?? "").trim()) {
    return { status: "sent" };
  }

  for (const key of Object.keys(FIELDS) as Field[]) {
    const { label, max, required } = FIELDS[key];
    if (required && !values[key]) {
      return { status: "error", message: `${label} is required.`, values };
    }
    if (values[key].length > max) {
      return { status: "error", message: `${label} is too long.`, values };
    }
  }

  if (!EMAIL.test(values.email)) {
    return {
      status: "error",
      message: "That email address does not look right.",
      values,
    };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to =
    process.env.INQUIRY_TO ||
    (await client.fetch(INQUIRY_RECIPIENT_QUERY).catch(() => null));

  if (!apiKey || !to) {
    console.error(
      "Inquiry not sent: RESEND_API_KEY or a recipient email is missing.",
    );
    return {
      status: "error",
      message: "The form is not connected yet.",
      values,
    };
  }

  const text = (Object.keys(FIELDS) as Field[])
    .filter((key) => values[key])
    .map((key) => `${FIELDS[key].label}:\n${values[key]}`)
    .join("\n\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.INQUIRY_FROM || "Cut House <onboarding@resend.dev>",
        to: [to],
        reply_to: values.email,
        subject: `Inquiry from ${values.name}`,
        text,
      }),
    });

    if (!response.ok) {
      console.error("Inquiry not sent:", response.status, await response.text());
      return {
        status: "error",
        message: "Something went wrong sending that. Please try again.",
        values,
      };
    }
  } catch (error) {
    console.error("Inquiry not sent:", error);
    return {
      status: "error",
      message: "Something went wrong sending that. Please try again.",
      values,
    };
  }

  return { status: "sent" };
}
