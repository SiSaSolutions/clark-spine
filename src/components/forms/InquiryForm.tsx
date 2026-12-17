"use client";

import Script from "next/script";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/Button";
import { EmergencyNotice } from "@/components/ui/EmergencyNotice";
import { resolveFieldMessage } from "@/lib/inquiry-errors";
import {
  inquirySchema,
  normalizePhoneInput,
  TURNSTILE_ACTION,
} from "@/lib/schemas/inquiry";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

type ContactFormCopy = Dictionary["contactForm"];

type FieldName = "firstName" | "lastName" | "email" | "phone" | "subject" | "message";

const initialValues: Record<FieldName, string> = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

const TURNSTILE_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/**
 * General contact form on the Contact page. Posts to `/api/inquiry`, which
 * enforces every control server-side (content type, same-origin, size cap,
 * rate limits, honeypot, schema, Turnstile bound to this action, duplicate
 * suppression, generic errors, no-store). Entered values are kept after any
 * recoverable failure and cleared only after the server accepts the message. On success it shows
 * an inline confirmation instead of navigating, so no success URL exists that
 * could be bookmarked or revisited.
 *
 * `siteKey` is read per request on the server and is empty unless both the
 * Turnstile site key and secret are configured. Without it the form cannot be
 * verified, so a localized "call the office" notice replaces it — the form is
 * never offered in a state that can not submit, and verification is never
 * skipped. If the widget itself fails (script blocked, hostname not allowed),
 * the same phone fallback is shown next to the form.
 */
