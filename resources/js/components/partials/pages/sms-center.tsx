// resources/js/components/sms-center.tsx
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
    ArrowRight,
    Banknote,
    BellRing,
    CheckCheck,
    FileText,
    Fingerprint,
    LineChart,
    MessageCircle,
    Send,
    Users,
} from "lucide-react";
import { useState } from "react";

import { useAppData } from "@/hooks/use-app-data";
import { shell } from "@/lib/tokens";

const SMS_TEMPLATES = [
    {
        id: "fees",
        label: "Fee reminder",
        icon: Banknote,
        text: "Dear Parent, kindly clear the outstanding fee balance of KES 12,500 for your learner before the due date. Pay via M-Pesa Paybill and quote the admission number. Thank you.",
    },
    {
        id: "attendance",
        label: "Attendance alert",
        icon: Fingerprint,
        text: "Dear Parent, your learner arrived at school at 7:42 AM today. Have a great day!",
    },
    {
        id: "exams",
        label: "Exam results",
        icon: LineChart,
        text: "Dear Parent, Term 3 results are ready. Log in to the parent portal to view the full report card and teacher remarks.",
    },
    {
        id: "notice",
        label: "Announcement",
        icon: BellRing,
        text: "Dear Parent, school will close for half-term on Friday at 1:00 PM. Learners resume on Monday at 7:30 AM.",
    },
];

const AUDIENCES = [
    "All parents",
    "Grade 6 parents",
    "Form 1 parents",
    "Fee defaulters",
    "Teaching staff",
];

const SMS_FEATURES = [
    {
        icon: Send,
        title: "Instant delivery",
        text: "Reach every parent and staff member in seconds.",
    },
    {
        icon: Users,
        title: "Targeted groups",
        text: "Message a class, a stream, or only fee defaulters.",
    },
    {
        icon: FileText,
        title: "Ready templates",
        text: "Reuse fee, attendance, and exam messages in one tap.",
    },
    {
        icon: CheckCheck,
        title: "Delivery reports",
        text: "See who received each message and who did not.",
    },
];

interface PhonePreviewProps {
    message: string;
    tplKey: string;
    senderName: string;
    senderAbbr: string;
    reduceMotion: boolean | null;
}

function PhonePreview({
    message,
    tplKey,
    senderName,
    senderAbbr,
    reduceMotion,
}: PhonePreviewProps) {
    return (
        <div
            className="mx-auto flex w-full max-w-[240px] shrink-0 flex-col rounded-none border-2 border-border bg-muted lg:mx-0"
            role="img"
            aria-label="Preview of the SMS message"
        >
            {/* Sharp device header */}
            <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3 text-sm font-bold text-card-foreground">
                <span className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-none bg-primary font-mono text-xs font-bold text-primary-foreground">
                        {senderAbbr}
                    </span>
                    <span className="truncate">{senderName}</span>
                </span>

                <span className="shrink-0 font-mono text-xs font-medium text-muted-foreground">
                    now
                </span>
            </div>

            {/* Message area */}
            <div className="min-h-[290px] flex-1 bg-muted p-4">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={tplKey}
                        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: reduceMotion ? 0 : 0.25 }}
                        className="rounded-none border border-border border-l-2 border-l-primary bg-card p-3.5 text-sm leading-relaxed text-card-foreground"
                    >
                        {message || (
                            <span className="text-muted-foreground">
                                Your message preview appears here…
                            </span>
                        )}

                        <div className="mt-3 flex items-center justify-end gap-1.5 font-mono text-xs text-muted-foreground">
                            <span>Delivered</span>
                            <CheckCheck
                                className="h-3.5 w-3.5 text-primary"
                                aria-hidden="true"
                            />
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}

interface SmsCenterProps {
    smsUrl?: string;
}

