// resources/js/components/programmes-section.tsx
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Clock, GraduationCap } from "lucide-react";

import Section from "@/components/section";
import type { Programme } from "@/types/programme";

const GRID_COLS: Record<2 | 3 | 4, string> = {
    2: "lg:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "lg:grid-cols-4",
};

interface ProgrammesSectionProps {
    programmes: Programme[];
    heading?: string;
    subheading?: string;
    viewAllUrl?: string;
    maxItems?: number;
    /** Columns on lg+ screens. Default: 4 */
    columns?: 2 | 3 | 4;
}

export default function ProgrammesSection({
    programmes = [],
    heading = "Courses & Programmes",
    subheading = "Explore the programmes shaping tomorrow's professionals.",
    viewAllUrl = "/programmes",
    maxItems,
    columns = 4,
}: ProgrammesSectionProps) {
    const reduceMotion = useReducedMotion();
    const [failedImages, setFailedImages] = useState<Record<string, boolean>>(
        {},
    );

    if (!programmes.length) return null;

    const visible =
        typeof maxItems === "number" && maxItems > 0
            ? programmes.slice(0, maxItems)
            : programmes;

    const handleImageError = (id: string | number) => {
        const key = String(id);
        setFailedImages((prev) =>
            prev[key] ? prev : { ...prev, [key]: true },
        );
    };

    return (
        <Section
            title={heading}
            description={subheading}
            actionLabel="All Programmes"
            actionHref={viewAllUrl}
            actionIcon={ArrowUpRight}
            margin="mb-10"
            columns={1}
            className="bg-muted/50 py-12 sm:py-16"
            contentClassName="block"
            useShell={true}
        >
            <motion.div
                initial={reduceMotion ? false : "hidden"}
                whileInView="show"
                viewport={{ once: true, amount: "some" }}
                variants={{
                    hidden: {},
                    show: {
                        transition: reduceMotion
                            ? { duration: 0 }
                            : { staggerChildren: 0.07 },
                    },
                }}
                className={`grid gap-6 sm:grid-cols-2 ${GRID_COLS[columns]}`}
            >
                {visible.map((programme) => {
                    const title = programme.name ?? "";
                    const school = programme.department?.name ?? "";
                    const awardType = programme.award_type?.trim() ?? "";
                    const url = `/programmes/${programme.code || programme.id}`;
                    const showImage =
                        Boolean(programme.image_url) &&
                        !failedImages[String(programme.id)];

                    return (
                        <motion.article
                            key={programme.id}
                            variants={{
                                hidden: { opacity: 0, y: 16 },
                                show: {
                                    opacity: 1,
                                    y: 0,
                                    transition: {
                                        duration: reduceMotion ? 0 : 0.4,
                                        ease: [0.22, 1, 0.36, 1],
                                    },
                                },
                            }}
                            className="group h-full"
                        >
                            <a
                                href={url}
                                aria-label={`View ${title}`}
                                className="flex h-full flex-col overflow-hidden rounded-none border border-border bg-card text-card-foreground transition-colors duration-200 hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            >
                                {/* Media */}
                                <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-muted">
                                    {showImage ? (
                                        <img
                                            src={programme.image_url as string}
                                            alt={title}
                                            loading="lazy"
                                            onError={() =>
                                                handleImageError(programme.id)
                                            }
                                            className={`h-full w-full object-cover ${
                                                reduceMotion
                                                    ? ""
                                                    : "transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                                            }`}
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-primary/5 text-primary/35">
                                            <GraduationCap
                                                className="h-14 w-14"
                                                strokeWidth={1.35}
                                                aria-hidden="true"
                                            />
                                        </div>
                                    )}

                                    {awardType && (
                                        <span className="absolute left-0 top-0 inline-flex items-center rounded-none bg-background/95 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-foreground backdrop-blur-sm">
                                            {awardType}
                                        </span>
                                    )}
                                </div>

                                {/* Content */}
                                <div className="flex flex-1 flex-col p-6">
                                    {school && (
                                        <p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">
                                            <span
                                                className="h-2 w-2 shrink-0 rounded-none bg-primary"
                                                aria-hidden="true"
                                            />
                                            <span className="truncate">
                                                {school}
                                            </span>
                                        </p>
                                    )}

                                    <h3 className="line-clamp-2 text-lg font-extrabold leading-snug tracking-[-0.02em] text-foreground transition-colors duration-200 group-hover:text-primary sm:text-xl">
                                        {title}
                                    </h3>

                                    {/* Hairline Metadata Footer */}
                                    <div className="mt-auto pt-5">
                                        <div className="flex items-center justify-between gap-3 border-t border-border/80 pt-4 text-[13px] text-muted-foreground sm:text-sm">
                                            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
                                                {programme.duration_label && (
                                                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
                                                        <GraduationCap
                                                            className="h-4 w-4 shrink-0 text-primary"
                                                            strokeWidth={2}
                                                            aria-hidden="true"
                                                        />
                                                        <span>
                                                            {
                                                                programme.duration_label
                                                            }
                                                        </span>
                                                    </span>
                                                )}

                                                {programme.total_credit_hours ? (
                                                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium tabular-nums">
                                                        <Clock
                                                            className="h-4 w-4 shrink-0 text-muted-foreground"
                                                            strokeWidth={2}
                                                            aria-hidden="true"
                                                        />
                                                        <span>
                                                            {
                                                                programme.total_credit_hours
                                                            }{" "}
                                                            credits
                                                        </span>
                                                    </span>
                                                ) : null}
                                            </div>

                                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-none border border-border bg-muted/50 text-primary transition-colors duration-200 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                                                <ArrowUpRight
                                                    className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                                                    aria-hidden="true"
                                                />
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </a>
                        </motion.article>
                    );
                })}
            </motion.div>
        </Section>
    );
}
