// resources/js/components/news-section.tsx
import { useMemo, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
    ArrowRight,
    Calendar,
    Newspaper,
    Pin,
    RotateCcw,
    Search,
    User,
    X,
} from "lucide-react";

import Section from "@/components/section";

export type NewsCategory =
    | "academic"
    | "events"
    | "sports"
    | "announcement"
    | "research";

export interface NewsItem {
    id: string | number;
    title: string;
    excerpt: string;
    content?: string;
    category: NewsCategory;
    author: string;
    publishDate: string;
    imageUrl?: string | null;
    isPinned?: boolean;
    tags?: string[];
    readMoreUrl?: string | null;
}

export interface NewsSectionProps {
    items?: NewsItem[];
    title?: string;
    description?: string;
    columns?: 2 | 3 | 4;
    maxItems?: number;
    showSearch?: boolean;
    showFilters?: boolean;
    showViewAll?: boolean;
    viewAllUrl?: string;
    className?: string;
    contentClassName?: string;
    useShell?: boolean;
    margin?: string;
    actionElement?: ReactNode;
}

const CATEGORY_META: Record<
    NewsCategory,
    { label: string; pip: string; text: string }
> = {
    academic: {
        label: "Academic",
        pip: "bg-primary",
        text: "text-primary",
    },
    events: {
        label: "Events",
        pip: "bg-accent",
        text: "text-foreground/90",
    },
    sports: {
        label: "Sports",
        pip: "bg-foreground/70",
        text: "text-foreground/85",
    },
    announcement: {
        label: "Announcement",
        pip: "bg-primary/75",
        text: "text-primary",
    },
    research: {
        label: "Research",
        pip: "bg-muted-foreground",
        text: "text-muted-foreground",
    },
};

const CATEGORY_ORDER: NewsCategory[] = [
    "academic",
    "announcement",
    "events",
    "research",
    "sports",
];

function formatPublishDate(value: string): string {
    if (!value) return "";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return value;
    }
    return parsed.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function getGridClasses(columns: 2 | 3 | 4): string {
    if (columns === 2) {
        return "grid-cols-1 md:grid-cols-2";
    }
    if (columns === 4) {
        return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";
    }
    return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
}

