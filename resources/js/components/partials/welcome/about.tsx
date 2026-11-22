import {
    motion,
    useMotionValue,
    useReducedMotion,
    useSpring,
    useTransform,
    type Variants,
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
import { useRef } from "react";
import { shell, unsplash } from "../../shared/tokens";
import { useAppData } from "@/hooks/use-app-data";
import Img from "../../shared/img";

const ABOUT_POINTS = [
    "Built around the Kenyan CBC curriculum",
    "Fees, exams, attendance and SMS in one platform",
    "Simple for teachers, clear for principals",
    "Friendly support whenever your school needs it",
];

interface FigmaCursorProps {
    color?: string;
    name: string;
    className?: string;
    drift?: {
        x?: number[];
        y?: number[];
    };
    duration?: number;
}

/** Figma-style cursor with a name tag. */
function FigmaCursor({
    name,
    className = "",
    drift,
    duration = 8,
}: FigmaCursorProps) {
    return (
        <motion.div
            aria-hidden="true"
            className={`pointer-events-none absolute z-40 ${className}`}
            animate={drift}
            transition={{
                duration,
                repeat: Infinity,
                ease: "easeInOut",
            }}
        >
            <svg
                width="20"
                height="20"
                viewBox="0 0 18 18"
                className="drop-shadow-sm"
            >
                <path
                    d="M2 1.5 15.5 8l-5.6 1.7L7.6 15.5Z"
                    className="fill-primary stroke-white"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                />
            </svg>

            <span className="-mt-1 ml-4 inline-block rounded-full rounded-tl-none bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground shadow-md">
                {name}
            </span>
        </motion.div>
    );
}

/** Overlapping, floating photo collage on a design-canvas backdrop. */
function AboutCollage() {
    const { images, contacts } = useAppData();

    const reduce = useReducedMotion();
    const ref = useRef<HTMLDivElement>(null);

    const mx = useMotionValue(0);
    const my = useMotionValue(0);

    const sx = useSpring(mx, { stiffness: 70, damping: 16 });
    const sy = useSpring(my, { stiffness: 70, damping: 16 });

    // Three depth layers move by different amounts as the pointer moves.
    const aX = useTransform(sx, [-0.5, 0.5], [-8, 8]);
    const aY = useTransform(sy, [-0.5, 0.5], [-8, 8]);

    const bX = useTransform(sx, [-0.5, 0.5], [16, -16]);
    const bY = useTransform(sy, [-0.5, 0.5], [12, -12]);

    const cX = useTransform(sx, [-0.5, 0.5], [-26, 26]);
    const cY = useTransform(sy, [-0.5, 0.5], [-18, 18]);

    const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (reduce || !ref.current) return;

        const r = ref.current.getBoundingClientRect();

        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
    };

    const onLeave = () => {
        mx.set(0);
        my.set(0);
    };

    const float = (dy: number, rot: number, duration: number, delay = 0) =>
        reduce
            ? undefined
            : {
                  animate: {
                      y: [0, dy, 0],
                      rotate: [rot, rot + 1.6, rot],
                  },
                  transition: {
                      duration,
                      delay,
                      repeat: Infinity,
                      ease: "easeInOut" as const,
                  },
              };

    return (
        <motion.div
            ref={ref}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{
                duration: 0.7,
                ease: [0.22, 1, 0.36, 1],
            }}
            className="relative isolate mx-auto h-[500px] w-full max-w-[540px] rounded-[32px] border border-border bg-card sm:h-[520px] lg:mx-0"
            style={{
                backgroundImage:
                    "radial-gradient(circle, hsl(var(--primary) / 0.18) 1.2px, transparent 1.6px)",
                backgroundSize: "18px 18px",
            }}
        >
            {/* A: Back, large, selected like a Figma frame */}
            <motion.div
                style={{ x: aX, y: aY }}
                className="absolute left-5 top-14 z-10 w-[58%]"
            >
                <motion.div {...(float(-8, 0, 7) || {})} className="relative">
                    <Img
                        src={
                            images.others.avatar ||
                            unsplash("photo-1580582932707-520aed937b7b")
                        }
                        alt={`Learners at ${contacts.name || "school"}`}
                        icon={School}
                        className="aspect-[4/5] w-full rounded-2xl shadow-2xl shadow-foreground/20"
                    />

                    <span
                        className="pointer-events-none absolute -inset-1.5 rounded-md border-[1.5px] border-primary"
                        aria-hidden="true"
                    >
                        {[
                            "-left-[5px] -top-[5px]",
                            "-right-[5px] -top-[5px]",
                            "-bottom-[5px] -left-[5px]",
                            "-bottom-[5px] -right-[5px]",
                        ].map((pos) => (
                            <span
                                key={pos}
                                className={`absolute h-2.5 w-2.5 border-[1.5px] border-primary bg-background ${pos}`}
                            />
                        ))}
                    </span>

                    <span className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                        Classroom · 312 × 390
                    </span>
                </motion.div>
            </motion.div>

            {/* B: Right, tilted, overlaps A */}
            <motion.div
                style={{ x: bX, y: bY }}
                className="absolute right-4 top-4 z-20 w-[48%]"
            >
                <motion.div
                    {...(float(10, 5, 6, 0.6) || {})}
                    whileHover={{ rotate: 0, scale: 1.05 }}
                    style={{ rotate: reduce ? 5 : undefined }}
                    className="cursor-pointer"
                >
                    <Img
                        src={
                            images.others.elearning ||
                            unsplash("photo-1509062522246-3755977927d7")
                        }
                        alt="Teacher helping a learner"
                        icon={GraduationCap}
                        className="aspect-square w-full rounded-2xl border-[5px] border-background shadow-2xl shadow-foreground/25"
                    />
                </motion.div>
            </motion.div>

            {/* C: Front, bottom, overlaps A and B */}
            <motion.div
                style={{ x: cX, y: cY }}
                className="absolute bottom-5 right-6 z-30 w-[56%]"
            >
                <motion.div
                    {...(float(-12, -3, 8, 1.2) || {})}
                    whileHover={{ rotate: 0, scale: 1.05 }}
                    style={{ rotate: reduce ? -3 : undefined }}
                    className="cursor-pointer"
                >
                    <Img
                        src={
                            images.others.sms ||
                            unsplash("photo-1523240795612-9a054b0db644")
                        }
                        alt="Students studying together"
                        icon={Users}
                        className="aspect-[4/3] w-full rounded-2xl border-[5px] border-background shadow-2xl shadow-foreground/30"
                    />
                </motion.div>
            </motion.div>

            {/* Floating school statistics */}
            <motion.div
                animate={reduce ? undefined : { y: [0, -8, 0] }}
                transition={{
                    duration: 5,
                    repeat: Infinity,
                    ease: "easeInOut",
                }}
                className="absolute -left-4 top-2 z-40 flex items-center gap-3 rounded-2xl border border-border bg-popover p-3 pr-5 shadow-xl"
            >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <School size={22} />
                </span>

                <div>
                    <div className="text-lg font-extrabold leading-none text-primary">
                        500+
                    </div>

                    <div className="mt-1 text-xs font-semibold text-muted-foreground">
                        Schools trust us
                    </div>
                </div>
            </motion.div>

            <motion.div
                animate={reduce ? undefined : { y: [0, 8, 0] }}
                transition={{
                    duration: 6,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.8,
                }}
                className="absolute bottom-3 left-3 z-40 flex items-center gap-3 rounded-2xl border border-border bg-popover p-3 pr-4 shadow-xl"
            >
                <div className="flex -space-x-2" aria-hidden="true">
                    {[
                        ["primary", "JM"],
                        ["chart-2", "AK"],
                        ["chart-3", "PW"],
                    ].map(([color, initials]) => (
                        <span
                            key={initials}
                            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-popover bg-primary text-[10px] font-bold text-primary-foreground"
                        >
                            {initials}
                        </span>
                    ))}
                </div>

                <div>
                    <div className="text-sm font-extrabold leading-none text-foreground">
                        10K+
                    </div>

                    <div className="mt-1 text-xs font-semibold text-muted-foreground">
                        Teachers on board
                    </div>
                </div>
            </motion.div>

            {/* Collaborator cursors */}
            <FigmaCursor
                name="Principal"
                className="left-[46%] top-[40%]"
                drift={
                    reduce
                        ? undefined
                        : {
                              x: [0, 28, -8, 0],
                              y: [0, -18, 12, 0],
                          }
                }
                duration={9}
            />

            <FigmaCursor
                name="Teacher Mary"
                className="right-[14%] top-[72%]"
                drift={
                    reduce
                        ? undefined
                        : {
                              x: [0, -24, 10, 0],
                              y: [0, 14, -16, 0],
                          }
                }
                duration={11}
            />
        </motion.div>
    );
}