export function InquiryForm({
  locale,
  copy,
  siteKey,
  phone,
}: {
  locale: Locale;
  copy: ContactFormCopy;
  siteKey: string;
  phone: { display: string; href: string };
}) {
  const form = copy.form;
  const messages = form.errors;

  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [token, setToken] = useState("");
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<ReactNode>(null);
  const [verificationUnavailable, setVerificationUnavailable] = useState(false);

  const submittingRef = useRef(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const baseId = useId();
  const fieldId = (name: string) => `${baseId}-${name}`;
  const errorId = (name: string) => `${baseId}-${name}-error`;

  // --- Turnstile ---------------------------------------------------------
  const renderWidget = useCallback(() => {
    if (!window.turnstile || !widgetRef.current || widgetIdRef.current || !siteKey)
      return;
    widgetIdRef.current = window.turnstile.render(widgetRef.current, {
      sitekey: siteKey,
      action: TURNSTILE_ACTION,
      language: locale,
      theme: "auto",
      callback: (t) => {
        setToken(t);
        setVerificationUnavailable(false);
      },
      "expired-callback": () => setToken(""),
      "error-callback": () => {
        setToken("");
        setVerificationUnavailable(true);
      },
    });
  }, [locale, siteKey]);

  useEffect(() => {
    renderWidget();
  }, [renderWidget]);

  const resetTurnstile = useCallback(() => {
    setToken("");
    if (window.turnstile && widgetIdRef.current) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }, []);

  // --- Helpers -----------------------------------------------------------
  /** Render a `{phone}` template with the office number as a call link. */
  function withPhone(template: string): ReactNode {
    const [before, after] = template.split("{phone}");
    return (
      <>
        {before}
        <a href={phone.href} className="font-semibold whitespace-nowrap underline">
          {phone.display}
        </a>
        {after}
      </>
    );
  }

  function setField(name: FieldName, value: string) {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  }

  function focusSummary() {
    // Defer so the alert exists before focusing.
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  function applyFieldErrors(fieldErrors: Record<string, string>) {
    const mapped: Partial<Record<FieldName, string>> = {};
    for (const [field, code] of Object.entries(fieldErrors)) {
      if (field in initialValues) {
        mapped[field as FieldName] = resolveFieldMessage(field, code, messages);
      }
    }
    setErrors(mapped);
    const first = (Object.keys(mapped) as FieldName[])[0];
    if (first) {
      requestAnimationFrame(() => document.getElementById(fieldId(first))?.focus());
    } else {
      focusSummary();
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    setFormError(null);

    // Client-side validation for immediate feedback. The honeypot value is read
    // from the DOM (not hardcoded) so a bot that fills the hidden field is
    // caught both here and on the server.
    const candidate = {
      ...values,
      company: honeypotRef.current?.value ?? "",
      turnstileToken: token,
    };
    const parsed = inquirySchema.safeParse(candidate);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && !fieldErrors[field]) {
          fieldErrors[field] = issue.message;
        }
      }
      // A missing token surfaces as a form-level captcha notice.
      if (fieldErrors.turnstileToken && Object.keys(fieldErrors).length === 1) {
        setFormError(
          verificationUnavailable
            ? withPhone(messages.verificationUnavailable)
            : messages.captcha,
        );
        focusSummary();
        return;
      }
      applyFieldErrors(fieldErrors);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const response = await fetch(`/api/inquiry?locale=${encodeURIComponent(locale)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(candidate),
      });

      if (response.ok) {
        // Inline confirmation; clear the entered data from component state.
        setValues(initialValues);
        setErrors({});
        resetTurnstile();
        setSent(true);
        requestAnimationFrame(() => successRef.current?.focus());
        return;
      }

      const result = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: Record<string, string>;
        retryAfter?: number;
      };

      resetTurnstile();

      if (response.status === 422 && result.fieldErrors) {
        applyFieldErrors(result.fieldErrors);
      } else if (response.status === 429) {
        setFormError(
          messages.rateLimit.replace("{seconds}", String(result.retryAfter ?? 60)),
        );
        focusSummary();
      } else if (result.error === "verification_unavailable") {
        setFormError(withPhone(messages.verificationUnavailable));
        focusSummary();
      } else if (result.error === "unavailable") {
        setFormError(withPhone(messages.unavailable));
        focusSummary();
      } else if (result.error === "in_progress") {
        setFormError(messages.inProgress);
        focusSummary();
      } else if (result.error === "captcha") {
        setFormError(messages.captcha);
        focusSummary();
      } else {
        setFormError(messages.server);
        focusSummary();
      }
    } catch {
      resetTurnstile();
      setFormError(messages.network);
      focusSummary();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const hasErrors = formError !== null || Object.values(errors).some(Boolean);

  function sendAnother() {
    setSent(false);
    requestAnimationFrame(() => document.getElementById(fieldId("firstName"))?.focus());
  }

  if (!siteKey) {
    return (
      <>
        <EmergencyNotice message={copy.emergencyNotice} compact className="mb-6" />
        <div
          role="note"
          // Stable marker for the read-only production health check.
          data-contact-form="unavailable"
          className="border-line bg-surface-subtle rounded-lg border p-6"
        >
          <h3 className="text-xl">{form.unavailableTitle}</h3>
          <p className="text-ink-soft mt-2">{withPhone(form.unavailableBody)}</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Script
        src={TURNSTILE_SRC}
        strategy="afterInteractive"
        onLoad={renderWidget}
        onError={() => setVerificationUnavailable(true)}
      />

      <EmergencyNotice message={copy.emergencyNotice} compact className="mb-6" />

      {sent ? (
        <div
          ref={successRef}
          tabIndex={-1}
          role="status"
          className="border-line bg-surface-subtle rounded-lg border p-6"
        >
          <h3 className="text-xl">{copy.success.title}</h3>
          <p className="text-ink-soft mt-2">{copy.success.body}</p>
          <Button type="button" variant="outline" className="mt-4" onClick={sendAnother}>
            {copy.success.sendAnother}
          </Button>
        </div>
      ) : null}

      {/* Kept mounted (hidden) after success so the Turnstile widget survives. */}
      <form
        noValidate
        onSubmit={onSubmit}
        aria-busy={submitting}
        hidden={sent}
        // Stable marker for the read-only production health check.
        data-contact-form="ready"
      >
        {/* Form-level error summary (live region). */}
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          aria-live="assertive"
          className={cn(
            "border-danger/40 bg-danger/5 text-danger mb-4 rounded-md border p-4 text-sm",
            !hasErrors && "hidden",
          )}
        >
          {formError ?? form.errorSummaryTitle}
        </div>

        <p className="text-muted mb-4 text-sm">{form.requiredHint}</p>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField
            id={fieldId("firstName")}
            errorId={errorId("firstName")}
            label={form.firstName}
            required
            autoComplete="given-name"
            value={values.firstName}
            error={errors.firstName}
            onChange={(v) => setField("firstName", v)}
          />
          <TextField
            id={fieldId("lastName")}
            errorId={errorId("lastName")}
            label={form.lastName}
            required
            autoComplete="family-name"
            value={values.lastName}
            error={errors.lastName}
            onChange={(v) => setField("lastName", v)}
          />
          <TextField
            id={fieldId("email")}
            errorId={errorId("email")}
            label={form.email}
            required
            type="email"
            inputMode="email"
            autoComplete="email"
            value={values.email}
            error={errors.email}
            onChange={(v) => setField("email", v)}
          />
          <TextField
            id={fieldId("phone")}
            errorId={errorId("phone")}
            label={form.phone}
            required
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            pattern="[0-9]*"
            value={values.phone}
            error={errors.phone}
            // Normalize every value the field receives — typing, paste,
            // autofill, and voice input — to digits, dropping a leading US
            // country code. No maxLength: it would cut a formatted paste such
            // as "(908) 555-0100" before it is normalized.
            onChange={(v) => setField("phone", normalizePhoneInput(v))}
          />
          <div className="min-w-0 sm:col-span-2">
            <TextField
              id={fieldId("subject")}
              errorId={errorId("subject")}
              label={form.subject}
              optionalLabel={form.optional}
              autoComplete="off"
              value={values.subject}
              error={errors.subject}
              onChange={(v) => setField("subject", v)}
            />
          </div>
          <div className="min-w-0 sm:col-span-2">
            <Field
              id={fieldId("message")}
              errorId={errorId("message")}
              label={form.message}
              required
              hint={form.messageHint}
              hintId={`${baseId}-message-hint`}
              error={errors.message}
            >
              <textarea
                id={fieldId("message")}
                name="message"
                required
                rows={5}
                value={values.message}
                aria-invalid={errors.message ? true : undefined}
                aria-describedby={cn(
                  `${baseId}-message-hint`,
                  errors.message && errorId("message"),
                )}
                onChange={(e) => setField("message", e.target.value)}
                className={inputClass(Boolean(errors.message))}
              />
            </Field>
          </div>
        </div>

        {/* Honeypot: must remain empty. Hidden from users and assistive tech. */}
        <div
          aria-hidden="true"
          className="absolute left-[-9999px] h-0 w-0 overflow-hidden"
        >
          <label htmlFor={fieldId("company")}>Company</label>
          <input
            ref={honeypotRef}
            id={fieldId("company")}
            name="company"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </div>

        {/* Turnstile widget */}
        <div className="mt-6">
          <span className="sr-only">{form.turnstileLabel}</span>
          <div ref={widgetRef} />
          {verificationUnavailable ? (
            <p role="status" className="text-ink-soft mt-3 text-sm">
              {withPhone(messages.verificationUnavailable)}
            </p>
          ) : null}
        </div>

        <div className="mt-6">
          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="w-full sm:w-auto"
          >
            {submitting ? form.submitting : form.submit}
          </Button>
          <p className="text-muted mt-3 text-sm">{form.privacyNote}</p>
        </div>
      </form>
    </>
  );
}

// --- Field primitives ----------------------------------------------------

function inputClass(hasError: boolean): string {
  return cn(
    // 16px text avoids iOS auto-zoom; 44px min height for touch.
    "block w-full rounded-md border bg-surface px-3 py-2.5 text-base text-ink",
    "min-h-11 placeholder:text-muted focus-visible:outline-3 focus-visible:outline-offset-2",
    hasError ? "border-danger" : "border-line",
  );
}

function Field({
  id,
  errorId,
  label,
  required,
  optionalLabel,
  hint,
  hintId,
  error,
  children,
}: {
  id: string;
  errorId: string;
  label: string;
  required?: boolean;
  optionalLabel?: string;
  hint?: string;
  hintId?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-ink mb-1.5 block text-sm font-medium">
        {label}
        {required ? (
          <span className="text-danger"> *</span>
        ) : optionalLabel ? (
          <span className="text-muted font-normal"> ({optionalLabel})</span>
        ) : null}
      </label>
      {hint && hintId ? (
        <p id={hintId} className="text-muted mb-1.5 text-sm">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={errorId} className="text-danger mt-1.5 text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function TextField({
  id,
  errorId,
  label,
  required,
  optionalLabel,
  type = "text",
  inputMode,
  autoComplete,
  pattern,
  maxLength,
  value,
  error,
  onChange,
}: {
  id: string;
  errorId: string;
  label: string;
  required?: boolean;
  optionalLabel?: string;
  type?: string;
  inputMode?: "text" | "email" | "tel" | "numeric";
  autoComplete?: string;
  pattern?: string;
  maxLength?: number;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field
      id={id}
      errorId={errorId}
      label={label}
      required={required}
      optionalLabel={optionalLabel}
      error={error}
    >
      <input
        id={id}
        name={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        pattern={pattern}
        maxLength={maxLength}
        required={required}
        aria-required={required ? true : undefined}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass(Boolean(error))}
      />
    </Field>
  );
}
