// resources/js/components/student-life-section.tsx
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Camera, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";

import Section from "@/components/section";
import useAppData from "@/hooks/use-app-data";

export interface LifeMoment {
    id: string | number;
    imageUrl: string;
    caption?: string;
    featured?: boolean;
}

function typeLabel(type?: string | null): string {
    if (!type) return "Campus";
    const t = type.toLowerCase();
    if (t.includes("university")) return "University";
    if (t.includes("college")) return "College";
    if (t.includes("polytechnic")) return "Polytechnic";
    if (t.includes("institute")) return "Institute";
    if (t.includes("school")) return "School";
    return "Campus";
}

function defaultHeading(type?: string | null, name?: string | null): string {
    const label = typeLabel(type);
    return name ? `Life at ${name}` : `Life at the ${label}`;
}

function defaultSubheading(type?: string | null, name?: string | null): string {
    const who = name ?? "our community";
    const t = (type ?? "").toLowerCase();

    if (t.includes("university")) {
        return `From graduation ceremonies to cultural festivals, explore the moments that define life at ${who}.`;
    }
    if (t.includes("college")) {
        return `A glimpse into everyday life at ${who} — classrooms, clubs, events, and the people who make it feel like home.`;
    }
    if (t.includes("polytechnic")) {
        return `Workshops, showcases, and student life at ${who} — see what happens beyond the lab.`;
    }
    if (t.includes("school")) {
        return `Everyday moments at ${who} — assemblies, sports, celebrations, and the friendships built along the way.`;
    }
    return `From ceremonies to cultural festivals, explore the moments that define ${who}.`;
}

interface StudentLifeSectionProps {
    items: LifeMoment[];
    heading?: string;
    subheading?: string;
    viewAllUrl?: string;
}

