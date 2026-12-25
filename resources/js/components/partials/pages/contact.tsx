// resources/js/components/contact.tsx
import { useForm, Link } from "@inertiajs/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
    Check,
    Clock,
    Copy,
    Loader2,
    Mail,
    MapPin,
    Phone,
    Send,
} from "lucide-react";
import {
    useEffect,
    useRef,
    useState,
    type FormEvent,
    type ReactNode,
} from "react";

import { useAppData } from "@/hooks/use-app-data";
import { shell } from "@/lib/tokens";

const baseInputCls =
    "w-full rounded-none border bg-background px-4 py-3 text-base text-foreground placeholder:text-muted-foreground transition-colors outline-none focus-visible:ring-2";

function inputClass(hasError?: string): string {
    return hasError
        ? `${baseInputCls} border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25`
        : `${baseInputCls} border-border focus-visible:border-primary focus-visible:ring-ring/30`;
}

function sanitizePhoneHref(raw: string): string {
    const cleaned = raw.replace(/[^\d+]/g, "");
    return cleaned ? `tel:${cleaned}` : "";
}

interface FieldProps {
    label?: string;
    htmlFor: string;
    error?: string;
    hint?: ReactNode;
    className?: string;
    children: ReactNode;
}

function Field({
    label,
    htmlFor,
    error,
    hint,
    className = "",
    children,
}: FieldProps) {
    return (
        <div className={className}>
            {(label || hint) && (
                <div className="mb-2 flex items-baseline justify-between gap-2">
                    {label ? (
                        <label
                            htmlFor={htmlFor}
                            className="block text-[15px] font-semibold text-foreground"
                        >
                            {label}
                        </label>
                    ) : (
                        <span />
                    )}
                    {hint}
                </div>
            )}

            {children}

            {error && (
                <p
                    id={`${htmlFor}-error`}
                    className="mt-1.5 text-[13px] font-medium text-destructive"
                    role="alert"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

interface ContactProps {
    eyebrow?: string;
    heading?: string;
    subheading?: string;
    actionUrl?: string;
    privacyUrl?: string;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    responsePromise?: string;
}

const NEXT_STEPS = [
    "We review your message and route it to the right team member.",
    "We reply within one working day.",
    "You get clear answers, a walkthrough, or a tailored quote.",
];

const MESSAGE_MAX = 2000;

export default function Contact({
    eyebrow = "Contact",
    heading = "Let's get you started",
    subheading = "Tell us what you need. We will set up a demo, answer your questions, or send a tailored quote.",
    actionUrl,
    privacyUrl = "/privacy",
    phone,
    email,
    address,
    responsePromise = "We reply within one working day.",
}: ContactProps) {
    const { contacts } = useAppData();
    const reduceMotion = useReducedMotion();

    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            name: "",
            email: "",
            subject: "",
            message: "",
            accept: false as boolean,
        });

    const [sent, setSent] = useState(false);
    const [sentName, setSentName] = useState("");
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const copyTimer = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (copyTimer.current !== null) {
                window.clearTimeout(copyTimer.current);
            }
        };
    }, []);

    const resolvedPhone = (phone ?? contacts?.phone ?? "").trim();
    const resolvedEmail = (email ?? contacts?.email ?? "").trim();
    const resolvedAddress = (address ?? contacts?.address ?? "").trim();

    const details = [
        resolvedPhone
            ? {
                  key: "phone",
                  icon: Phone,
                  label: "Call us",
                  value: resolvedPhone,
                  href: sanitizePhoneHref(resolvedPhone),
                  copyable: true,
              }
            : null,
        resolvedEmail
            ? {
                  key: "email",
                  icon: Mail,
                  label: "Email us",
                  value: resolvedEmail,
                  href: `mailto:${resolvedEmail}`,
                  copyable: true,
              }
            : null,
        resolvedAddress
            ? {
                  key: "address",
                  icon: MapPin,
                  label: "Visit us",
                  value: resolvedAddress,
                  href: "",
                  copyable: false,
              }
            : null,
    ].filter((item): item is NonNullable<typeof item> => item !== null);

    const handleCopy = async (key: string, value: string) => {
        try {
            await navigator.clipboard.writeText(value);
            setCopiedKey(key);
            if (copyTimer.current !== null) {
                window.clearTimeout(copyTimer.current);
            }
            copyTimer.current = window.setTimeout(
                () => setCopiedKey(null),
                1800,
            );
        } catch {
            // Clipboard may be unavailable in restricted contexts.
        }
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const submittedName = data.name.trim();
        const target =
            actionUrl ||
            (typeof window !== "undefined"
                ? window.location.pathname
                : "/contact");

        post(target, {
            preserveScroll: true,
            onSuccess: () => {
                setSentName(submittedName);
                setSent(true);
                reset();
                clearErrors();
            },
        });
    };

    const updateField = <K extends keyof typeof data>(
        field: K,
        value: (typeof data)[K],
    ) => {
        setData((prev) => ({ ...prev, [field]: value }));
        if (errors[field]) {
            clearErrors(field);
        }
    };

    const remaining = MESSAGE_MAX - data.message.length;

    return (
        <section
            id="contact"
            className="scroll-mt-20 bg-background py-16 sm:py-24"
        >
            <div
                className={`${shell} grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16`}
            >
                {/* Left: contact details */}
                <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.45,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                    className="lg:sticky lg:top-24 lg:self-start"
                >
                    <p className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-primary sm:text-[13px]">
                        <span
                            className="h-[2px] w-8 bg-primary"
                            aria-hidden="true"
                        />
                        {eyebrow}
                    </p>

                    <h2 className="mt-4 text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-foreground sm:text-5xl">
                        {heading}
                    </h2>

                    <p className="mt-5 max-w-md text-base leading-[1.68] text-muted-foreground sm:text-lg">
                        {subheading}
                    </p>

                    {details.length > 0 && (
                        <ul className="mt-9 space-y-3">
                            {details.map(
                                ({
                                    key,
                                    icon: Icon,
                                    label,
                                    value,
                                    href,
                                    copyable,
                                }) => {
                                    const isCopied = copiedKey === key;
                                    const body = (
                                        <>
                                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-none bg-primary/10 text-primary">
                                                <Icon
                                                    className="h-5 w-5"
                                                    strokeWidth={1.8}
                                                    aria-hidden="true"
                                                />
                                            </span>

                                            <span className="min-w-0 flex-1">
                                                <span className="block text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                                                    {label}
                                                </span>
                                                <span className="mt-0.5 block truncate text-base font-bold text-foreground">
                                                    {value}
                                                </span>
                                            </span>
                                        </>
                                    );

                                    return (
                                        <li
                                            key={key}
                                            className="group flex items-center gap-3 rounded-none border border-border bg-card p-3.5 transition-colors duration-150 hover:border-primary/45 hover:bg-muted/40"
                                        >
                                            {href ? (
                                                <a
                                                    href={href}
                                                    className="flex min-w-0 flex-1 items-center gap-4 rounded-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                                >
                                                    {body}
                                                </a>
                                            ) : (
                                                <div className="flex min-w-0 flex-1 items-center gap-4">
                                                    {body}
                                                </div>
                                            )}

                                            {copyable && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleCopy(key, value)
                                                    }
                                                    aria-label={`Copy ${label.toLowerCase()}`}
                                                    title={
                                                        isCopied
                                                            ? "Copied"
                                                            : "Copy"
                                                    }
                                                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-none border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                >
                                                    {isCopied ? (
                                                        <Check
                                                            className="h-4 w-4 text-primary"
                                                            aria-hidden="true"
                                                        />
                                                    ) : (
                                                        <Copy
                                                            className="h-4 w-4"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                </button>
                                            )}
                                        </li>
                                    );
                                },
                            )}
                        </ul>
                    )}

                    <div className="mt-9 border-t border-border pt-7">
                        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-foreground">
                            <Clock
                                className="h-4 w-4 text-primary"
                                aria-hidden="true"
                            />
                            What happens next
                        </h3>

                        <ol className="mt-5 space-y-3.5 text-[15px] text-muted-foreground">
                            {NEXT_STEPS.map((step, index) => (
                                <li
                                    key={step}
                                    className="flex items-start gap-3.5"
                                >
                                    <span className="mt-0.5 font-mono text-sm font-bold tabular-nums text-primary">
                                        {String(index + 1).padStart(2, "0")}
                                    </span>
                                    <span className="leading-relaxed">
                                        {step}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </motion.div>

                {/* Right: contact form */}
                <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.45,
                        ease: [0.22, 1, 0.36, 1],
                        delay: reduceMotion ? 0 : 0.06,
                    }}
                    className="rounded-none border border-border border-t-2 border-t-primary bg-card p-6 sm:p-9"
                >
                    <AnimatePresence mode="wait">
                        {sent ? (
                            <motion.div
                                key="sent"
                                initial={
                                    reduceMotion
                                        ? false
                                        : { opacity: 0, scale: 0.97 }
                                }
                                animate={{ opacity: 1, scale: 1 }}
                                exit={reduceMotion ? undefined : { opacity: 0 }}
                                transition={{
                                    duration: reduceMotion ? 0 : 0.25,
                                }}
                                className="flex min-h-[440px] flex-col items-center justify-center text-center"
                                role="status"
                                aria-live="polite"
                            >
                                <span className="flex h-16 w-16 items-center justify-center rounded-none bg-primary text-primary-foreground">
                                    <Check
                                        className="h-8 w-8"
                                        strokeWidth={2.5}
                                        aria-hidden="true"
                                    />
                                </span>

                                <h3 className="mt-6 text-3xl font-extrabold tracking-[-0.025em] text-foreground">
                                    Message sent
                                </h3>

                                <p className="mt-3 max-w-sm text-base leading-relaxed text-muted-foreground">
                                    {sentName
                                        ? `Thanks, ${sentName.split(" ")[0]}. `
                                        : "Thank you. "}
                                    We received your message and will get back
                                    to you shortly.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => setSent(false)}
                                    className="mt-7 rounded-none border border-primary bg-background px-6 py-3 text-sm font-bold uppercase tracking-[0.1em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                >
                                    Send another message
                                </button>
                            </motion.div>
                        ) : (
                            <motion.form
                                key="form"
                                onSubmit={submit}
                                noValidate
                                exit={reduceMotion ? undefined : { opacity: 0 }}
                                transition={{
                                    duration: reduceMotion ? 0 : 0.15,
                                }}
                                className="space-y-6"
                            >
                                <div className="grid gap-6 sm:grid-cols-2">
                                    <Field
                                        label="Your name"
                                        htmlFor="c-name"
                                        error={errors.name}
                                    >
                                        <input
                                            id="c-name"
                                            className={inputClass(errors.name)}
                                            autoComplete="name"
                                            placeholder="Full name"
                                            value={data.name}
                                            aria-invalid={Boolean(errors.name)}
                                            aria-describedby={
                                                errors.name
                                                    ? "c-name-error"
                                                    : undefined
                                            }
                                            onChange={(e) =>
                                                updateField(
                                                    "name",
                                                    e.target.value,
                                                )
                                            }
                                            required
                                        />
                                    </Field>

                                    <Field
                                        label="Email"
                                        htmlFor="c-email"
                                        error={errors.email}
                                    >
                                        <input
                                            id="c-email"
                                            type="email"
                                            className={inputClass(errors.email)}
                                            autoComplete="email"
                                            placeholder="you@example.com"
                                            value={data.email}
                                            aria-invalid={Boolean(errors.email)}
                                            aria-describedby={
                                                errors.email
                                                    ? "c-email-error"
                                                    : undefined
                                            }
                                            onChange={(e) =>
                                                updateField(
                                                    "email",
                                                    e.target.value,
                                                )
                                            }
                                            required
                                        />
                                    </Field>
                                </div>

                                <Field
                                    label="Subject"
                                    htmlFor="c-subject"
                                    error={errors.subject}
                                >
                                    <input
                                        id="c-subject"
                                        className={inputClass(errors.subject)}
                                        placeholder="How can we help?"
                                        value={data.subject}
                                        aria-invalid={Boolean(errors.subject)}
                                        aria-describedby={
                                            errors.subject
                                                ? "c-subject-error"
                                                : undefined
                                        }
                                        onChange={(e) =>
                                            updateField(
                                                "subject",
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                </Field>

                                <Field
                                    label="Message"
                                    htmlFor="c-message"
                                    error={errors.message}
                                    hint={
                                        <span
                                            className={`font-mono text-xs font-medium tabular-nums ${
                                                remaining < 100
                                                    ? "text-destructive"
                                                    : "text-muted-foreground"
                                            }`}
                                        >
                                            {data.message.length}/{MESSAGE_MAX}
                                        </span>
                                    }
                                >
                                    <textarea
                                        id="c-message"
                                        rows={6}
                                        maxLength={MESSAGE_MAX}
                                        className={`${inputClass(errors.message)} resize-y`}
                                        placeholder="Share a few details about what you need and any questions you have…"
                                        value={data.message}
                                        aria-invalid={Boolean(errors.message)}
                                        aria-describedby={
                                            errors.message
                                                ? "c-message-error"
                                                : undefined
                                        }
                                        onChange={(e) =>
                                            updateField(
                                                "message",
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                </Field>

                                <Field htmlFor="c-accept" error={errors.accept}>
                                    <label
                                        htmlFor="c-accept"
                                        className={`flex cursor-pointer items-start gap-3.5 rounded-none border p-4 transition-colors ${
                                            errors.accept
                                                ? "border-destructive/70 bg-destructive/5"
                                                : data.accept
                                                  ? "border-primary/50 bg-primary/5"
                                                  : "border-border bg-background hover:bg-muted/40"
                                        }`}
                                    >
                                        <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                                            <input
                                                id="c-accept"
                                                type="checkbox"
                                                className="peer sr-only"
                                                checked={data.accept}
                                                aria-invalid={Boolean(
                                                    errors.accept,
                                                )}
                                                aria-describedby={
                                                    errors.accept
                                                        ? "c-accept-error"
                                                        : undefined
                                                }
                                                onChange={(e) =>
                                                    updateField(
                                                        "accept",
                                                        e.target.checked,
                                                    )
                                                }
                                                required
                                            />
                                            <span
                                                aria-hidden="true"
                                                className="flex h-5 w-5 items-center justify-center rounded-none border border-border bg-background transition peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
                                            >
                                                <Check
                                                    className={`h-3.5 w-3.5 text-primary-foreground transition-opacity ${
                                                        data.accept
                                                            ? "opacity-100"
                                                            : "opacity-0"
                                                    }`}
                                                    strokeWidth={3}
                                                />
                                            </span>
                                        </span>

                                        <span className="text-[15px] leading-relaxed text-muted-foreground">
                                            I agree to the{" "}
                                            <Link
                                                href={privacyUrl}
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                                className="font-semibold text-primary underline-offset-4 hover:underline"
                                            >
                                                privacy policy
                                            </Link>
                                            . Your details are only used to
                                            reply to this inquiry and are never
                                            shared with third parties.
                                        </span>
                                    </label>
                                </Field>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="flex w-full items-center justify-center gap-2.5 rounded-none bg-primary py-4 text-[15px] font-bold uppercase tracking-[0.12em] text-primary-foreground transition-colors hover:bg-primary/90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    {processing ? (
                                        <>
                                            <Loader2
                                                className="h-5 w-5 animate-spin"
                                                aria-hidden="true"
                                            />
                                            Sending…
                                        </>
                                    ) : (
                                        <>
                                            <Send
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                            Send message
                                        </>
                                    )}
                                </button>

                                {responsePromise && (
                                    <p className="text-center text-sm text-muted-foreground">
                                        {responsePromise}
                                    </p>
                                )}
                            </motion.form>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </section>
    );
}