export default function SmsCenter({ smsUrl }: SmsCenterProps) {
    const { platformName, contacts } = useAppData();
    const reduceMotion = useReducedMotion();

    const [tpl, setTpl] = useState(SMS_TEMPLATES[0].id);
    const [message, setMessage] = useState(SMS_TEMPLATES[0].text);
    const [audience, setAudience] = useState(AUDIENCES[0]);

    const pick = (template: (typeof SMS_TEMPLATES)[number]) => {
        setTpl(template.id);
        setMessage(template.text);
    };

    const segments = message.length === 0 ? 0 : Math.ceil(message.length / 160);
    const senderName = contacts?.name?.trim() || platformName || "School";
    const senderAbbr =
        contacts?.abbreviation?.trim().slice(0, 2).toUpperCase() ||
        senderName.slice(0, 2).toUpperCase();

    const sendHref = smsUrl ?? "#contact";

    const inputCls =
        "mt-2.5 w-full rounded-none border border-border bg-background px-4 py-3 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/30";

    return (
        <section
            id="sms"
            className="scroll-mt-20 border-y border-border bg-background py-16 sm:py-24"
        >
            <div
                className={`${shell} grid items-center gap-12 lg:grid-cols-[0.95fr_1.15fr] lg:gap-16`}
            >
                {/* Copy */}
                <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.45,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                >
                    <p className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em] text-primary sm:text-[13px]">
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>SMS Center</span>
                    </p>

                    <h2 className="mt-4 text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-foreground sm:text-5xl">
                        Talk to every parent in seconds
                    </h2>

                    <p className="mt-5 max-w-lg text-base leading-[1.7] text-muted-foreground sm:text-lg">
                        Send fee reminders, attendance alerts, examination
                        updates, and announcements from one clear screen. Pick a
                        template, choose who should get it, and preview exactly
                        what recipients will read.
                    </p>

                    <ul className="mt-9 grid gap-6 sm:grid-cols-2">
                        {SMS_FEATURES.map(({ icon: Icon, title, text }) => (
                            <li key={title} className="flex gap-3.5">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-none bg-primary/10 text-primary">
                                    <Icon
                                        className="h-5 w-5"
                                        aria-hidden="true"
                                    />
                                </span>

                                <div>
                                    <h3 className="text-base font-extrabold tracking-[-0.015em] text-foreground">
                                        {title}
                                    </h3>

                                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                                        {text}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>

                    <div className="mt-9 flex flex-wrap gap-3">
                        <a
                            href={sendHref}
                            className="group inline-flex items-center gap-2.5 rounded-none bg-primary px-7 py-3.5 text-sm font-bold uppercase tracking-[0.1em] text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                            <span>Send Messages</span>
                            <ArrowRight
                                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                                aria-hidden="true"
                            />
                        </a>

                        <a
                            href="#contact"
                            className="inline-flex items-center gap-2 rounded-none border-2 border-primary px-7 py-3.5 text-sm font-bold uppercase tracking-[0.1em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                            Request a demo
                        </a>
                    </div>
                </motion.div>

                {/* Sharp SMS Composer Console + Preview */}
                <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.45,
                        ease: [0.22, 1, 0.36, 1],
                        delay: reduceMotion ? 0 : 0.06,
                    }}
                    className="rounded-none border border-border border-t-2 border-t-primary bg-card p-6 sm:p-8"
                >
                    <div className="grid gap-7 sm:grid-cols-[1fr_240px]">
                        <div>
                            {/* Templates */}
                            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-foreground">
                                01 / Choose a template
                            </h3>

                            <div
                                className="mt-3 flex flex-wrap gap-2"
                                role="group"
                                aria-label="Message templates"
                            >
                                {SMS_TEMPLATES.map((template) => {
                                    const active = tpl === template.id;
                                    const Icon = template.icon;

                                    return (
                                        <button
                                            key={template.id}
                                            type="button"
                                            onClick={() => pick(template)}
                                            aria-pressed={active}
                                            className={`inline-flex items-center gap-1.5 rounded-none border px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                                                active
                                                    ? "border-primary bg-primary text-primary-foreground"
                                                    : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:bg-muted hover:text-foreground"
                                            }`}
                                        >
                                            <Icon
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                            <span>{template.label}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Audience */}
                            <h3 className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-foreground">
                                02 / Choose who gets it
                            </h3>

                            <label htmlFor="sms-audience" className="sr-only">
                                Recipients
                            </label>

                            <select
                                id="sms-audience"
                                value={audience}
                                onChange={(e) => setAudience(e.target.value)}
                                className={inputCls}
                            >
                                {AUDIENCES.map((item) => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>

                            {/* Message */}
                            <h3 className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-foreground">
                                03 / Edit your message
                            </h3>

                            <label htmlFor="sms-message" className="sr-only">
                                Message
                            </label>

                            <textarea
                                id="sms-message"
                                rows={5}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                className={`${inputCls} resize-y leading-relaxed`}
                            />

                            {/* Character & segment counter */}
                            <div className="mt-2 flex items-center justify-between font-mono text-xs font-medium tabular-nums text-muted-foreground">
                                <span>{message.length} chars</span>
                                <span>
                                    {segments} SMS{" "}
                                    {segments === 1 ? "segment" : "segments"}
                                </span>
                            </div>

                            <a
                                href={sendHref}
                                className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-none bg-primary py-3.5 text-sm font-bold uppercase tracking-[0.1em] text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                            >
                                <Send className="h-4 w-4" aria-hidden="true" />
                                <span>Send to {audience}</span>
                            </a>

                            <p className="mt-2.5 text-center text-xs text-muted-foreground">
                                Interactive preview — sign in to send live
                                messages.
                            </p>
                        </div>

                        <PhonePreview
                            message={message}
                            tplKey={tpl}
                            senderName={senderName}
                            senderAbbr={senderAbbr}
                            reduceMotion={reduceMotion}
                        />
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
