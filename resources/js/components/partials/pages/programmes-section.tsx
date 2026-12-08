import { motion } from "framer-motion";
import { ArrowUpRight, GraduationCap, Clock } from "lucide-react";

import Section from "@/components/section";
import type { Programme } from "@/types/programme";

const itemMotion = {
    hidden: { opacity: 0, y: 24 },
    show: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.5,
            ease: [0.22, 1, 0.36, 1] as const,
        },
    },
};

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
    programmes,
    heading = "Courses & Programmes",
    subheading = "Explore the programmes shaping tomorrow's professionals.",
    viewAllUrl = "/programmes",
    maxItems,
    columns = 4,
}: ProgrammesSectionProps) {
    if (!programmes.length) return null;

    const visible = maxItems ? programmes.slice(0, maxItems) : programmes;

    return (
        <Section
            title={heading}
            description={subheading}
            actionLabel="All Programmes"
            actionHref={viewAllUrl}
            actionIcon={ArrowUpRight}
            margin="mb-8"
            columns={1}
            className="bg-muted py-5 sm:py-6"
            contentClassName="block"
            useShell={true}
        >
            <motion.div
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-80px" }}
                variants={{
                    hidden: {},
                    show: { transition: { staggerChildren: 0.1 } },
                }}
                className={`grid gap-x-6 gap-y-16 sm:grid-cols-2 ${GRID_COLS[columns]}`}
            >
                {visible.map((programme) => {
                    const title = programme.name ?? "";
                    const school = programme.department?.name ?? "";
                    const url = `/programmes/${programme.code || programme.id}`;

                    return (
                        <motion.article
                            key={programme.id}
                            variants={itemMotion}
                            className="group relative"
                        >
                            <a
                                href={url}
                                className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
                                aria-label={`View ${title}`}
                            >
                                {/* Image — only renders when the programme has one */}
                                {programme.image_url ? (
                                    <div className="relative aspect-[4/5] overflow-hidden bg-muted">
                                        <img
                                            src={programme.image_url}
                                            alt={title}
                                            loading="lazy"
                                            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                                        />
                                        <div className="absolute inset-0 bg-primary/0 transition-colors duration-500 group-hover:bg-primary/30" />
                                    </div>
                                ) : (
                                    <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-muted">
                                        <GraduationCap
                                            size={64}
                                            strokeWidth={1.25}
                                            className="text-muted-foreground/40"
                                            aria-hidden="true"
                                        />
                                    </div>
                                )}

                                {/* Programme level */}
                                <span className="absolute left-4 top-4 bg-background/95 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary backdrop-blur-sm">
                                    {programme.award_type}
                                </span>

                                {/* Details */}
                                <div className="relative z-10 mx-4 -mt-10 bg-card px-5 pb-5 pt-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.15)] transition-all duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.2)]">
                                    {school && (
                                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                                            {school}
                                        </p>
                                    )}

                                    <h3 className="text-base font-bold leading-snug tracking-tight text-primary transition-colors duration-200 group-hover:text-accent sm:text-lg">
                                        {title}
                                    </h3>

                                    <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                                        <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                            {programme.duration_label && (
                                                <span className="flex items-center gap-1">
                                                    <GraduationCap
                                                        size={12}
                                                        strokeWidth={2.5}
                                                        className="text-secondary"
                                                    />
                                                    {programme.duration_label}
                                                </span>
                                            )}

                                            {programme.total_credit_hours ? (
                                                <span className="flex items-center gap-1">
                                                    <Clock
                                                        size={12}
                                                        strokeWidth={2.5}
                                                        className="text-secondary"
                                                    />
                                                    {
                                                        programme.total_credit_hours
                                                    }{" "}
                                                    credits
                                                </span>
                                            ) : null}
                                        </div>

                                        <ArrowUpRight
                                            size={18}
                                            strokeWidth={2.5}
                                            className="shrink-0 text-primary opacity-0 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent group-hover:opacity-100"
                                            aria-hidden="true"
                                        />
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
