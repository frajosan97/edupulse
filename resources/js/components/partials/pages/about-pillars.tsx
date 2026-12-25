// resources/js/components/about-pillars.tsx
import { motion, useReducedMotion } from "framer-motion";
import {
    ArrowRight,
    Check,
    HeartHandshake,
    Lightbulb,
    Target,
} from "lucide-react";

import { useAppData } from "@/hooks/use-app-data";

interface Pillar {
    id: "mission" | "vision" | "values";
    title: string;
    eyebrow: string;
    description?: string;
    points?: string[];
    learnMoreUrl: string;
}

const ICONS = {
    mission: Target,
    vision: Lightbulb,
    values: HeartHandshake,
} as const;

function PillarCard({
    pillar,
    index,
    reduceMotion,
}: {
    pillar: Pillar;
    index: number;
    reduceMotion: boolean | null;
}) {
    const Icon = ICONS[pillar.id] ?? Target;

    return (
        <motion.article
            variants={{
                hidden: { opacity: 0, y: reduceMotion ? 0 : 18 },
                show: {
                    opacity: 1,
                    y: 0,
                    transition: {
                        duration: reduceMotion ? 0 : 0.38,
                        ease: "easeOut",
                    },
                },
            }}
            className="group relative flex h-full flex-col overflow-hidden rounded-none border border-border bg-card p-7 text-card-foreground transition-colors duration-200 hover:border-primary/50 sm:p-8 lg:p-9"
        >
            {/* Architectural top accent bar revealed on hover */}
            <span
                className="pointer-events-none absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100"
                aria-hidden="true"
            />

            {/* Header: sharp square icon frame + bold editorial numeral */}
            <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-6">
                <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-none bg-primary/10 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon
                        className="h-5 w-5"
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />
                </div>

                <span className="font-mono text-4xl font-extrabold leading-none tracking-[-0.04em] tabular-nums text-foreground/15 transition-colors duration-200 group-hover:text-primary/30">
                    {String(index + 1).padStart(2, "0")}
                </span>
            </div>

            {/* Body */}
            <div className="mt-6 flex-1">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                    {pillar.eyebrow}
                </p>

                <h3 className="mt-2 text-2xl font-extrabold leading-tight tracking-[-0.025em] text-foreground sm:text-[26px]">
                    {pillar.title}
                </h3>

                {pillar.description && (
                    <p className="mt-4 text-[15px] leading-[1.68] text-muted-foreground sm:text-base">
                        {pillar.description}
                    </p>
                )}

                {pillar.points && pillar.points.length > 0 && (
                    <ul className="mt-5 space-y-3">
                        {pillar.points.map((point) => (
                            <li
                                key={point}
                                className="flex items-start gap-3 text-[15px] leading-snug text-muted-foreground sm:text-base"
                            >
                                <span
                                    className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-none bg-primary/10 text-primary"
                                    aria-hidden="true"
                                >
                                    <Check
                                        className="h-3 w-3"
                                        strokeWidth={2.75}
                                    />
                                </span>
                                <span>{point}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Clean hairline footer link */}
            <div className="mt-8 border-t border-border/80 pt-5">
                <a
                    href={pillar.learnMoreUrl}
                    className="inline-flex items-center gap-2 rounded-none text-sm font-bold uppercase tracking-[0.08em] text-primary transition-colors duration-150 hover:text-primary/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                >
                    <span>Learn more</span>
                    <ArrowRight
                        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                        aria-hidden="true"
                    />
                </a>
            </div>
        </motion.article>
    );
}

export default function AboutPillars() {
    const { contacts } = useAppData();
    const reduceMotion = useReducedMotion();

    const mission = contacts.mission?.trim();
    const vision = contacts.vision?.trim();
    const coreValues = (contacts.core_values ?? [])
        .map((value) => value.trim())
        .filter(Boolean);

    const pillars: Pillar[] = [
        ...(mission
            ? [
                  {
                      id: "mission" as const,
                      eyebrow: "Purpose",
                      title: "Mission Statement",
                      description: mission,
                      learnMoreUrl: "#mission",
                  },
              ]
            : []),
        ...(vision
            ? [
                  {
                      id: "vision" as const,
                      eyebrow: "Direction",
                      title: "Vision Statement",
                      description: vision,
                      learnMoreUrl: "#vision",
                  },
              ]
            : []),
        ...(coreValues.length > 0
            ? [
                  {
                      id: "values" as const,
                      eyebrow: "Principles",
                      title: "Core Values",
                      points: coreValues,
                      learnMoreUrl: "#values",
                  },
              ]
            : []),
    ];

    if (pillars.length === 0) {
        return null;
    }

    const gridClass =
        pillars.length === 1
            ? "mx-auto grid max-w-xl grid-cols-1 gap-6"
            : pillars.length === 2
              ? "grid grid-cols-1 gap-6 md:grid-cols-2"
              : "grid grid-cols-1 gap-6 md:grid-cols-3";

    return (
        <motion.div
            initial={reduceMotion ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, amount: "some" }}
            variants={{
                hidden: {},
                show: {
                    transition: { staggerChildren: reduceMotion ? 0 : 0.08 },
                },
            }}
            className={gridClass}
        >
            {pillars.map((pillar, index) => (
                <PillarCard
                    key={pillar.id}
                    pillar={pillar}
                    index={index}
                    reduceMotion={reduceMotion}
                />
            ))}
        </motion.div>
    );
}
