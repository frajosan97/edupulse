import { useForm } from "@inertiajs/react";
import { AnimatePresence, motion } from "framer-motion";
import {
    Banknote,
    Check,
    Clock,
    Laptop,
    Loader2,
    Mail,
    MapPin,
    Phone,
    Send,
    UserCog,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { shell } from "../../shared/tokens";
import { BUNDLES, MODULES, type SelectedMap } from "../../shared/data";

const REQUEST_TYPES = [
    { id: "demo", label: "Request a demo", icon: Laptop },
    { id: "service", label: "Request a service", icon: UserCog },
    { id: "quote", label: "Get a quote", icon: Banknote },
] as const;

type RequestType = (typeof REQUEST_TYPES)[number]["id"];

const MODULE_CHIPS = [
    "Analytics",
    "Finance",
    "E-Learning",
    "Biometric Attendance",
    "Bulk SMS",
];

const SUBMIT_LABEL: Record<RequestType, string> = {
    demo: "Book my demo",
    service: "Send request",
    quote: "Get my quote",
};

const inputCls =
    "w-full rounded-xl border border-border bg-background px-4 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground transition outline-none focus:border-primary focus:ring-2 focus:ring-ring/30";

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

interface ContactProps {
    selected: SelectedMap;
    contactUrl: string;
}

export default function Contact({ selected, contactUrl }: ContactProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        type: "demo" as RequestType,
        name: "",
        school: "",
        email: "",
        phone: "",
        modules: [] as string[],
        date: "",
        message: "",
    });

    const [sent, setSent] = useState(false);
    const typeTouched = useRef(false);
    const today = new Date().toISOString().split("T")[0];

    // Anything picked in the pricing section is pre-ticked here.
    useEffect(() => {
        const ids = Object.keys(selected);

        if (!ids.length) return;

        const names = new Set<string>();

        ids.forEach((id) => {
            const module = MODULES.find((item) => item.id === id);

            if (module) names.add(module.name);

            const bundle = BUNDLES.find((item) => item.id === id);

            if (bundle) {
                bundle.features.forEach((feature) => names.add(feature));
            }
        });

        setData((current) => ({
            ...current,
            modules: [...names],
            type: typeTouched.current ? current.type : "quote",
        }));

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selected]);

    const toggleModule = (module: string) => {
        setData(
            "modules",
            data.modules.includes(module)
                ? data.modules.filter((item) => item !== module)
                : [...data.modules, module],
        );
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        post(contactUrl, {
            preserveScroll: true,
            onSuccess: () => {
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
        <section id="contact" className="scroll-mt-20 bg-background py-20">
            <div
                className={`${shell} grid gap-12 lg:grid-cols-[0.85fr_1.15fr]`}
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
                >
                    <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                        Let&apos;s get your school started
                    </h2>

                    <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
                        Tell us what you need. We will set up a demo, answer
                        your questions, or send a quote for the modules you
                        picked.
                    </p>

                    {/* Contact information */}
                    <ul className="mt-8 space-y-3">
                        {details.map(({ icon: Icon, label, value, href }) => {
                            const inner = (
                                <>
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                        <Icon size={20} />
                                    </span>

                                    <span>
                                        <span className="block text-xs font-medium text-muted-foreground">
                                            {label}
                                        </span>

                                        <span className="block text-[15px] font-semibold text-foreground">
                                            {value}
                                        </span>
                                    </span>
                                </>
                            );

                            const cls =
                                "flex items-center gap-4 rounded-2xl border border-border bg-card p-3 pr-5 transition";

                            return (
                                <li key={label}>
                                    {href ? (
                                        <a
                                            href={href}
                                            className={`${cls} hover:border-primary/40 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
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

                    {/* What happens next */}
                    <div className="mt-8 rounded-2xl border border-primary/15 bg-primary/5 p-5">
                        <h3 className="flex items-center gap-2 text-[15px] font-bold text-foreground">
                            <Clock size={17} className="text-primary" />
                            What happens next
                        </h3>

                        <ol className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                            {[
                                "We read your request and match you with a team member.",
                                "We contact you to confirm the date or the details.",
                                "You get a walkthrough, a setup plan, or your quote.",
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
                    className="rounded-3xl border border-border bg-card p-6 shadow-xl shadow-foreground/5 sm:p-8"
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
                                    Request received
                                </h3>

                                <p className="mt-2 max-w-sm text-muted-foreground">
                                    Thank you. We will contact you soon on the
                                    phone or email you gave us.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => setSent(false)}
                                    className="mt-6 rounded-xl border-2 border-primary px-5 py-2.5 font-semibold text-primary transition hover:bg-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    Send another request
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
                                {/* Request type */}
                                <fieldset>
                                    <legend className="mb-2 text-sm font-semibold text-foreground">
                                        What do you need?
                                    </legend>

                                    <div
                                        className="grid gap-2 sm:grid-cols-3"
                                        role="radiogroup"
                                        aria-label="Request type"
                                    >
                                        {REQUEST_TYPES.map(
                                            ({ id, label, icon: Icon }) => {
                                                const active = data.type === id;

                                                return (
                                                    <button
                                                        key={id}
                                                        type="button"
                                                        role="radio"
                                                        aria-checked={active}
                                                        onClick={() => {
                                                            typeTouched.current = true;
                                                            setData("type", id);
                                                        }}
                                                        className={`relative flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                                                            active
                                                                ? "border-primary text-primary-foreground"
                                                                : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                                        }`}
                                                    >
                                                        {active && (
                                                            <motion.span
                                                                layoutId="request-type"
                                                                className="absolute inset-0 rounded-xl bg-primary"
                                                                transition={{
                                                                    type: "spring",
                                                                    stiffness: 380,
                                                                    damping: 32,
                                                                }}
                                                            />
                                                        )}

                                                        <span className="relative flex items-center gap-2">
                                                            <Icon size={16} />
                                                            {label}
                                                        </span>
                                                    </button>
                                                );
                                            },
                                        )}
                                    </div>
                                </fieldset>

                                {/* Personal and school details */}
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
                                        label="School name"
                                        htmlFor="c-school"
                                        error={errors.school}
                                    >
                                        <input
                                            id="c-school"
                                            className={inputCls}
                                            autoComplete="organization"
                                            placeholder="Kitui Hill Academy"
                                            value={data.school}
                                            onChange={(e) =>
                                                setData(
                                                    "school",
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

                                    <Field
                                        label="Phone"
                                        htmlFor="c-phone"
                                        error={errors.phone}
                                    >
                                        <input
                                            id="c-phone"
                                            type="tel"
                                            className={inputCls}
                                            autoComplete="tel"
                                            placeholder="+254 7XX XXX XXX"
                                            value={data.phone}
                                            onChange={(e) =>
                                                setData("phone", e.target.value)
                                            }
                                            required
                                        />
                                    </Field>
                                </div>

                                {/* Module selection */}
                                <fieldset>
                                    <legend className="mb-2 text-sm font-semibold text-foreground">
                                        Which modules interest you?
                                    </legend>

                                    <div className="flex flex-wrap gap-2">
                                        {MODULE_CHIPS.map((module) => {
                                            const active =
                                                data.modules.includes(module);

                                            return (
                                                <motion.button
                                                    key={module}
                                                    type="button"
                                                    aria-pressed={active}
                                                    whileTap={{ scale: 0.95 }}
                                                    onClick={() =>
                                                        toggleModule(module)
                                                    }
                                                    className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                                        active
                                                            ? "border-primary bg-primary/10 text-primary"
                                                            : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                                    }`}
                                                >
                                                    {active && (
                                                        <Check
                                                            size={14}
                                                            strokeWidth={3}
                                                        />
                                                    )}

                                                    {module}
                                                </motion.button>
                                            );
                                        })}
                                    </div>

                                    {errors.modules && (
                                        <p
                                            className="mt-1 text-xs font-medium text-destructive"
                                            role="alert"
                                        >
                                            {errors.modules}
                                        </p>
                                    )}
                                </fieldset>

                                {/* Preferred demo date */}
                                <AnimatePresence initial={false}>
                                    {data.type === "demo" && (
                                        <motion.div
                                            key="date"
                                            initial={{
                                                height: 0,
                                                opacity: 0,
                                            }}
                                            animate={{
                                                height: "auto",
                                                opacity: 1,
                                            }}
                                            exit={{
                                                height: 0,
                                                opacity: 0,
                                            }}
                                            transition={{ duration: 0.25 }}
                                            className="overflow-hidden"
                                        >
                                            <Field
                                                label="Preferred demo date (optional)"
                                                htmlFor="c-date"
                                                error={errors.date}
                                            >
                                                <input
                                                    id="c-date"
                                                    type="date"
                                                    min={today}
                                                    className={inputCls}
                                                    value={data.date}
                                                    onChange={(e) =>
                                                        setData(
                                                            "date",
                                                            e.target.value,
                                                        )
                                                    }
                                                />
                                            </Field>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Additional message */}
                                <Field
                                    label="Anything else we should know? (optional)"
                                    htmlFor="c-message"
                                    error={errors.message}
                                >
                                    <textarea
                                        id="c-message"
                                        rows={4}
                                        className={`${inputCls} resize-none`}
                                        placeholder="Number of students, current system, questions…"
                                        value={data.message}
                                        onChange={(e) =>
                                            setData("message", e.target.value)
                                        }
                                    />
                                </Field>

                                {/* Submit */}
                                <motion.button
                                    type="submit"
                                    disabled={processing}
                                    whileTap={{ scale: 0.98 }}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-base font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-70"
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
                                            {SUBMIT_LABEL[data.type]}
                                        </>
                                    )}
                                </motion.button>

                                <p className="text-center text-xs text-muted-foreground">
                                    We only use your details to reply to this
                                    request.
                                </p>
                            </motion.form>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </section>
    );
}