export default function StudentLifeSection({
    items = [],
    heading,
    subheading,
    viewAllUrl = "/student-life",
}: StudentLifeSectionProps) {
    const { tenant } = useAppData();
    const reduceMotion = useReducedMotion();
    const [failedImages, setFailedImages] = useState<Record<string, boolean>>(
        {},
    );
    const [activeIndex, setActiveIndex] = useState<number | null>(null);

    const label = typeLabel(tenant?.institution_type);
    const resolvedHeading =
        heading ?? defaultHeading(tenant?.institution_type, tenant?.name);
    const resolvedSubheading =
        subheading ?? defaultSubheading(tenant?.institution_type, tenant?.name);

    const validItems = items.filter(
        (moment) =>
            Boolean(moment.imageUrl) && !failedImages[String(moment.id)],
    );

    useEffect(() => {
        if (activeIndex === null) return;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setActiveIndex(null);
            } else if (event.key === "ArrowRight") {
                setActiveIndex((prev) =>
                    prev === null ? null : (prev + 1) % validItems.length,
                );
            } else if (event.key === "ArrowLeft") {
                setActiveIndex((prev) =>
                    prev === null
                        ? null
                        : (prev - 1 + validItems.length) % validItems.length,
                );
            }
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [activeIndex, validItems.length]);

    if (!items || items.length === 0) return null;

    const handleImageError = (id: string | number) => {
        const key = String(id);
        setFailedImages((prev) =>
            prev[key] ? prev : { ...prev, [key]: true },
        );
    };

    const currentMoment =
        activeIndex !== null ? (validItems[activeIndex] ?? null) : null;

    const goPrev = () => {
        if (!validItems.length) return;
        setActiveIndex((prev) =>
            prev === null
                ? 0
                : (prev - 1 + validItems.length) % validItems.length,
        );
    };

    const goNext = () => {
        if (!validItems.length) return;
        setActiveIndex((prev) =>
            prev === null ? 0 : (prev + 1) % validItems.length,
        );
    };

    return (
        <Section
            icon={Camera}
            eyebrow={`${label} Life`}
            title={resolvedHeading}
            description={resolvedSubheading}
            actionLabel="Explore Life Here"
            actionHref={viewAllUrl}
            columns={1}
            margin="mb-10"
            className="bg-background py-12 sm:py-16"
            contentClassName="block"
            useShell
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
                            : { staggerChildren: 0.06 },
                    },
                }}
                className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4 [grid-auto-flow:dense]"
            >
                {items.map((moment, idx) => {
                    const isFailed = Boolean(failedImages[String(moment.id)]);
                    const validIdx = validItems.findIndex(
                        (item) => item.id === moment.id,
                    );
                    const isFirstFeatured =
                        Boolean(moment.featured) &&
                        items.findIndex((entry) => entry.featured) === idx;
                    const featuredClasses = moment.featured
                        ? isFirstFeatured
                            ? "col-span-2 row-span-2 lg:col-start-3 lg:row-start-1"
                            : "col-span-2 row-span-2"
                        : "";

                    return (
                        <motion.figure
                            key={moment.id}
                            variants={{
                                hidden: { opacity: 0, scale: 0.97 },
                                show: {
                                    opacity: 1,
                                    scale: 1,
                                    transition: {
                                        duration: reduceMotion ? 0 : 0.45,
                                        ease: [0.22, 1, 0.36, 1],
                                    },
                                },
                            }}
                            className={`group relative aspect-square overflow-hidden rounded-none border border-border bg-muted ${featuredClasses}`}
                        >
                            {!isFailed && moment.imageUrl ? (
                                <button
                                    type="button"
                                    onClick={() =>
                                        validIdx >= 0 &&
                                        setActiveIndex(validIdx)
                                    }
                                    aria-label={
                                        moment.caption
                                            ? `View photo: ${moment.caption}`
                                            : "View campus life photo"
                                    }
                                    className="relative block h-full w-full rounded-none text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                                >
                                    <img
                                        src={moment.imageUrl}
                                        alt={
                                            moment.caption ||
                                            "Student life moment"
                                        }
                                        loading="lazy"
                                        onError={() =>
                                            handleImageError(moment.id)
                                        }
                                        className={`h-full w-full object-cover ${
                                            reduceMotion
                                                ? ""
                                                : "transition-transform duration-500 ease-out group-hover:scale-105"
                                        }`}
                                    />

                                    <div
                                        aria-hidden="true"
                                        className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/30 to-transparent transition-opacity duration-300 ${
                                            moment.featured
                                                ? "opacity-90 sm:opacity-75 sm:group-hover:opacity-100"
                                                : "opacity-85 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                                        }`}
                                    />

                                    <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-none border border-border bg-background/90 text-foreground opacity-0 backdrop-blur-sm transition-all duration-200 group-hover:opacity-100"
                                    >
                                        <Expand className="h-4 w-4" />
                                    </span>

                                    {moment.caption && (
                                        <figcaption
                                            className={`pointer-events-none absolute inset-x-0 bottom-0 p-4 text-primary-foreground transition-all duration-300 sm:p-5 ${
                                                moment.featured
                                                    ? "text-base font-bold leading-snug tracking-[-0.015em] sm:text-lg"
                                                    : "text-sm font-semibold leading-snug sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
                                            }`}
                                        >
                                            <span className="line-clamp-2">
                                                {moment.caption}
                                            </span>
                                        </figcaption>
                                    )}
                                </button>
                            ) : (
                                <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                                    <Camera
                                        className="h-8 w-8"
                                        strokeWidth={1.5}
                                        aria-hidden="true"
                                    />
                                </div>
                            )}
                        </motion.figure>
                    );
                })}
            </motion.div>

            {/* Sharp Architectural Lightbox */}
            <AnimatePresence>
                {currentMoment && activeIndex !== null && (
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-label={
                            currentMoment.caption || "Campus life photo viewer"
                        }
                        initial={reduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={reduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: reduceMotion ? 0 : 0.2 }}
                        onClick={() => setActiveIndex(null)}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-primary/95 p-4 backdrop-blur-sm sm:p-8"
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="relative flex w-full max-w-5xl flex-col gap-4"
                        >
                            <div className="flex items-center justify-between text-primary-foreground">
                                <span className="font-mono text-sm font-bold tracking-[0.14em] tabular-nums text-primary-foreground/85">
                                    {String(activeIndex + 1).padStart(2, "0")} /{" "}
                                    {String(validItems.length).padStart(2, "0")}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setActiveIndex(null)}
                                    aria-label="Close viewer"
                                    className="inline-flex h-11 w-11 items-center justify-center rounded-none border border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground transition-colors hover:bg-primary-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
                                >
                                    <X className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </div>

                            <div className="relative overflow-hidden rounded-none border border-primary-foreground/25 bg-primary">
                                <img
                                    src={currentMoment.imageUrl}
                                    alt={
                                        currentMoment.caption ||
                                        "Student life moment"
                                    }
                                    className="max-h-[72vh] w-full object-contain"
                                />

                                {validItems.length > 1 && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={goPrev}
                                            aria-label="Previous photo"
                                            className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-none border border-primary-foreground/35 bg-primary/80 text-primary-foreground backdrop-blur-sm transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
                                        >
                                            <ChevronLeft className="h-5 w-5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={goNext}
                                            aria-label="Next photo"
                                            className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-none border border-primary-foreground/35 bg-primary/80 text-primary-foreground backdrop-blur-sm transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
                                        >
                                            <ChevronRight className="h-5 w-5" />
                                        </button>
                                    </>
                                )}
                            </div>

                            {currentMoment.caption && (
                                <p className="text-center text-base font-medium leading-relaxed text-primary-foreground sm:text-lg">
                                    {currentMoment.caption}
                                </p>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </Section>
    );
}
