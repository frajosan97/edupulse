// resources/js/components/announcements.tsx
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
    ArrowRight,
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    Megaphone,
    Pause,
    Play,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { shell } from "@/lib/tokens";

export interface AnnouncementItem {
    id: string | number;
    text: string;
    href?: string | null;
}

interface AnnouncementsProps {
    items?: AnnouncementItem[];
    title?: string;
    autoplayMs?: number;
}

export default function Announcements({
    items = [],
    title = "Highlights",
    autoplayMs = 5500,
}: AnnouncementsProps) {
    const [index, setIndex] = useState(0);
    const [hoverPaused, setHoverPaused] = useState(false);
    const [userPaused, setUserPaused] = useState(false);
    const reduceMotion = useReducedMotion();

    const count = items.length;
    const isPaused = hoverPaused || userPaused;

    const goToSlide = useCallback(
        (next: number) => {
            if (!count) return;
            setIndex(((next % count) + count) % count);
        },
        [count],
    );

    useEffect(() => {
        if (count > 0 && index >= count) {
            setIndex(0);
        }
    }, [index, count]);

    useEffect(() => {
        if (isPaused || reduceMotion || count < 2) return;

        const timer = window.setTimeout(() => goToSlide(index + 1), autoplayMs);
        return () => window.clearTimeout(timer);
    }, [index, isPaused, reduceMotion, count, autoplayMs, goToSlide]);

    if (!count) return null;

    const safeIndex = index < count ? index : 0;
    const current = items[safeIndex];
    const hasLink = Boolean(current.href && current.href !== "#");
    const isExternal = Boolean(current.href?.startsWith("http"));

    const textClass =
        "group inline-flex max-w-full items-center gap-2 rounded-none text-sm font-medium text-secondary-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-[15px]";

    return (
        <section
            aria-label={title}
            aria-roledescription={count > 1 ? "carousel" : undefined}
            className="relative overflow-hidden border-b border-border bg-secondary text-secondary-foreground"
            onMouseEnter={() => setHoverPaused(true)}
            onMouseLeave={() => setHoverPaused(false)}
            onFocus={() => setHoverPaused(true)}
            onBlur={(event) => {
                if (
                    !event.currentTarget.contains(
                        event.relatedTarget as Node | null,
                    )
                ) {
                    setHoverPaused(false);
                }
            }}
        >
            <div
                className={`${shell} flex min-h-12 items-center gap-3 py-2 sm:gap-4`}
            >
                {/* Sharp label block */}
                <div className="flex shrink-0 items-center gap-2.5 border-r border-border pr-3 sm:pr-4">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-none bg-accent text-accent-foreground">
                        <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="hidden text-xs font-bold uppercase tracking-[0.14em] text-secondary-foreground sm:inline">
                        {title}
                    </span>
                </div>

                {/* Ticker text */}
                <div
                    className="relative flex min-w-0 flex-1 items-center overflow-hidden"
                    aria-live={isPaused ? "polite" : "off"}
                >
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={current.id}
                            initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
                            transition={{
                                duration: reduceMotion ? 0 : 0.28,
                                ease: "easeOut",
                            }}
                            className="min-w-0 flex-1"
                        >
                            {hasLink ? (
                                <a
                                    href={current.href!}
                                    target={isExternal ? "_blank" : undefined}
                                    rel={
                                        isExternal
                                            ? "noopener noreferrer"
                                            : undefined
                                    }
                                    title={current.text}
                                    className={`${textClass} hover:text-primary`}
                                >
                                    <span className="truncate">
                                        {current.text}
                                    </span>
                                    {isExternal ? (
                                        <ArrowUpRight
                                            className="h-4 w-4 shrink-0 opacity-65 transition-transform duration-150 group-hover:-translate-y-px group-hover:translate-x-px group-hover:opacity-100"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <ArrowRight
                                            className="h-4 w-4 shrink-0 opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
                                            aria-hidden="true"
                                        />
                                    )}
                                </a>
                            ) : (
                                <span
                                    title={current.text}
                                    className={`${textClass} cursor-default`}
                                >
                                    <span className="truncate">
                                        {current.text}
                                    </span>
                                </span>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Sharp square controls */}
                {count > 1 && (
                    <div className="flex shrink-0 items-center gap-1">
                        <span className="mr-1.5 hidden font-mono text-xs font-semibold tabular-nums text-secondary-foreground/70 md:inline">
                            {String(safeIndex + 1).padStart(2, "0")}/
                            {String(count).padStart(2, "0")}
                        </span>

                        {!reduceMotion && (
                            <button
                                type="button"
                                onClick={() => setUserPaused((p) => !p)}
                                aria-pressed={userPaused}
                                aria-label={
                                    userPaused
                                        ? "Resume announcements"
                                        : "Pause announcements"
                                }
                                title={userPaused ? "Resume" : "Pause"}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-border/70 text-secondary-foreground/80 transition-colors hover:bg-secondary-foreground/10 hover:text-secondary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                {userPaused ? (
                                    <Play
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Pause
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => goToSlide(safeIndex - 1)}
                            aria-label="Previous announcement"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-border/70 text-secondary-foreground/80 transition-colors hover:bg-secondary-foreground/10 hover:text-secondary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <ChevronLeft
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                        </button>

                        <button
                            type="button"
                            onClick={() => goToSlide(safeIndex + 1)}
                            aria-label="Next announcement"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-border/70 text-secondary-foreground/80 transition-colors hover:bg-secondary-foreground/10 hover:text-secondary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <ChevronRight
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                )}
            </div>

            {count > 1 && !reduceMotion && (
                <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-border/50"
                    aria-hidden="true"
                >
                    <motion.div
                        key={`ticker-${current.id}-${isPaused}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                            duration: isPaused ? 0 : autoplayMs / 1000,
                            ease: "linear",
                        }}
                        style={{ transformOrigin: "left center" }}
                        className="h-full w-full bg-accent"
                    />
                </div>
            )}
        </section>
    );
}
