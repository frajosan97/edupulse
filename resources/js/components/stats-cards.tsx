import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const easeOut = [0.16, 1, 0.3, 1] as const;

export type StatCardTone = "success" | "warning" | "danger";

type StatCardIcon = React.ComponentType<{ className?: string }>;

export interface StatCardData {
    id: string;
    title?: string;
    label?: string;
    value: React.ReactNode;
    icon: StatCardIcon;
    hint?: React.ReactNode;
    description?: React.ReactNode;
    accent?: boolean;
    tone?: StatCardTone;
    className?: string;
}

interface SharedStatsCardsProps {
    className?: string;
    staggerDelay?: number;
    cols?: number;
}

interface MultipleStatsCardsProps extends SharedStatsCardsProps {
    data: StatCardData[];
    title?: never;
    label?: never;
    value?: never;
    icon?: never;
    hint?: never;
    description?: never;
    id?: never;
    accent?: never;
    tone?: never;
}

interface SingleStatsCardProps extends SharedStatsCardsProps {
    data?: never;
    id?: string;
    title?: string;
    label?: string;
    value: React.ReactNode;
    icon: StatCardIcon;
    hint?: React.ReactNode;
    description?: React.ReactNode;
    accent?: boolean;
    tone?: StatCardTone;
}

export type StatsCardsProps = MultipleStatsCardsProps | SingleStatsCardProps;

/* -------------------------------------------------------------------------- */
/* Stats Cards                                                                */
/* -------------------------------------------------------------------------- */

export function StatsCards(props: StatsCardsProps) {
    const { className, staggerDelay = 0.05, cols } = props;

    // Individual card mode
    if (!("data" in props) || !props.data) {
        return (
            <StatCardItem
                {...props}
                id={props.id ?? "stat-card"}
                hint={props.description ?? props.hint}
            />
        );
    }

    const { data } = props;

    if (data.length === 0) return null;

    const count = data.length;

    const colClasses: Record<number, string> = {
        1: "grid-cols-1",
        2: "grid-cols-1 sm:grid-cols-2",
        3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
        4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
        5: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5",
        6: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6",
    };

    const gridClass = cols
        ? (colClasses[cols] ??
          "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4")
        : count <= 6
          ? colClasses[count]
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

    return (
        <div className={cn("grid items-stretch gap-3", gridClass, className)}>
            {data.map((stat, index) => (
                <StatCardItem
                    key={stat.id}
                    {...stat}
                    hint={stat.description ?? stat.hint}
                    delay={index * staggerDelay}
                />
            ))}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Stat Card                                                                  */
/* -------------------------------------------------------------------------- */

interface StatCardItemProps extends Omit<StatCardData, "description"> {
    delay?: number;
}

function StatCardItem({
    id,
    icon: Icon,
    title,
    label,
    value,
    hint,
    accent = false,
    tone,
    className,
    delay = 0,
}: StatCardItemProps) {
    const heading = title ?? label;

    const toneClasses: Record<StatCardTone, string> = {
        success: "border-emerald-500/30",
        warning: "border-amber-500/30",
        danger: "border-red-500/30",
    };

    return (
        <motion.div
            key={id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: 0.35,
                delay,
                ease: easeOut,
            }}
            className={cn(
                "group relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-xl border bg-card p-4 shadow-sm transition-shadow duration-200 hover:shadow-md",
                accent && "border-primary/30",
                tone && toneClasses[tone],
                className,
            )}
        >
            {/* Background pattern */}
            <div
                aria-hidden="true"
                className={cn(
                    "pointer-events-none absolute inset-0 opacity-[0.035] transition-opacity duration-500 group-hover:opacity-[0.07]",
                    "[background-image:radial-gradient(circle_at_1px_1px,currentColor_1px,transparent_0)] [background-size:12px_12px]",
                    accent ? "text-primary" : "text-foreground",
                )}
            />

            {/* Decorative accent */}
            <div
                aria-hidden="true"
                className={cn(
                    "pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-[0.06] transition-transform duration-500 group-hover:scale-125",
                    accent ? "bg-primary" : "bg-foreground",
                )}
            />

            <div className="relative flex min-w-0 flex-col">
                {/* Heading */}
                {heading && (
                    <div className="flex min-w-0 items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <Icon className="h-3.5 w-3.5 shrink-0" />

                        <span className="truncate">{heading}</span>
                    </div>
                )}

                {/* Icon without heading */}
                {!heading && (
                    <div className="text-muted-foreground">
                        <Icon className="h-4 w-4" />
                    </div>
                )}

                {/* Value */}
                <div
                    className={cn(
                        "min-w-0 text-xl font-semibold tracking-tight text-foreground",
                        heading ? "mt-2" : "mt-2",
                    )}
                >
                    {value}
                </div>

                {/* Description */}
                {hint && (
                    <div className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {hint}
                    </div>
                )}
            </div>
        </motion.div>
    );
}
