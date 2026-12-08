
import { useForm, Link } from "@inertiajs/react";
import { AnimatePresence, motion } from "framer-motion";
import {
    Check,
    Clock,
    Loader2,
    Mail,
    MapPin,
    Phone,
    Send,
} from "lucide-react";
import { useState } from "react";

import { shell } from "@/lib/tokens";

const inputCls =
    "w-full rounded-lg border border-border bg-background px-4 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground transition outline-none focus:border-primary focus:ring-2 focus:ring-ring/30";

interface FieldProps {
    label: string;
    htmlFor: string;
    error?: string;
    className?: string;
    children: React.ReactNode;
}

function Field({
    label,
    htmlFor,
    error,
    className = "",
    children,
}: FieldProps) {
    return (
        <div className={className}>
            <label
                htmlFor={htmlFor}
                className="mb-1.5 block text-sm font-semibold text-foreground"
            >
                {label}
            </label>

            {children}

            {error && (
                <p
                    className="mt-1 text-xs font-medium text-destructive"
                    role="alert"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

export default function Contact() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: "",
        email: "",
        subject: "",
        message: "",
        accept: false as boolean,
    });

    const [sent, setSent] = useState(false);
    const [sentName, setSentName] = useState("");

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        post(window.location.pathname, {
            preserveScroll: true,
            onSuccess: () => {
                setSentName(data.name);
                setSent(true);
                reset();
            },
        });
    };

    const details = [
        {
            icon: Phone,
            label: "Call us",
            value: "+254796594366",
            href: "tel:+254796594366",
        },
        {
            icon: Mail,
            label: "Email us",
            value: "info@edupulse.co.ke",
            href: "mailto:info@edupulse.co.ke",
        },
        {
            icon: MapPin,
            label: "Visit us",
            value: "222-90200 Kitui",
        },
    ];

    return (
        <section
            id="contact"
            className="scroll-mt-20 bg-background py-12 sm:py-16 lg:py-20"
        >
            <div
                className={`${shell} grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12`}
            >
                {/* Left: contact details */}
                <motion.div
                    initial={{ opacity: 0, x: -24 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{
                        duration: 0.6,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                    className="lg:sticky lg:top-24 lg:self-start"
                >
                    <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
                        Contact
                    </span>

                    <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                        Let&apos;s get you started
                    </h2>

                    <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
                        Tell us what you need. We will set up a demo, answer
                        your questions, or send a tailored quote.
                    </p>

                    <ul className="mt-8 space-y-3">
                        {details.map(({ icon: Icon, label, value, href }) => {
                            const inner = (
                                <>
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Icon size={20} />
                                    </span>

                                    <span className="min-w-0">
                                        <span className="block text-xs font-medium text-muted-foreground">
                                            {label}
                                        </span>

                                        <span className="block truncate text-[15px] font-semibold text-foreground">
                                            {value}
                                        </span>
                                    </span>
                                </>
                            );

                            const cls =
                                "flex items-center gap-4 rounded-xl border border-border bg-card p-3 pr-5 transition-colors";

                            return (
                                <li key={label}>
                                    {href ? (
                                        <a
                                            href={href}
                                            className={`${cls} hover:border-primary/40 hover:bg-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                                        >
                                            {inner}
                                        </a>
                                    ) : (
                                        <div className={cls}>{inner}</div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>

                    <div className="mt-8 rounded-xl border border-primary/15 bg-primary/5 p-5">
                        <h3 className="flex items-center gap-2 text-[15px] font-bold text-foreground">
                            <Clock size={17} className="text-primary" />
                            What happens next
                        </h3>

                        <ol className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                            {[
                                "We read your message and match you with a team member.",
                                "We reply to you within one working day.",
                                "You get answers, a walkthrough, or a quote.",
                            ].map((step, index) => (
                                <li key={step} className="flex gap-3">
                                    <span className="font-bold text-primary">
                                        {index + 1}.
                                    </span>

                                    {step}
                                </li>
                            ))}
                        </ol>
                    </div>
                </motion.div>

                {/* Right: contact form */}
                <motion.div
                    initial={{ opacity: 0, x: 24 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{
                        duration: 0.6,
                        ease: [0.22, 1, 0.36, 1],
                        delay: 0.1,
                    }}
                    className="rounded-2xl bg-card p-5 shadow-lg shadow-foreground/5 sm:p-8"
                >
                    <AnimatePresence mode="wait">
                        {sent ? (
                            <motion.div
                                key="sent"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex min-h-[420px] flex-col items-center justify-center text-center"
                                role="status"
                            >
                                <motion.span
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{
                                        type: "spring",
                                        stiffness: 260,
                                        damping: 16,
                                        delay: 0.1,
                                    }}
                                    className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground"
                                >
                                    <Check size={32} strokeWidth={3} />
                                </motion.span>

                                <h3 className="mt-5 text-2xl font-bold text-foreground">
                                    Message sent
                                </h3>

                                <p className="mt-2 max-w-sm text-muted-foreground">
                                    {sentName
                                        ? `Thanks, ${sentName.split(" ")[0]}. `
                                        : "Thank you. "}
                                    We received your message and will reply
                                    within one working day.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => setSent(false)}
                                    className="mt-6 rounded-lg border-2 border-primary px-5 py-2.5 font-semibold text-primary transition-colors hover:bg-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    Send another message
                                </button>
                            </motion.div>
                        ) : (
                            <motion.form
                                key="form"
                                onSubmit={submit}
                                noValidate
                                exit={{ opacity: 0 }}
                                className="space-y-5"
                            >
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <Field
                                        label="Your name"
                                        htmlFor="c-name"
                                        error={errors.name}
                                    >
                                        <input
                                            id="c-name"
                                            className={inputCls}
                                            autoComplete="name"
                                            placeholder="Jane Mwende"
                                            value={data.name}
                                            onChange={(e) =>
                                                setData("name", e.target.value)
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
                                            className={inputCls}
                                            autoComplete="email"
                                            placeholder="you@school.ac.ke"
                                            value={data.email}
                                            onChange={(e) =>
                                                setData("email", e.target.value)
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
                                        className={inputCls}
                                        placeholder="How can we help?"
                                        value={data.subject}
                                        onChange={(e) =>
                                            setData("subject", e.target.value)
                                        }
                                        required
                                    />
                                </Field>

                                <Field
                                    label="Message"
                                    htmlFor="c-message"
                                    error={errors.message}
                                >
                                    <textarea
                                        id="c-message"
                                        rows={6}
                                        maxLength={2000}
                                        className={`${inputCls} resize-none`}
                                        placeholder="Tell us about your school, what you need, and any questions you have…"
                                        value={data.message}
                                        onChange={(e) =>
                                            setData("message", e.target.value)
                                        }
                                        required
                                    />
                                </Field>

                                <Field
                                    label="Privacy policy"
                                    htmlFor="c-accept"
                                    error={errors.accept}
                                >
                                    <label
                                        htmlFor="c-accept"
                                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                                            data.accept
                                                ? "border-primary/40 bg-primary/5"
                                                : "border-border bg-background hover:bg-accent/40"
                                        }`}
                                    >
                                        <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                                            <input
                                                id="c-accept"
                                                type="checkbox"
                                                className="peer sr-only"
                                                checked={data.accept}
                                                onChange={(e) =>
                                                    setData(
                                                        "accept",
                                                        e.target.checked,
                                                    )
                                                }
                                                required
                                            />
                                            <span
                                                aria-hidden="true"
                                                className="flex h-5 w-5 items-center justify-center rounded-md border border-border bg-background transition peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
                                            >
                                                <Check
                                                    size={14}
                                                    strokeWidth={3}
                                                    className={`text-primary-foreground transition-opacity ${
                                                        data.accept
                                                            ? "opacity-100"
                                                            : "opacity-0"
                                                    }`}
                                                />
                                            </span>
                                        </span>

                                        <span className="text-sm leading-relaxed text-muted-foreground">
                                            I agree to the{" "}
                                            <Link
                                                href="/privacy"
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                                className="font-semibold text-primary underline-offset-2 hover:underline"
                                            >
                                                privacy policy
                                            </Link>
                                            . We only use your details to reply
                                            to this message and never share them
                                            with third parties.
                                        </span>
                                    </label>
                                </Field>

                                <motion.button
                                    type="submit"
                                    disabled={processing}
                                    whileTap={{ scale: 0.98 }}
                                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3.5 text-base font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-colors hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    {processing ? (
                                        <>
                                            <Loader2
                                                size={18}
                                                className="animate-spin"
                                            />
                                            Sending…
                                        </>
                                    ) : (
                                        <>
                                            <Send size={18} />
                                            Send message
                                        </>
                                    )}
                                </motion.button>

                                <p className="text-center text-xs text-muted-foreground">
                                    We reply within one working day.
                                </p>
                            </motion.form>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </section>
    );
}