export default function NewsSection({
    items = [],
    title = "Latest News & Updates",
    description = "Stories, announcements, and highlights from across our community.",
    columns = 3,
    maxItems,
    showSearch = true,
    showFilters = true,
    showViewAll = true,
    viewAllUrl = "/news",
    className,
    contentClassName,
    useShell = true,
    margin,
    actionElement,
}: NewsSectionProps) {
    const reduceMotion = useReducedMotion();
    const [activeCategory, setActiveCategory] = useState<"all" | NewsCategory>(
        "all",
    );
    const [query, setQuery] = useState("");
    const [failedImages, setFailedImages] = useState<Record<string, boolean>>(
        {},
    );

    const categoryCounts = useMemo(() => {
        const counts = new Map<NewsCategory, number>();
        for (const item of items) {
            counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
        }
        return counts;
    }, [items]);

    const availableCategories = useMemo(
        () =>
            CATEGORY_ORDER.filter((cat) => (categoryCounts.get(cat) ?? 0) > 0),
        [categoryCounts],
    );

    const filteredItems = useMemo(() => {
        const trimmed = query.trim().toLowerCase();

        const matches = items.filter((item) => {
            if (activeCategory !== "all" && item.category !== activeCategory) {
                return false;
            }
            if (!trimmed) {
                return true;
            }

            const haystack = [
                item.title,
                item.excerpt,
                item.author,
                CATEGORY_META[item.category]?.label ?? item.category,
                ...(item.tags ?? []),
            ]
                .join(" ")
                .toLowerCase();

            return haystack.includes(trimmed);
        });

        const sorted = [...matches].sort((a, b) => {
            if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
                return a.isPinned ? -1 : 1;
            }
            const timeA = Date.parse(a.publishDate);
            const timeB = Date.parse(b.publishDate);
            const safeA = Number.isNaN(timeA) ? 0 : timeA;
            const safeB = Number.isNaN(timeB) ? 0 : timeB;
            return safeB - safeA;
        });

        return typeof maxItems === "number" && maxItems > 0
            ? sorted.slice(0, maxItems)
            : sorted;
    }, [items, activeCategory, query, maxItems]);

    const hasActiveFilters =
        activeCategory !== "all" || query.trim().length > 0;

    const resetFilters = () => {
        setActiveCategory("all");
        setQuery("");
    };

    const handleImageError = (id: string | number) => {
        const key = String(id);
        setFailedImages((prev) =>
            prev[key] ? prev : { ...prev, [key]: true },
        );
    };

    if (!items || items.length === 0) return null;

    const showToolbar =
        (showFilters && availableCategories.length > 1) || showSearch;

    const resolvedAction =
        actionElement ??
        (showViewAll && viewAllUrl ? (
            <a
                href={viewAllUrl}
                className="group inline-flex items-center gap-2 rounded-none text-sm font-bold uppercase tracking-[0.1em] text-primary transition-colors hover:text-primary/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
                <span>View all news</span>
                <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                />
            </a>
        ) : undefined);

    return (
        <Section
            title={title}
            description={description}
            className={className}
            contentClassName={contentClassName}
            useShell={useShell}
            margin={margin}
            actionElement={resolvedAction}
        >
            {/* Sharp underline category filter tabs + search input */}
            {showToolbar && (
                <div className="mb-10 flex flex-col gap-4 border-b border-border pb-3 lg:flex-row lg:items-end lg:justify-between">
                    {showFilters && availableCategories.length > 1 ? (
                        <div
                            role="tablist"
                            aria-label="Filter news by category"
                            className="flex items-center gap-6 overflow-x-auto pb-1 lg:pb-0"
                        >
                            {(
                                ["all", ...availableCategories] as Array<
                                    "all" | NewsCategory
                                >
                            ).map((cat) => {
                                const isActive = activeCategory === cat;
                                const count =
                                    cat === "all"
                                        ? items.length
                                        : (categoryCounts.get(cat) ?? 0);
                                const label =
                                    cat === "all"
                                        ? "All"
                                        : CATEGORY_META[cat].label;

                                return (
                                    <button
                                        key={cat}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => setActiveCategory(cat)}
                                        className={`relative inline-flex items-center gap-2 whitespace-nowrap rounded-none pb-2.5 text-sm uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                                            isActive
                                                ? "font-bold text-primary"
                                                : "font-semibold text-muted-foreground hover:text-foreground"
                                        }`}
                                    >
                                        <span>{label}</span>
                                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                                            ({count})
                                        </span>
                                        {isActive && (
                                            <span
                                                aria-hidden="true"
                                                className="absolute inset-x-0 -bottom-[13px] hidden h-[2px] rounded-none bg-primary lg:block"
                                            />
                                        )}
                                        {isActive && (
                                            <span
                                                aria-hidden="true"
                                                className="absolute inset-x-0 bottom-0 h-[2px] rounded-none bg-primary lg:hidden"
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <div />
                    )}

                    {showSearch && (
                        <div className="relative w-full lg:max-w-xs">
                            <Search
                                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search articles, authors, tags..."
                                aria-label="Search news articles"
                                className="h-11 w-full rounded-none border border-border bg-background pl-10 pr-10 text-[15px] text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                            />
                            {query && (
                                <button
                                    type="button"
                                    onClick={() => setQuery("")}
                                    aria-label="Clear search"
                                    className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-none text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    <X className="h-4 w-4" aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Empty filter/search state */}
            {filteredItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-none border border-dashed border-border bg-card/60 px-6 py-20 text-center">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-none border border-border bg-muted text-muted-foreground">
                        <Newspaper className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 text-xl font-bold tracking-[-0.02em] text-foreground">
                        No matching articles found
                    </h3>
                    <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted-foreground">
                        Try adjusting your search query or switching to another
                        category.
                    </p>
                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="mt-6 inline-flex items-center gap-2 rounded-none border border-primary bg-background px-5 py-2.5 text-sm font-bold uppercase tracking-[0.08em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            Reset filters
                        </button>
                    )}
                </div>
            ) : (
                <motion.div
                    key={`${activeCategory}-${query.trim().toLowerCase()}`}
                    initial={reduceMotion ? false : { opacity: 0 }}
                    animate="show"
                    variants={{
                        show: {
                            opacity: 1,
                            transition: reduceMotion
                                ? { duration: 0 }
                                : { staggerChildren: 0.05 },
                        },
                    }}
                    className={`grid gap-7 ${getGridClasses(columns)}`}
                >
                    {filteredItems.map((item) => {
                        const meta = CATEGORY_META[item.category] ?? {
                            label: item.category,
                            pip: "bg-muted-foreground",
                            text: "text-muted-foreground",
                        };
                        const href =
                            item.readMoreUrl?.trim() || `#news-${item.id}`;
                        const showImage =
                            Boolean(item.imageUrl) &&
                            !failedImages[String(item.id)];
                        const formattedDate = formatPublishDate(
                            item.publishDate,
                        );

                        return (
                            <motion.article
                                key={item.id}
                                variants={{
                                    show: {
                                        opacity: 1,
                                        y: 0,
                                        transition: {
                                            duration: reduceMotion ? 0 : 0.28,
                                            ease: "easeOut",
                                        },
                                    },
                                }}
                                initial={
                                    reduceMotion ? false : { opacity: 0, y: 12 }
                                }
                                className="group flex h-full flex-col overflow-hidden rounded-none border border-border bg-card text-card-foreground transition-colors duration-200 hover:border-primary/50"
                            >
                                {/* Media */}
                                <a
                                    href={href}
                                    tabIndex={-1}
                                    aria-hidden="true"
                                    className="relative block aspect-[16/10] overflow-hidden border-b border-border bg-muted"
                                >
                                    {showImage ? (
                                        <img
                                            src={item.imageUrl as string}
                                            alt={item.title}
                                            loading="lazy"
                                            onError={() =>
                                                handleImageError(item.id)
                                            }
                                            className={`h-full w-full object-cover ${
                                                reduceMotion
                                                    ? ""
                                                    : "transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                                            }`}
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground/60">
                                            <Newspaper
                                                className="h-10 w-10"
                                                strokeWidth={1.4}
                                                aria-hidden="true"
                                            />
                                        </div>
                                    )}

                                    {item.isPinned && (
                                        <span className="absolute left-0 top-0 inline-flex items-center gap-1.5 rounded-none bg-primary px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground">
                                            <Pin
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            Pinned
                                        </span>
                                    )}
                                </a>

                                {/* Body */}
                                <div className="flex flex-1 flex-col p-6 sm:p-7">
                                    {/* Category + Date */}
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                                        <span
                                            className={`inline-flex items-center gap-2 font-bold uppercase tracking-[0.08em] ${meta.text}`}
                                        >
                                            <span
                                                className={`h-2 w-2 rounded-none ${meta.pip}`}
                                                aria-hidden="true"
                                            />
                                            {meta.label}
                                        </span>
                                        {formattedDate && (
                                            <>
                                                <span
                                                    className="text-muted-foreground/60"
                                                    aria-hidden="true"
                                                >
                                                    /
                                                </span>
                                                <time
                                                    dateTime={item.publishDate}
                                                    className="inline-flex items-center gap-1.5 tabular-nums text-muted-foreground"
                                                >
                                                    <Calendar
                                                        className="h-3.5 w-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    {formattedDate}
                                                </time>
                                            </>
                                        )}
                                    </div>

                                    {/* Title */}
                                    <h3 className="mt-3.5 text-xl font-extrabold leading-snug tracking-[-0.02em] text-foreground sm:text-[22px]">
                                        <a
                                            href={href}
                                            className="line-clamp-2 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                        >
                                            {item.title}
                                        </a>
                                    </h3>

                                    {/* Excerpt */}
                                    <p className="mt-3 line-clamp-3 text-[15px] leading-[1.65] text-muted-foreground">
                                        {item.excerpt}
                                    </p>

                                    {/* Author */}
                                    {item.author && (
                                        <div className="mt-5 flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
                                            <User
                                                className="h-4 w-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            <span className="truncate">
                                                {item.author}
                                            </span>
                                        </div>
                                    )}

                                    {item.tags && item.tags.length > 0 && (
                                        <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                            {item.tags
                                                .slice(0, 3)
                                                .map((tag) => (
                                                    <button
                                                        key={tag}
                                                        type="button"
                                                        onClick={() =>
                                                            setQuery(tag)
                                                        }
                                                        className="rounded-none text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                    >
                                                        #{tag}
                                                    </button>
                                                ))}
                                        </div>
                                    )}
                                </div>

                                {/* Clean Hairline Footer */}
                                <a
                                    href={href}
                                    className="mt-auto flex items-center justify-between rounded-none border-t border-border bg-muted/25 px-6 py-4 text-sm font-bold uppercase tracking-[0.1em] text-primary transition-colors duration-150 hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-7"
                                >
                                    <span>Read article</span>
                                    <ArrowRight
                                        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                                        aria-hidden="true"
                                    />
                                </a>
                            </motion.article>
                        );
                    })}
                </motion.div>
            )}
        </Section>
    );
}
