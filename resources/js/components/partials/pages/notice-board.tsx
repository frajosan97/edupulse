// resources/js/components/notice-board.tsx
import { useMemo, useState } from "react";
import {
    ArrowRight,
    BookOpen,
    Briefcase,
    CalendarDays,
    ChevronRight,
    Info,
    Megaphone,
    PartyPopper,
} from "lucide-react";

export type NoticeCategory =
    | "Academic"
    | "Event"
    | "Administrative"
    | "General";

export interface Notice {
    id: string | number;
    title: string;
    date: string;
    category?: NoticeCategory;
    href?: string | null;
}

interface NoticeBoardProps {
    notices?: Notice[];
    title?: string;
    subtitle?: string;
    viewAllHref?: string;
}

const CATEGORY_META: Record<
    NoticeCategory,
    { icon: typeof Info; iconWrap: string; pip: string; text: string }
> = {
    Academic: {
        icon: BookOpen,
        iconWrap: "bg-primary/10 text-primary",
        pip: "bg-primary",
        text: "text-primary",
    },
    Event: {
        icon: PartyPopper,
        iconWrap: "bg-accent/20 text-foreground",
        pip: "bg-accent",
        text: "text-foreground/85",
    },
    Administrative: {
        icon: Briefcase,
        iconWrap: "bg-muted text-foreground/85",
        pip: "bg-foreground/70",
        text: "text-foreground/85",
    },
    General: {
        icon: Info,
        iconWrap: "bg-muted text-muted-foreground",
        pip: "bg-muted-foreground/70",
        text: "text-muted-foreground",
    },
};

export default function NoticeBoard({
    notices = [],
    title = "Latest Notices",
    subtitle = "Updates, announcements and important information",
    viewAllHref = "#all-notices",
}: NoticeBoardProps) {
    const [activeCategory, setActiveCategory] = useState<
        "All" | NoticeCategory
    >("All");

    const categories = useMemo(() => {
        const present = new Set<NoticeCategory>();
        for (const notice of notices) {
            present.add(notice.category ?? "General");
        }
        return Array.from(present);
    }, [notices]);

    const visibleNotices = useMemo(() => {
        if (activeCategory === "All") return notices;
        return notices.filter(
            (notice) => (notice.category ?? "General") === activeCategory,
        );
    }, [notices, activeCategory]);

    return (
        <section
            aria-label={title}
            className="flex h-full flex-col overflow-hidden rounded-none border border-border border-t-2 border-t-primary bg-card text-card-foreground"
        >
            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-5 sm:px-7">
                <div className="flex items-start gap-3.5">
                    <div className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-none bg-primary/10 text-primary">
                        <Megaphone
                            className="h-5 w-5"
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-lg font-extrabold leading-tight tracking-[-0.02em] text-foreground sm:text-xl">
                            {title}
                        </h3>
                        <p className="mt-1 text-sm leading-snug text-muted-foreground">
                            {subtitle}
                        </p>
                    </div>
                </div>

                {notices.length > 0 && (
                    <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-primary">
                        {String(visibleNotices.length).padStart(2, "0")}
                    </span>
                )}
            </div>

            {/* Sharp underline category filter (only when 2+ categories exist) */}
            {categories.length > 1 && (
                <div
                    role="tablist"
                    aria-label="Filter notices by category"
                    className="flex shrink-0 items-center gap-5 overflow-x-auto border-b border-border/80 px-6 sm:px-7"
                >
                    {(
                        ["All", ...categories] as Array<"All" | NoticeCategory>
                    ).map((cat) => {
                        const isActive = activeCategory === cat;
                        return (
                            <button
                                key={cat}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveCategory(cat)}
                                className={`relative whitespace-nowrap rounded-none py-3 text-[13px] uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                                    isActive
                                        ? "font-bold text-primary"
                                        : "font-semibold text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                {cat}
                                {isActive && (
                                    <span
                                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-none bg-primary"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Notices List */}
            <div className="max-h-[440px] flex-1 divide-y divide-border/80 overflow-y-auto">
                {visibleNotices.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                        <div className="inline-flex h-12 w-12 items-center justify-center rounded-none border border-border bg-muted text-muted-foreground">
                            <Megaphone className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <p className="mt-4 text-base font-bold tracking-[-0.015em] text-foreground">
                            No notices right now
                        </p>
                        <p className="mt-1.5 text-sm text-muted-foreground">
                            {activeCategory === "All"
                                ? "New updates and announcements will appear here."
                                : `No notices found under ${activeCategory}.`}
                        </p>
                    </div>
                ) : (
                    visibleNotices.map((notice) => {
                        const category: NoticeCategory =
                            notice.category ?? "General";
                        const meta = CATEGORY_META[category];
                        const Icon = meta.icon;
                        const href =
                            notice.href?.trim() || `#notice-${notice.id}`;

                        return (
                            <a
                                key={notice.id}
                                href={href}
                                className="group flex items-start gap-4 rounded-none px-6 py-4 transition-colors duration-150 hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-7"
                            >
                                <span
                                    className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-none ${meta.iconWrap}`}
                                    aria-hidden="true"
                                >
                                    <Icon
                                        className="h-4 w-4"
                                        strokeWidth={1.8}
                                    />
                                </span>

                                <div className="min-w-0 flex-1">
                                    <h4 className="line-clamp-2 text-[15px] font-bold leading-snug tracking-[-0.015em] text-card-foreground transition-colors group-hover:text-primary sm:text-base">
                                        {notice.title}
                                    </h4>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
                                        <span
                                            className={`inline-flex items-center gap-1.5 font-semibold ${meta.text}`}
                                        >
                                            <span
                                                className={`h-2 w-2 rounded-none ${meta.pip}`}
                                                aria-hidden="true"
                                            />
                                            {category}
                                        </span>
                                        <span aria-hidden="true">/</span>
                                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                                            <CalendarDays
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            {notice.date}
                                        </span>
                                    </div>
                                </div>

                                <ChevronRight
                                    className="mt-1.5 h-4 w-4 shrink-0 text-muted-foreground/60 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-primary"
                                    aria-hidden="true"
                                />
                            </a>
                        );
                    })
                )}
            </div>

            {/* Clean Hairline Footer Action */}
            {viewAllHref && (
                <a
                    href={viewAllHref}
                    className="group flex shrink-0 items-center justify-between rounded-none border-t border-border bg-muted/35 px-6 py-4 text-sm font-bold uppercase tracking-[0.1em] text-primary transition-colors duration-150 hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-7"
                >
                    <span>View all notices</span>
                    <ArrowRight
                        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                        aria-hidden="true"
                    />
                </a>
            )}
        </section>
    );
}
