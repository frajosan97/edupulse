import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
    Search,
    ArrowRight,
    ChevronRight,
    Calendar,
    User,
    Pin,
} from "lucide-react";

import Section from "@/components/section";

export type NewsCategory =
    | "academic"
    | "events"
    | "sports"
    | "announcement"
    | "research";

export interface NewsItem {
    id: string;
    title: string;
    excerpt: string;
    content?: string;
    category: NewsCategory;
    author: string;
    publishDate: string;
    imageUrl?: string;
    isPinned?: boolean;
    tags?: string[];
    readMoreUrl?: string;
}

export const NEWS_DATA: NewsItem[] = [
    {
        id: "n-001",
        title: "Fall 2024 Registration Now Open",
        excerpt:
            "Enrollment for Fall 2024 courses begins today. Visit the student portal to review your program requirements and register before the deadline.",
        category: "academic",
        author: "Registrar Office",
        publishDate: "2024-06-01T08:00:00Z",
        imageUrl:
            "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&q=80&auto=format&fit=crop",
        isPinned: true,
        tags: ["registration", "fall2024"],
        readMoreUrl: "/news/fall-2024-registration",
    },
    {
        id: "n-002",
        title: "Annual Sports Day — Save the Date",
        excerpt:
            "Join us for the biggest sporting event of the year on June 15th. Track events, team sports, and the inter-faculty trophy are all back.",
        category: "sports",
        author: "Athletics Department",
        publishDate: "2024-05-28T10:30:00Z",
        imageUrl:
            "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&q=80&auto=format&fit=crop",
        readMoreUrl: "/news/sports-day-2024",
    },
    {
        id: "n-003",
        title: "Library Extended Hours During Exams",
        excerpt:
            "The main library will stay open until 2 AM during final exam week. Group study rooms can be booked through the library portal.",
        category: "announcement",
        author: "Library Services",
        publishDate: "2024-05-20T14:15:00Z",
        imageUrl:
            "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800&q=80&auto=format&fit=crop",
        tags: ["exams", "library"],
        readMoreUrl: "/news/library-hours",
    },
    {
        id: "n-004",
        title: "New Research Grant Awarded to CS Department",
        excerpt:
            "The Department of Computer Science has received a major grant to advance AI research in healthcare diagnostics.",
        category: "research",
        author: "Research Office",
        publishDate: "2024-05-12T09:00:00Z",
        imageUrl:
            "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800&q=80&auto=format&fit=crop",
        readMoreUrl: "/news/research-grant",
    },
    {
        id: "n-005",
        title: "Cultural Week Kicks Off Next Monday",
        excerpt:
            "A week of performances, food fairs, and exhibitions celebrating our diverse student community. All students and staff are welcome.",
        category: "events",
        author: "Student Affairs",
        publishDate: "2024-05-05T11:45:00Z",
        imageUrl:
            "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&q=80&auto=format&fit=crop",
        readMoreUrl: "/news/cultural-week",
    },
    {
        id: "n-006",
        title: "Important: Fee Payment Deadline Reminder",
        excerpt:
            "All continuing students are reminded to complete fee payment by the end of this month to avoid registration holds.",
        category: "announcement",
        author: "Finance Office",
        publishDate: "2024-05-01T07:00:00Z",
        imageUrl:
            "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80&auto=format&fit=crop",
        readMoreUrl: "/news/fee-deadline",
    },
];

const FILTERS: { id: "all" | NewsCategory; label: string }[] = [
    { id: "all", label: "All" },
    { id: "academic", label: "Academic" },
    { id: "events", label: "Events" },
    { id: "sports", label: "Sports" },
    { id: "announcement", label: "Announcements" },
    { id: "research", label: "Research" },
];

const CATEGORY_STYLES: Record<
    NewsCategory,
    { label: string; className: string }
> = {
    academic: {
        label: "Academic",
        className: "bg-primary/10 text-primary",
    },
    events: {
        label: "Events",
        className: "bg-secondary/10 text-secondary",
    },
    sports: {
        label: "Sports",
        className: "bg-accent/15 text-accent-foreground",
    },
    announcement: {
        label: "Announcement",
        className: "bg-primary/10 text-primary",
    },
    research: {
        label: "Research",
        className: "bg-secondary/10 text-secondary",
    },
};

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

