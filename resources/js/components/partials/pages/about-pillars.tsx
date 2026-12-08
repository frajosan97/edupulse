import { motion, useReducedMotion } from "framer-motion";
import { ChevronRight, Target, Lightbulb, HeartHandshake } from "lucide-react";

import { useAppData } from "@/hooks/use-app-data";

interface Pillar {
    id: string;
    title: string;
    description?: string;
    points?: string[];
    learnMoreUrl: string;
}

const ICONS = {
    mission: Target,
    vision: Lightbulb,
    values: HeartHandshake,
};

function PillarCard({ pillar }: { pillar: Pillar }) {
    const Icon = ICONS[pillar.id as keyof typeof ICONS] ?? Target;

    return (
        <motion.article
            variants={{
                hidden: { opacity: 0, y: 20 },
                show: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.4 },
                },
            }}
            className="group flex h-full flex-col overflow-hidden bg-card shadow-[0_4px_20px_-4px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_30px_-5px_rgba(0,0,0,0.14)]"
        >
            <div className="flex flex-1 flex-col items-center px-6 py-10 text-center">
                <div className="mb-6 flex size-20 items-center justify-center text-secondary">
                    <Icon size={48} strokeWidth={1.5} aria-hidden="true" />
                </div>

                <h3 className="text-xl font-bold tracking-tight text-primary sm:text-2xl">
                    {pillar.title}
                </h3>

                {pillar.description && (
                    <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                        {pillar.description}
                    </p>
                )}

                {pillar.points?.length ? (
                    <ul className="mt-5 w-full space-y-3 text-left">
                        {pillar.points.map((point) => (
                            <li
                                key={point}
                                className="flex items-start gap-3 text-[15px] leading-relaxed text-muted-foreground"
                            >
                                <span
                                    className="mt-2 size-1.5 shrink-0 bg-accent"
                                    aria-hidden="true"
                                />
                                <span>{point}</span>
                            </li>
                        ))}
                    </ul>
                ) : null}
            </div>

            <a
                href={pillar.learnMoreUrl}
                className="flex items-center justify-center gap-2 border-t border-border bg-primary py-4 text-sm font-semibold tracking-wide text-primary-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            >
                Learn More
                <ChevronRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                />
            </a>
        </motion.article>
    );
}

export default function AboutPillars() {
    const { contacts } = useAppData();
    const reduceMotion = useReducedMotion();

    const coreValues = contacts.core_values?.filter((value) => value.trim());

    const pillars: Pillar[] = [
        {
            id: "mission",
            title: "Mission statement",
            description:
                contacts.mission?.trim() ||
                "To train and develop human resources equipped with innovative skills.",
            learnMoreUrl: "#mission",
        },
        {
            id: "vision",
            title: "Vision statement",
            description:
                contacts.vision?.trim() ||
                "To be a leading University in quality training, strategic research, and community impact.",
            learnMoreUrl: "#vision",
        },
        {
            id: "values",
            title: "Core Values",
            points: coreValues?.length
                ? coreValues
                : [
                      "Professionalism",
                      "Integrity, transparency and accountability",
                      "Innovation and creativity",
                  ],
            learnMoreUrl: "#values",
        },
    ];

    return (
        <motion.div
            initial={reduceMotion ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, margin: "-80px" }}
            variants={{
                hidden: {},
                show: {
                    transition: { staggerChildren: 0.1 },
                },
            }}
            className="grid gap-6 md:grid-cols-3"
        >
            {pillars.map((pillar) => (
                <PillarCard key={pillar.id} pillar={pillar} />
            ))}
        </motion.div>
    );
}
