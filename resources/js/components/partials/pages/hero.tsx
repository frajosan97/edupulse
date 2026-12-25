// resources/js/components/hero.tsx
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, TouchEvent } from "react";

import { useAppData } from "@/hooks/use-app-data";
import { shell } from "@/lib/tokens";

const AUTOPLAY_MS = 6500;
const SWIPE_THRESHOLD = 48;

export default function Hero() {
    const { slides } = useAppData();
    const reduceMotion = useReducedMotion();

    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const [failedImages, setFailedImages] = useState<Record<string, boolean>>(
        {},
    );
    const touchStartX = useRef<number | null>(null);

    const count = slides.length;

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
        if (paused || reduceMotion || count < 2) return;

        const timer = window.setTimeout(
            () => goToSlide(index + 1),
            AUTOPLAY_MS,
        );
        return () => window.clearTimeout(timer);
    }, [index, paused, reduceMotion, count, goToSlide]);

    if (!count) return null;

    const safeIndex = index < count ? index : 0;
    const slide = slides[safeIndex];
    const slideKey = String(slide.id ?? safeIndex);
    const showImage = Boolean(slide.image) && !failedImages[slideKey];

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (count < 2) return;
        if (event.key === "ArrowLeft") {
            event.preventDefault();
            goToSlide(safeIndex - 1);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            goToSlide(safeIndex + 1);
        }
    };

    const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
        touchStartX.current = event.changedTouches[0]?.clientX ?? null;
    };

    const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
        if (touchStartX.current === null || count < 2) return;
        const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;

        if (Math.abs(delta) >= SWIPE_THRESHOLD) {
            goToSlide(delta < 0 ? safeIndex + 1 : safeIndex - 1);
        }
    };

    return (
        <section
            id="home"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative h-[clamp(540px,80vh,720px)] overflow-hidden bg-primary text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={(event) => {
                if (
                    !event.currentTarget.contains(
                        event.relatedTarget as Node | null,
                    )
                ) {
                    setPaused(false);
                }
            }}
            aria-roledescription="carousel"
            aria-label="Featured highlights"
            style={{ touchAction: "pan-y" }}
        >
            {/* Full-bleed unfiltered slide image */}
            <AnimatePresence initial={false}>
                <motion.div
                    key={slideKey}
                    initial={{
                        opacity: 0,
                        scale: reduceMotion ? 1 : 1.035,
                    }}
                    animate={{
                        opacity: 1,
                        scale: 1,
                    }}
                    exit={{ opacity: 0 }}
                    transition={{
                        opacity: { duration: reduceMotion ? 0 : 0.85 },
                        scale: {
                            duration: reduceMotion ? 0 : 5.5,
                            ease: "easeOut",
                        },
                    }}
                    className="absolute inset-0"
                >
                    {showImage && (
                        <img
                            src={slide.image}
                            alt=""
                            className="h-full w-full object-cover"
                            onError={() =>
                                setFailedImages((prev) => ({
                                    ...prev,
                                    [slideKey]: true,
                                }))
                            }
                        />
                    )}
                </motion.div>
            </AnimatePresence>

            {/* Compact translucent caption panel & sharp control rail */}
            <div
                className={`${shell} relative flex h-full flex-col justify-end gap-4 pb-6 pt-10 sm:pb-8 lg:pb-10`}
            >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={slideKey}
                            initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: reduceMotion ? 0 : -6 }}
                            transition={{
                                duration: reduceMotion ? 0 : 0.35,
                                ease: "easeOut",
                            }}
                            className="w-fit max-w-full rounded-none border border-primary-foreground/25 border-l-4 border-l-accent bg-primary/45 px-5 py-3.5 text-primary-foreground shadow-lg backdrop-blur-[3px] sm:px-6 sm:py-4 lg:max-w-4xl"
                            aria-live="polite"
                        >
                            {count > 1 && (
                                <p className="mb-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-accent drop-shadow-sm">
                                    {String(safeIndex + 1).padStart(2, "0")} /{" "}
                                    {String(count).padStart(2, "0")}
                                </p>
                            )}

                            <h1 className="text-lg font-bold leading-snug tracking-[-0.02em] text-primary-foreground drop-shadow-sm sm:text-xl lg:text-2xl">
                                {slide.title}
                            </h1>

                            {slide.text && (
                                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-primary-foreground/95 drop-shadow-sm sm:text-sm">
                                    {slide.text}
                                </p>
                            )}

                            {slide.href && (
                                <div className="mt-3.5">
                                    <a
                                        href={slide.href}
                                        className="group/link inline-flex items-center gap-2 rounded-none bg-accent px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                                    >
                                        <span>{slide.cta || "Read more"}</span>
                                        <ArrowRight
                                            className="h-3.5 w-3.5 transition-transform duration-150 group-hover/link:translate-x-0.5"
                                            aria-hidden="true"
                                        />
                                    </a>
                                </div>
                            )}
                        </motion.div>
                    </AnimatePresence>

                    {count > 1 && (
                        <div className="flex items-center justify-between gap-5 lg:flex-col lg:items-end lg:gap-4">
                            <div
                                className="flex items-center gap-2"
                                role="tablist"
                                aria-label="Choose slide"
                            >
                                {slides.map((s, idx) => {
                                    const isCurrent = idx === safeIndex;
                                    return (
                                        <button
                                            key={s.id ?? idx}
                                            type="button"
                                            role="tab"
                                            aria-selected={isCurrent}
                                            aria-label={`Go to slide ${idx + 1}: ${s.title}`}
                                            onClick={() => goToSlide(idx)}
                                            className="group/bar rounded-none py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                        >
                                            <span
                                                className={`relative block h-1 overflow-hidden rounded-none transition-all duration-300 ${
                                                    isCurrent
                                                        ? "w-12 bg-primary-foreground/35"
                                                        : "w-6 bg-primary-foreground/35 group-hover/bar:bg-primary-foreground/65"
                                                }`}
                                            >
                                                {isCurrent && (
                                                    <motion.span
                                                        key={`progress-${slideKey}-${paused}`}
                                                        initial={{ scaleX: 0 }}
                                                        animate={{ scaleX: 1 }}
                                                        transition={{
                                                            duration:
                                                                paused ||
                                                                reduceMotion
                                                                    ? 0
                                                                    : AUTOPLAY_MS /
                                                                      1000,
                                                            ease: "linear",
                                                        }}
                                                        style={{
                                                            transformOrigin:
                                                                "left center",
                                                        }}
                                                        className="absolute inset-0 bg-accent"
                                                    />
                                                )}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => goToSlide(safeIndex - 1)}
                                    aria-label="Previous slide"
                                    className="inline-flex h-10 w-10 items-center justify-center rounded-none border border-primary-foreground/30 bg-primary/45 text-primary-foreground backdrop-blur-[3px] transition-colors hover:border-accent hover:bg-primary/70 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                >
                                    <ChevronLeft
                                        className="h-5 w-5"
                                        aria-hidden="true"
                                    />
                                </button>

                                <button
                                    type="button"
                                    onClick={() => goToSlide(safeIndex + 1)}
                                    aria-label="Next slide"
                                    className="inline-flex h-10 w-10 items-center justify-center rounded-none border border-primary-foreground/30 bg-primary/45 text-primary-foreground backdrop-blur-[3px] transition-colors hover:border-accent hover:bg-primary/70 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                >
                                    <ChevronRight
                                        className="h-5 w-5"
                                        aria-hidden="true"
                                    />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
