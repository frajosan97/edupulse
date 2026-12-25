// resources/js/components/virtual-tour-section.tsx
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Play } from "lucide-react";

import Section from "@/components/section";
import useAppData from "@/hooks/use-app-data";

interface VirtualTourSectionProps {
    heading?: string;
    description?: string;
    youtubeId?: string | null;
    embedUrl?: string | null;
    posterUrl?: string | null;
    ctaLabel?: string;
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

function defaultDescription(
    type?: string | null,
    name?: string | null,
): string {
    const who = name ? `${name}` : "our campus";
    const t = (type ?? "").toLowerCase();

    if (t.includes("university")) {
        return `Step inside ${who} from anywhere in the world. Explore lecture halls, libraries, research labs, and student spaces.`;
    }

    if (t.includes("college")) {
        return `Take a closer look at ${who}. Wander through classrooms, workshops, the library, and the spaces where our students learn and connect.`;
    }

    if (t.includes("polytechnic")) {
        return `Explore ${who} virtually — from hands-on workshops and labs to studios and student commons.`;
    }

    if (t.includes("school")) {
        return `Get a feel for ${who}. Tour our classrooms, grounds, and learning spaces from the comfort of your screen.`;
    }

    return `Step inside ${who} from anywhere in the world. Explore the spaces where our community learns, works, and connects.`;
}

function extractYouTubeId(input?: string | null): string | null {
    if (!input) return null;
    const trimmed = input.trim();
    if (!trimmed) return null;

    if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
        return trimmed;
    }

    try {
        const parsed = new URL(trimmed);
        if (parsed.hostname.includes("youtu.be")) {
            const candidate = parsed.pathname.replace(/^\/+/, "").split("/")[0];
            return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
        }
        const vParam = parsed.searchParams.get("v");
        if (vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam)) {
            return vParam;
        }
        const match = parsed.pathname.match(
            /\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/,
        );
        return match ? match[1] : null;
    } catch {
        return null;
    }
}

export default function VirtualTourSection({
    heading,
    description,
    youtubeId,
    embedUrl,
    posterUrl,
    ctaLabel = "Play campus tour",
}: VirtualTourSectionProps) {
    const { tenant } = useAppData();
    const reduceMotion = useReducedMotion();
    const [playing, setPlaying] = useState(false);
    const [posterFailed, setPosterFailed] = useState(false);

    const resolvedYouTubeId = extractYouTubeId(youtubeId);
    const cleanEmbedUrl = embedUrl?.trim() || null;

    if (!cleanEmbedUrl && !resolvedYouTubeId) {
        return null;
    }

    const label = typeLabel(tenant?.institution_type);
    const resolvedHeading =
        heading ?? `Take a Virtual Tour of ${tenant?.name ?? "Our Campus"}`;
    const resolvedDescription =
        description ??
        defaultDescription(tenant?.institution_type, tenant?.name);

    const watchUrl = resolvedYouTubeId
        ? `https://www.youtube.com/watch?v=${resolvedYouTubeId}`
        : null;

    const iframeSrc = cleanEmbedUrl
        ? cleanEmbedUrl
        : `https://www.youtube-nocookie.com/embed/${resolvedYouTubeId}?rel=0&modestbranding=1&autoplay=1`;

    const resolvedPoster =
        posterUrl?.trim() ||
        (resolvedYouTubeId
            ? `https://i.ytimg.com/vi/${resolvedYouTubeId}/maxresdefault.jpg`
            : null);

    const showFacade =
        !playing && (Boolean(resolvedYouTubeId) || Boolean(posterUrl));

    return (
        <Section
            eyebrow={`${label} Experience`}
            title={resolvedHeading}
            description={resolvedDescription}
            icon={Play}
            align="center"
            size="lg"
            margin="mb-10"
            padding="px-4"
            titleClassName="text-primary-foreground text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.03em] leading-[1.08]"
            descriptionClassName="text-primary-foreground/85 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto"
            eyebrowClassName="text-accent text-xs sm:text-[13px] font-bold tracking-[0.18em]"
            columns={1}
            className="bg-primary py-14 sm:py-20"
            contentClassName="block"
            useShell
        >
            <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{
                    duration: reduceMotion ? 0 : 0.5,
                    ease: [0.22, 1, 0.36, 1],
                }}
                className="mx-auto w-full max-w-5xl"
            >
                <div className="relative aspect-video w-full overflow-hidden rounded-none border-2 border-primary-foreground/25 bg-primary shadow-2xl">
                    {showFacade ? (
                        <button
                            type="button"
                            onClick={() => setPlaying(true)}
                            aria-label={`${ctaLabel}: ${resolvedHeading}`}
                            className="group relative flex h-full w-full items-center justify-center overflow-hidden rounded-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-foreground"
                        >
                            {resolvedPoster && !posterFailed ? (
                                <img
                                    src={resolvedPoster}
                                    alt={resolvedHeading}
                                    loading="lazy"
                                    onError={() => setPosterFailed(true)}
                                    className={`absolute inset-0 h-full w-full object-cover ${
                                        reduceMotion
                                            ? ""
                                            : "transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                                    }`}
                                />
                            ) : (
                                <div
                                    aria-hidden="true"
                                    className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-accent/35"
                                />
                            )}

                            <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-primary/45 transition-colors duration-300 group-hover:bg-primary/35"
                            />

                            {/* Sharp square play trigger */}
                            <div className="relative z-10 flex flex-col items-center gap-4 px-4 text-center">
                                <span
                                    className={`inline-flex h-16 w-16 items-center justify-center rounded-none bg-accent text-accent-foreground shadow-lg sm:h-20 sm:w-20 ${
                                        reduceMotion
                                            ? ""
                                            : "transition-transform duration-300 group-hover:scale-105"
                                    }`}
                                >
                                    <Play
                                        className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8"
                                        aria-hidden="true"
                                    />
                                </span>
                                <span className="rounded-none border border-primary-foreground/30 bg-primary/80 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground backdrop-blur-sm sm:text-[13px]">
                                    {ctaLabel}
                                </span>
                            </div>
                        </button>
                    ) : (
                        <iframe
                            src={iframeSrc}
                            title={resolvedHeading}
                            loading="lazy"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            className="absolute inset-0 h-full w-full"
                        />
                    )}
                </div>

                {watchUrl && (
                    <div className="mt-5 flex justify-center">
                        <a
                            href={watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-none text-xs font-bold uppercase tracking-[0.14em] text-primary-foreground/90 transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary sm:text-[13px]"
                        >
                            <span>Watch on YouTube</span>
                            <ArrowUpRight
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                        </a>
                    </div>
                )}
            </motion.div>
        </Section>
    );
}