export default function About() {
    const { contacts, isLandlord } = useAppData();

    // Mission and vision come from the backend.
    const mission =
        contacts.mission ||
        "To give every school in Kenya simple, reliable tools that save time on admin so teachers can focus on learners.";

    const vision =
        contacts.vission ||
        "Schools where parents, teachers and learners stay connected, and decisions are made with clear, current information.";

    const aboutCards = [
        { icon: Target, title: "Our mission", text: mission },
        { icon: Eye, title: "Our vision", text: vision },
    ];

    // Landlord and tenant descriptions.
    const description =
        contacts.description ||
        "EduPulse is Kenya's leading school management platform. We bring fees, exams, attendance, e-learning and parent communication together in one place, so your staff spend less time on paperwork and more time with learners.";

    return (
        <section id="about" className="scroll-mt-20 bg-muted/50 pb-20 pt-16">
            <div className={`${shell} grid items-center gap-14 lg:grid-cols-2`}>
                <AboutCollage />

                {/* Copy */}
                <motion.div
                    initial={{ opacity: 0, x: 24 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{
                        duration: 0.6,
                        ease: [0.22, 1, 0.36, 1],
                        delay: 0.1,
                    }}
                >
                    <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
                        <Laptop size={16} />
                        About Us
                    </span>

                    <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                        {isLandlord
                            ? "Designed by educators, for educators"
                            : `About ${contacts.name || "our school"}`}
                    </h2>

                    <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
                        {description}
                    </p>

                    {/* About points - landlords only */}
                    {isLandlord && (
                        <ul className="mt-6 space-y-3">
                            {ABOUT_POINTS.map((point) => (
                                <li
                                    key={point}
                                    className="flex items-start gap-3 text-[15px] text-foreground"
                                >
                                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                        <Check size={13} strokeWidth={3.5} />
                                    </span>

                                    {point}
                                </li>
                            ))}
                        </ul>
                    )}

                    {/* Mission and Vision */}
                    <div className="mt-8 grid gap-4 sm:grid-cols-2">
                        {aboutCards.map(({ icon: Icon, title, text }) => (
                            <motion.div
                                key={title}
                                whileHover={{ y: -4 }}
                                className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                            >
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <Icon size={20} />
                                </span>

                                <h3 className="mt-3 text-base font-bold text-foreground">
                                    {title}
                                </h3>

                                <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
                                    {text}
                                </p>
                            </motion.div>
                        ))}
                    </div>

                    {/* Action buttons */}
                    <div className="mt-8 flex flex-wrap gap-3">
                        {isLandlord ? (
                            <>
                                <a
                                    href="#contact"
                                    className="group inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-colors hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                >
                                    Talk to our team
                                    <ArrowRight
                                        size={18}
                                        className="transition-transform group-hover:translate-x-1"
                                    />
                                </a>

                                <a
                                    href="#pricing"
                                    className="inline-flex items-center gap-2 rounded-xl border-2 border-primary px-6 py-3 font-semibold text-primary transition-colors hover:bg-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                >
                                    See pricing
                                </a>
                            </>
                        ) : (
                            <a
                                href="#contact"
                                className="group inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-colors hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                            >
                                Learn more
                                <ArrowRight
                                    size={18}
                                    className="transition-transform group-hover:translate-x-1"
                                />
                            </a>
                        )}
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
