"use client";

import { useActionState } from "react";

import { sendInquiry, type InquiryState } from "./actions";

const FIELDS = [
  { name: "name", label: "Name", type: "text", required: true, autoComplete: "name" },
  { name: "email", label: "E-mail", type: "email", required: true, autoComplete: "email" },
  { name: "company", label: "Company / Agency", type: "text", required: false, autoComplete: "organization" },
  { name: "description", label: "Description of the project", type: "textarea", required: true },
  { name: "source", label: "How did you hear about Cut House?", type: "text", required: false },
] as const;

const INITIAL: InquiryState = { status: "idle" };

/**
 * The inquiry form. Each label sits on its line until the field is used, then
 * steps up out of the way (see .inquire-field in globals.css).
 */
export function InquireForm() {
  const [state, action, pending] = useActionState(sendInquiry, INITIAL);

  if (state.status === "sent") {
    return (
      <p className="inquire-sent" role="status">
        Thank you. Your inquiry has been sent.
      </p>
    );
  }

  const values = state.status === "error" ? state.values : {};

  return (
    <form action={action} className="inquire-form">
      {FIELDS.map((field) => (
        <label key={field.name} className="inquire-field">
          {field.type === "textarea" ? (
            <textarea
              name={field.name}
              required={field.required}
              rows={1}
              placeholder=" "
              defaultValue={values[field.name]}
            />
          ) : (
            <input
              name={field.name}
              type={field.type}
              required={field.required}
              placeholder=" "
              autoComplete={"autoComplete" in field ? field.autoComplete : "off"}
              defaultValue={values[field.name]}
            />
          )}
          <span className="inquire-label">{field.label}</span>
        </label>
      ))}

      {/* Hidden from people; bots that fill every field give themselves away. */}
      <div aria-hidden className="inquire-trap">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="inquire-actions">
        <button type="submit" disabled={pending} className="inquire-submit">
          {pending ? "submitting" : "submit"}
        </button>
        {state.status === "error" ? (
          <p className="inquire-error" role="alert">
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
