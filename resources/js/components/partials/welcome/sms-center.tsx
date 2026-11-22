import { AnimatePresence, motion } from "framer-motion";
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
import { shell } from "../../shared/tokens";

/**
 * SmsCenter — LANDLORD-ONLY marketing section.
 *
 * Illustrative preview of the bulk-SMS feature using hardcoded sample
 * templates, audiences and copy. Does NOT read tenant data.
 *
 * For tenant-facing SMS UI, build a separate TenantSmsCenter.
 */

const SMS_TEMPLATES = [
    {
        id: "fees",
        label: "Fee reminder",
        icon: Banknote,
        text: "Dear Parent, kindly clear the outstanding fee balance of KES 12,500 for Amina before 15th Nov. Pay via M-Pesa Paybill 123456. Thank you.",
    },
    {
        id: "attendance",
        label: "Attendance alert",
        icon: Fingerprint,
        text: "Dear Parent, Amina arrived at school at 7:42 AM today. Have a great day!",
    },
    {
        id: "exams",
        label: "Exam results",
        icon: LineChart,
        text: "Dear Parent, Term 3 results for Amina are ready. Mean score: 78 (B+). Log in to the parent portal to view the full report card.",
    },
    {
        id: "notice",
        label: "Announcement",
        icon: BellRing,
        text: "Dear Parent, the school will close for half-term on Friday at 1:00 PM. Learners resume on Monday at 7:30 AM.",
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
        text: "Reuse fee, attendance and exam messages in one tap.",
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
}

function PhonePreview({ message, tplKey }: PhonePreviewProps) {
    return (
        <div
            className="mx-auto w-[210px] shrink-0 rounded-[30px] border-[6px] border-border bg-muted shadow-xl"
            role="img"
            aria-label="Phone preview of the message"
        >
            {/* Phone header */}
            <div className="flex items-center justify-between rounded-t-[22px] border-b border-border bg-card px-3 py-2.5 text-xs font-semibold text-card-foreground">
                <span className="flex items-center gap-1.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                        EP
                    </span>
                    EduPulse
                </span>

                <span className="text-[10px] font-normal text-muted-foreground">
                    now
                </span>
            </div>

            {/* Message preview */}
            <div className="h-[290px] overflow-y-auto bg-muted p-3">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={tplKey}
                        initial={{ opacity: 0, y: 14, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="rounded-2xl rounded-tl-sm border border-border bg-card p-3 text-[13px] leading-snug text-card-foreground shadow-sm"
                    >
                        {message || (
                            <span className="text-muted-foreground">
                                Your message appears here…
                            </span>
                        )}

                        <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
                            Delivered
                            <CheckCheck size={12} className="text-primary" />
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}

/**
 * LANDLORD-ONLY.
 * smsUrl points to the platform SMS tool (e.g. /sms).
 */
interface SmsCenterProps {
    smsUrl: string;
}

export default function SmsCenter({ smsUrl }: SmsCenterProps) {
    const [tpl, setTpl] = useState(SMS_TEMPLATES[0].id);
    const [message, setMessage] = useState(SMS_TEMPLATES[0].text);
    const [audience, setAudience] = useState(AUDIENCES[0]);

    const pick = (template: (typeof SMS_TEMPLATES)[number]) => {
        setTpl(template.id);
        setMessage(template.text);
    };

    const segments = Math.max(1, Math.ceil(message.length / 160));

    const inputCls =
        "mt-3 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[15px] text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/30";

    return (
        <section id="sms" className="scroll-mt-20 bg-background py-20">
            <div
                className={`${shell} grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]`}
            >
                {/* Copy */}
                <motion.div
                    initial={{ opacity: 0, x: -24 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{
                        duration: 0.6,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                >
                    <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
                        <MessageCircle size={16} />
                        SMS Center
                    </span>

                    <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                        Talk to every parent in seconds
                    </h2>

                    <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                        Send fee reminders, attendance alerts, examination
                        updates and announcements from one simple screen. Pick a
                        template, choose who should get it, and see exactly what
                        they will read.
                    </p>

                    {/* Features */}
                    <ul className="mt-8 grid gap-5 sm:grid-cols-2">
                        {SMS_FEATURES.map(({ icon: Icon, title, text }) => (
                            <li key={title} className="flex gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <Icon size={20} />
                                </span>

                                <div>
                                    <h3 className="text-[15px] font-bold text-foreground">
                                        {title}
                                    </h3>

                                    <p className="mt-0.5 text-sm leading-snug text-muted-foreground">
                                        {text}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>

                    {/* Actions */}
                    <div className="mt-8 flex flex-wrap gap-3">
                        <a
                            href={smsUrl}
                            className="group inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                            Send Messages
                            <ArrowRight
                                size={18}
                                className="transition-transform group-hover:translate-x-1"
                            />
                        </a>

                        <a
                            href="#contact"
                            className="inline-flex items-center gap-2 rounded-xl border border-primary px-6 py-3 font-semibold text-primary transition hover:bg-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                            Request a demo
                        </a>
                    </div>
                </motion.div>

                {/* Composer + phone */}
                <motion.div
                    initial={{ opacity: 0, x: 24 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{
                        duration: 0.6,
                        ease: [0.22, 1, 0.36, 1],
                        delay: 0.1,
                    }}
                    className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
                >
                    <div className="grid gap-6 sm:grid-cols-[1fr_210px]">
                        <div>
                            {/* Templates */}
                            <h3 className="text-sm font-bold text-foreground">
                                1. Choose a template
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
                                            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                                                active
                                                    ? "border-primary bg-primary text-primary-foreground"
                                                    : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:bg-accent hover:text-accent-foreground"
                                            }`}
                                        >
                                            <Icon size={15} />
                                            {template.label}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Audience */}
                            <h3 className="mt-5 text-sm font-bold text-foreground">
                                2. Choose who gets it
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
                            <h3 className="mt-5 text-sm font-bold text-foreground">
                                3. Edit your message
                            </h3>

                            <label htmlFor="sms-message" className="sr-only">
                                Message
                            </label>

                            <textarea
                                id="sms-message"
                                rows={5}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                className={`${inputCls} resize-none leading-snug`}
                            />

                            {/* Character count */}
                            <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                                <span>{message.length} characters</span>

                                <span>{segments} SMS per recipient</span>
                            </div>

                            {/* Send action */}
                            <a
                                href={smsUrl}
                                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                            >
                                <Send size={17} />
                                Send to {audience.toLowerCase()}
                            </a>

                            <p className="mt-2 text-center text-xs text-muted-foreground">
                                This is a preview. Sign in to send real
                                messages.
                            </p>
                        </div>

                        {/* Phone preview */}
                        <PhonePreview message={message} tplKey={tpl} />
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
