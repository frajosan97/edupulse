import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

import { shell } from "@/lib/tokens";

// Mock data for functionality preview (replace with your actual data source)
const MOCK_ANNOUNCEMENTS = [
    {
        id: 1,
        text: "Final Examinations Timetable For Second Semester 2025/2026 Academic Year",
        href: "/exams",
    },
    {
        id: 2,
        text: "Opening Day & Orientation Schedule for New Students",
        href: "/orientation",
    },
    {
        id: 3,
        text: "Fee Structure and Payment Guidelines Update",
        href: "/fees",
    },
];

const AUTOPLAY_MS = 5000;

export default function Announcements() {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const reduceMotion = useReducedMotion();

    const count = MOCK_ANNOUNCEMENTS.length;

    const goToSlide = (next: number) => {
        if (!count) return;
        setIndex((next + count) % count);
    };

    useEffect(() => {
        if (paused || reduceMotion || count < 2) return;

        const timer = window.setTimeout(
            () => goToSlide(index + 1),
            AUTOPLAY_MS,
        );
        return () => window.clearTimeout(timer);
    }, [index, paused, reduceMotion, count]);

    if (!count) return null;

    const current = MOCK_ANNOUNCEMENTS[index];

    return (
        <div
            className="flex h-11 w-full overflow-hidden bg-secondary text-secondary-foreground"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
        >
            <div
                className="flex shrink-0 items-center bg-accent px-5 pr-8 text-[15px] font-medium text-accent-foreground"
                style={{
                    clipPath:
                        "polygon(0 0, 100% 0, calc(100% - 16px) 100%, 0 100%)",
                }}
            >
                Highlights
            </div>

            {/* Scrolling Text Content */}
            <div className="relative flex flex-1 items-center overflow-hidden px-2 sm:px-4">
                <AnimatePresence mode="wait">
                    <motion.a
                        key={current.id}
                        href={current.href}
                        initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: reduceMotion ? 0 : -10 }}
                        transition={{ duration: reduceMotion ? 0 : 0.35 }}
                        className="truncate text-[15px] transition-opacity hover:opacity-80"
                        title={current.text}
                    >
                        {current.text}
                    </motion.a>
                </AnimatePresence>
            </div>

            {/* Navigation Controls */}
            {count > 1 && (
                <div className="flex shrink-0 items-center gap-1 pr-3">
                    <button
                        type="button"
                        onClick={() => goToSlide(index - 1)}
                        aria-label="Previous announcement"
                        className="flex h-7 w-7 items-center justify-center rounded text-secondary-foreground/70 transition-colors hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                        <ChevronLeft size={18} />
                    </button>
                    <button
                        type="button"
                        onClick={() => goToSlide(index + 1)}
                        aria-label="Next announcement"
                        className="flex h-7 w-7 items-center justify-center rounded text-secondary-foreground/70 transition-colors hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                        <ChevronRight size={18} />
                    </button>
                </div>
            )}
        </div>
    );
}
