// resources/js/components/about.tsx
import {
    motion,
    useMotionValue,
    useReducedMotion,
    useSpring,
    useTransform,
} from "framer-motion";
import {
    ArrowRight,
    Check,
    Eye,
    GraduationCap,
    Laptop,
    School,
    Target,
    Users,
} from "lucide-react";
import { useRef, type PointerEvent } from "react";

import { useAppData } from "@/hooks/use-app-data";
import Img from "@/lib/img";
import { shell, unsplash } from "@/lib/tokens";

const ABOUT_POINTS = [
    "Built around structured CBC and institutional curricula",
    "Fees, exams, attendance, and SMS in one unified platform",
    "Clear workflows for teachers, bursars, and principals",
    "Dedicated onboarding and support whenever you need it",
];

interface AboutStat {
    value: string;
    label: string;
}

interface AboutProps {
    stats?: AboutStat[];
    eyebrow?: string;
    heading?: string;
    contactHref?: string;
    pricingHref?: string;
}

/** Sharp architectural photo collage with subtle pointer parallax. */
function AboutCollage({ stats }: { stats: AboutStat[] }) {
    const { images, contacts } = useAppData();
    const reduce = useReducedMotion();
    const ref = useRef<HTMLDivElement>(null);

    const mx = useMotionValue(0);
    const my = useMotionValue(0);

    const sx = useSpring(mx, { stiffness: 70, damping: 16 });
    const sy = useSpring(my, { stiffness: 70, damping: 16 });

    const aX = useTransform(sx, [-0.5, 0.5], [-6, 6]);
    const aY = useTransform(sy, [-0.5, 0.5], [-6, 6]);

    const bX = useTransform(sx, [-0.5, 0.5], [12, -12]);
    const bY = useTransform(sy, [-0.5, 0.5], [10, -10]);

    const cX = useTransform(sx, [-0.5, 0.5], [-18, 18]);
    const cY = useTransform(sy, [-0.5, 0.5], [-14, 14]);

    const onMove = (event: PointerEvent<HTMLDivElement>) => {
        if (reduce || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        mx.set((event.clientX - rect.left) / rect.width - 0.5);
        my.set((event.clientY - rect.top) / rect.height - 0.5);
    };

    const onLeave = () => {
        mx.set(0);
        my.set(0);
    };

    const primaryStat = stats[0];
    const secondaryStat = stats[1];

    return (
        <motion.div
            ref={ref}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
            initial={reduce ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{
                duration: reduce ? 0 : 0.6,
                ease: [0.22, 1, 0.36, 1],
            }}
            className="relative isolate mx-auto h-[500px] w-full max-w-[560px] rounded-none border border-border bg-card p-4 sm:h-[540px] lg:mx-0"
        >
            {/* Subtle architectural dot backdrop using dynamic currentColor */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 text-primary/15 bg-[radial-gradient(currentColor_1px,transparent_1px)] [background-size:18px_18px]"
            />

            {/* Layer A: Primary framed photo with sharp corner handles */}
            <motion.div
                style={{ x: reduce ? 0 : aX, y: reduce ? 0 : aY }}
                className="absolute left-6 top-16 z-10 w-[58%]"
            >
                <div className="relative">
                    <Img
                        src={
                            images.others.avatar ||
                            unsplash("photo-1580582932707-520aed937b7b")
                        }
                        alt={`Learners at ${contacts.name || "school"}`}
                        icon={School}
                        className="aspect-[4/5] w-full rounded-none border border-border shadow-xl"
                    />

                    {/* Crisp selection frame & square handles */}
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-2 rounded-none border border-primary"
                    >
                        {[
                            "-left-1.5 -top-1.5",
                            "-right-1.5 -top-1.5",
                            "-bottom-1.5 -left-1.5",
                            "-bottom-1.5 -right-1.5",
                        ].map((pos) => (
                            <span
                                key={pos}
                                className={`absolute h-2.5 w-2.5 rounded-none border border-primary bg-background ${pos}`}
                            />
                        ))}
                    </span>

                    <span className="absolute -bottom-9 left-0 whitespace-nowrap rounded-none bg-primary px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground">
                        01 / Learning
                    </span>
                </div>
            </motion.div>

            {/* Layer B: Upper-right overlapping photo */}
            <motion.div
                style={{ x: reduce ? 0 : bX, y: reduce ? 0 : bY }}
                className="absolute right-5 top-6 z-20 w-[45%]"
            >
                <div className="border-4 border-background bg-background shadow-xl">
                    <Img
                        src={
                            images.others.elearning ||
                            unsplash("photo-1509062522246-3755977927d7")
                        }
                        alt="Teacher guiding a learner"
                        icon={GraduationCap}
                        className="aspect-square w-full rounded-none"
                    />
                </div>
            </motion.div>

            {/* Layer C: Foreground lower-right photo */}
            <motion.div
                style={{ x: reduce ? 0 : cX, y: reduce ? 0 : cY }}
                className="absolute bottom-6 right-6 z-30 w-[54%]"
            >
                <div className="border-4 border-background bg-background shadow-2xl">
                    <Img
                        src={
                            images.others.sms ||
                            unsplash("photo-1523240795612-9a054b0db644")
                        }
                        alt="Students collaborating together"
                        icon={Users}
                        className="aspect-[4/3] w-full rounded-none"
                    />
                </div>
            </motion.div>

            {/* Sharp metric card: top-left (only when provided) */}
            {primaryStat && (
                <div className="absolute -left-3 top-4 z-40 flex items-center gap-3.5 rounded-none border border-border border-l-4 border-l-primary bg-popover px-4 py-3 text-popover-foreground shadow-lg sm:-left-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-primary text-primary-foreground">
                        <School className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                        <div className="font-mono text-xl font-extrabold leading-none tabular-nums text-primary">
                            {primaryStat.value}
                        </div>
                        <div className="mt-1 text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground">
                            {primaryStat.label}
                        </div>
                    </div>
                </div>
            )}

            {/* Sharp metric card: bottom-left (only when provided) */}
            {secondaryStat && (
                <div className="absolute bottom-5 left-4 z-40 flex items-center gap-3.5 rounded-none border border-border border-l-4 border-l-accent bg-popover px-4 py-3 text-popover-foreground shadow-lg">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-muted text-foreground">
                        <Users className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                        <div className="font-mono text-xl font-extrabold leading-none tabular-nums text-foreground">
                            {secondaryStat.value}
                        </div>
                        <div className="mt-1 text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground">
                            {secondaryStat.label}
                        </div>
                    </div>
                </div>
            )}
        </motion.div>
    );
}

export default function About({
    stats = [],
    eyebrow = "About Us",
    heading,
    contactHref = "#contact",
    pricingHref = "#pricing",
}: AboutProps) {
    const { contacts, isLandlord, platformName } = useAppData();
    const reduce = useReducedMotion();

    // Support both canonical 'vision' and legacy 'vission' key from backend props.
    const rawContacts = contacts as typeof contacts & { vission?: string };
    const mission = contacts.mission?.trim();
    const vision = (contacts.vision ?? rawContacts.vission)?.trim();

    const aboutCards = [
        mission ? { icon: Target, title: "Our Mission", text: mission } : null,
        vision ? { icon: Eye, title: "Our Vision", text: vision } : null,
    ].filter((card): card is NonNullable<typeof card> => card !== null);

    const description =
        contacts.description?.trim() ||
        `${platformName} brings fees, examinations, attendance, e-learning, and parent communication together in one structured platform so staff spend less time on administration and more time with learners.`;

    const resolvedHeading =
        heading ??
        (isLandlord
            ? "Designed by educators, for educators"
            : `About ${contacts.name || platformName}`);

    return (
        <section
            id="about"
            className="scroll-mt-20 border-y border-border bg-muted/40 py-16 sm:py-24"
        >
            <div
                className={`${shell} grid items-center gap-14 lg:grid-cols-2 lg:gap-16`}
            >
                <AboutCollage stats={stats} />

                {/* Editorial copy */}
                <motion.div
                    initial={reduce ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{
                        duration: reduce ? 0 : 0.5,
                        ease: [0.22, 1, 0.36, 1],
                        delay: reduce ? 0 : 0.06,
                    }}
                >
                    <p className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em] text-primary sm:text-[13px]">
                        <Laptop className="h-4 w-4" aria-hidden="true" />
                        <span>{eyebrow}</span>
                    </p>

                    <h2 className="mt-4 text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-foreground sm:text-5xl">
                        {resolvedHeading}
                    </h2>

                    <p className="mt-5 text-base leading-[1.7] text-muted-foreground sm:text-lg">
                        {description}
                    </p>

                    {isLandlord && (
                        <ul className="mt-7 space-y-3.5">
                            {ABOUT_POINTS.map((point) => (
                                <li
                                    key={point}
                                    className="flex items-start gap-3 text-[15px] font-medium leading-snug text-foreground sm:text-base"
                                >
                                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-none bg-primary text-primary-foreground">
                                        <Check
                                            className="h-3.5 w-3.5"
                                            strokeWidth={3}
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <span>{point}</span>
                                </li>
                            ))}
                        </ul>
                    )}

                    {aboutCards.length > 0 && (
                        <div
                            className={`mt-8 grid gap-4 ${
                                aboutCards.length > 1
                                    ? "sm:grid-cols-2"
                                    : "grid-cols-1"
                            }`}
                        >
                            {aboutCards.map(({ icon: Icon, title, text }) => (
                                <article
                                    key={title}
                                    className="rounded-none border border-border border-t-2 border-t-primary bg-card p-6 transition-colors duration-200 hover:border-primary/50"
                                >
                                    <span className="flex h-10 w-10 items-center justify-center rounded-none bg-primary/10 text-primary">
                                        <Icon
                                            className="h-5 w-5"
                                            aria-hidden="true"
                                        />
                                    </span>

                                    <h3 className="mt-4 text-lg font-extrabold tracking-[-0.02em] text-foreground">
                                        {title}
                                    </h3>

                                    <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                                        {text}
                                    </p>
                                </article>
                            ))}
                        </div>
                    )}

                    <div className="mt-9 flex flex-wrap gap-3">
                        <a
                            href={contactHref}
                            className="group inline-flex items-center gap-2.5 rounded-none bg-primary px-7 py-3.5 text-sm font-bold uppercase tracking-[0.1em] text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                            <span>
                                {isLandlord ? "Talk to our team" : "Learn more"}
                            </span>
                            <ArrowRight
                                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                                aria-hidden="true"
                            />
                        </a>

                        {isLandlord && (
                            <a
                                href={pricingHref}
                                className="inline-flex items-center gap-2 rounded-none border-2 border-primary bg-transparent px-7 py-3.5 text-sm font-bold uppercase tracking-[0.1em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                            >
                                See pricing
                            </a>
                        )}
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
