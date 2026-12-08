import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

import { useAppData } from "@/hooks/use-app-data";
import { shell } from "@/lib/tokens";

const AUTOPLAY_MS = 6500;

export default function Hero() {
    const { slides } = useAppData();
    const reduceMotion = useReducedMotion();

    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);

    const count = slides.length;

    const goToSlide = (next: number) => {
        if (!count) return;
        setIndex((next + count) % count);
    };

    useEffect(() => {
        if (index >= count) setIndex(0);
    }, [index, count]);

    useEffect(() => {
        if (paused || reduceMotion || count < 2) return;

        const timer = window.setTimeout(
            () => goToSlide(index + 1),
            AUTOPLAY_MS,
        );
        return () => window.clearTimeout(timer);
    }, [index, paused, reduceMotion, count]);

    if (!count) return null;

    const slide = slides[index];
    const slideKey = slide.id ?? index;

    return (
        <section
            id="home"
            className="group relative h-[clamp(560px,80vh,680px)] overflow-hidden bg-primary text-primary-foreground"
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
            aria-label="Featured modules"
            style={{ touchAction: "pan-y" }}
        >
            <AnimatePresence initial={false}>
                <motion.div
                    key={slideKey}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 1.1 }}
                    className="absolute inset-0"
                >
                    <img
                        src={slide.image}
                        alt=""
                        className="h-full w-full object-cover"
                        onError={(event) => {
                            event.currentTarget.style.display = "none";
                        }}
                    />
                </motion.div>
            </AnimatePresence>

            {/* No overlay / no gradient — image is rendered as-is. */}

            <div
                className={`${shell} relative flex h-full flex-col justify-end pb-10 pt-6 lg:pb-16`}
            >
                <AnimatePresence mode="wait">
                    <motion.div
                        key={slideKey}
                        initial={{ opacity: 0, y: reduceMotion ? 0 : 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduceMotion ? 0 : 0.45 }}
                        className="w-full max-w-2xl border-l-4 border-accent bg-primary/50 py-4 pl-5 pr-6 shadow-lg sm:py-5 sm:pl-6"
                        aria-live="polite"
                    >
                        <h1 className="text-lg font-bold leading-snug tracking-tight text-primary-foreground sm:text-xl lg:text-2xl">
                            {slide.title}
                        </h1>

                        {slide.text && (
                            <p className="mt-2 max-w-xl text-sm leading-relaxed text-primary-foreground/85 sm:text-[15px]">
                                {slide.text}
                            </p>
                        )}

                        {slide.href && (
                            <a
                                href={slide.href}
                                className="group/link mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-colors hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                            >
                                {slide.cta || "Read the story"}
                                <ArrowRight
                                    size={16}
                                    className="transition-transform group-hover/link:translate-x-1"
                                    aria-hidden="true"
                                />
                            </a>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>

            {count > 1 && (
                <>
                    <button
                        type="button"
                        onClick={() => goToSlide(index - 1)}
                        aria-label="Previous slide"
                        className="absolute inset-y-0 left-2 my-auto flex h-9 w-9 items-center justify-center rounded-full border border-primary-foreground/25 bg-primary/50 text-primary-foreground transition-colors hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:left-4 sm:h-11 sm:w-11"
                    >
                        <ChevronLeft size={20} aria-hidden="true" />
                    </button>

                    <button
                        type="button"
                        onClick={() => goToSlide(index + 1)}
                        aria-label="Next slide"
                        className="absolute inset-y-0 right-2 my-auto flex h-9 w-9 items-center justify-center rounded-full border border-primary-foreground/25 bg-primary/50 text-primary-foreground transition-colors hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:right-4 sm:h-11 sm:w-11"
                    >
                        <ChevronRight size={20} aria-hidden="true" />
                    </button>
                </>
            )}
        </section>
    );
}