function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-KE", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function NewsCard({ item }: { item: NewsItem }) {
    const category = CATEGORY_STYLES[item.category];

    return (
        <motion.article
            variants={itemMotion}
            className="group flex h-full flex-col overflow-hidden bg-card shadow-[0_4px_20px_-4px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_30px_-5px_rgba(0,0,0,0.14)]"
        >
            {item.imageUrl && (
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <img
                        src={item.imageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {item.isPinned && (
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 bg-primary px-3 py-1.5 text-[11px] font-bold tracking-wider text-primary-foreground">
                            <Pin size={12} strokeWidth={2.5} />
                            PINNED
                        </span>
                    )}
                </div>
            )}

            <div className="flex flex-1 flex-col px-6 pb-6 pt-6">
                <span
                    className={`mb-4 inline-flex self-start px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest ${category.className}`}
                >
                    {category.label}
                </span>

                <h3 className="text-lg font-bold leading-snug tracking-tight text-primary transition-colors duration-200 group-hover:text-accent sm:text-xl">
                    {item.title}
                </h3>

                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                    {item.excerpt}
                </p>

                {item.tags && item.tags.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2">
                        {item.tags.map((tag) => (
                            <span
                                key={tag}
                                className="text-xs font-medium text-muted-foreground"
                            >
                                #{tag}
                            </span>
                        ))}
                    </div>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                        <User
                            size={13}
                            className="shrink-0 text-secondary"
                            aria-hidden="true"
                        />
                        {item.author}
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                        <Calendar
                            size={13}
                            className="shrink-0 text-secondary"
                            aria-hidden="true"
                        />
                        <time dateTime={item.publishDate}>
                            {formatDate(item.publishDate)}
                        </time>
                    </span>
                </div>
            </div>

            <a
                href={item.readMoreUrl || "#"}
                className="flex w-full items-center justify-center gap-2 bg-primary py-4 text-sm font-bold tracking-widest text-primary-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            >
                READ MORE
                <ChevronRight
                    size={18}
                    strokeWidth={2.5}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                />
            </a>
        </motion.article>
    );
}

interface NewsSectionProps {
    items?: NewsItem[];
    showSearch?: boolean;
    showFilters?: boolean;
    showViewAll?: boolean;
    viewAllUrl?: string;
    maxItems?: number;
    columns?: 3 | 4;
}

export default function NewsSection({
    items = NEWS_DATA,
    showSearch = true,
    showFilters = true,
    showViewAll = false,
    viewAllUrl = "/news",
    maxItems,
    columns = 4,
}: NewsSectionProps) {
    const [activeCategory, setActiveCategory] = useState<"all" | NewsCategory>(
        "all",
    );
    const [query, setQuery] = useState("");

    const filtered = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();

        const result = items.filter((item) => {
            const matchesCategory =
                activeCategory === "all" || item.category === activeCategory;

            const matchesQuery =
                !normalizedQuery ||
                item.title.toLowerCase().includes(normalizedQuery) ||
                item.excerpt.toLowerCase().includes(normalizedQuery) ||
                (item.tags ?? []).some((tag) =>
                    tag.toLowerCase().includes(normalizedQuery),
                );

            return matchesCategory && matchesQuery;
        });

        result.sort((a, b) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;

            return (
                new Date(b.publishDate).getTime() -
                new Date(a.publishDate).getTime()
            );
        });

        return maxItems ? result.slice(0, maxItems) : result;
    }, [items, activeCategory, query, maxItems]);

    return (
        <Section
            title="News & Announcements"
            description="Stay updated with the latest news, events and developments from our institution."
            columns={1}
            className="bg-muted/30 py-5 sm:py-6"
            contentClassName="block"
            useShell={true}
            margin="mb-8"
            actionElement={
                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    {showSearch && (
                        <div className="relative w-full sm:w-64">
                            <Search
                                size={16}
                                strokeWidth={2}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />

                            <input
                                type="search"
                                value={query}
                                onChange={(event) =>
                                    setQuery(event.target.value)
                                }
                                placeholder="Search news..."
                                aria-label="Search news"
                                className="h-10 w-full border border-border bg-card pl-9 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary"
                            />
                        </div>
                    )}

                    {showViewAll && (
                        <a
                            href={viewAllUrl}
                            className="group inline-flex shrink-0 items-center gap-2 text-sm font-bold uppercase tracking-widest text-primary transition-colors hover:text-accent"
                        >
                            View All
                            <ArrowRight
                                size={16}
                                strokeWidth={2.5}
                                className="transition-transform duration-200 group-hover:translate-x-1"
                                aria-hidden="true"
                            />
                        </a>
                    )}
                </div>
            }
        >
            {showFilters && (
                <div className="mb-8 flex flex-wrap gap-2">
                    {FILTERS.map((filter) => {
                        const isActive = activeCategory === filter.id;

                        return (
                            <button
                                key={filter.id}
                                type="button"
                                onClick={() => setActiveCategory(filter.id)}
                                aria-pressed={isActive}
                                className={`px-4 py-2 text-xs font-bold uppercase tracking-widest transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                                    isActive
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-muted text-muted-foreground hover:text-primary"
                                }`}
                            >
                                {filter.label}
                            </button>
                        );
                    })}
                </div>
            )}

            {filtered.length === 0 ? (
                <div className="border border-dashed border-border bg-card px-6 py-16 text-center">
                    <Search
                        size={28}
                        className="mx-auto mb-4 text-muted-foreground"
                        aria-hidden="true"
                    />

                    <h3 className="text-base font-semibold text-foreground">
                        No news found
                    </h3>

                    <p className="mt-2 text-sm text-muted-foreground">
                        No articles match your search or selected category.
                    </p>
                </div>
            ) : (
                <motion.div
                    key={`${activeCategory}-${query}`}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, margin: "-80px" }}
                    variants={{
                        hidden: {},
                        show: {
                            transition: { staggerChildren: 0.1 },
                        },
                    }}
                    className={`grid gap-6 sm:grid-cols-2 ${
                        columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
                    }`}
                >
                    {filtered.map((item) => (
                        <NewsCard key={item.id} item={item} />
                    ))}
                </motion.div>
            )}
        </Section>
    );
}
