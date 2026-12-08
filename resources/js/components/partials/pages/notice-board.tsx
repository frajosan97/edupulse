import {
    Megaphone,
    ArrowRight,
    CalendarDays,
    BookOpen,
    PartyPopper,
    Briefcase,
    Info,
} from "lucide-react";

export interface Notice {
    id: string;
    title: string;
    date: string;
    category?: "Academic" | "Event" | "Administrative" | "General";
}

const MOCK_NOTICES: Notice[] = [
    {
        id: "1",
        title: "2024 Academic Calendar Released",
        date: "Oct 24",
        category: "Academic",
    },
    {
        id: "2",
        title: "Call for Applications: Student Council",
        date: "Oct 20",
        category: "Administrative",
    },
    {
        id: "3",
        title: "Annual Research Symposium",
        date: "Oct 15",
        category: "Event",
    },
    {
        id: "4",
        title: "Library Extended Hours for Exams",
        date: "Oct 10",
        category: "General",
    },
];

const CATEGORY_META = {
    Academic: { icon: BookOpen, color: "text-primary" },
    Event: { icon: PartyPopper, color: "text-accent" },
    Administrative: { icon: Briefcase, color: "text-secondary" },
    General: { icon: Info, color: "text-muted-foreground" },
};

export default function NoticeBoard() {
    return (
        <section className="group flex h-full flex-col overflow-hidden bg-card shadow-[0_4px_20px_-4px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_30px_-5px_rgba(0,0,0,0.14)]">
            {/* Header */}
            <div className="flex shrink-0 items-center gap-3 bg-primary/10 px-5 py-5">
                <Megaphone
                    size={22}
                    strokeWidth={1.8}
                    className="text-primary"
                    aria-hidden="true"
                />

                <div>
                    <h3 className="text-base font-bold tracking-tight text-primary">
                        Latest Notices
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                        Updates, announcements and important information
                    </p>
                </div>
            </div>

            {/* Notices */}
            <div className="max-h-[400px] flex-1 divide-y divide-border/60 overflow-y-auto">
                {MOCK_NOTICES.map((notice) => {
                    const meta = CATEGORY_META[notice.category ?? "General"];
                    const Icon = meta.icon;

                    return (
                        <a
                            key={notice.id}
                            href={`#notice-${notice.id}`}
                            className="group/item flex items-start gap-3 px-5 py-4 transition-colors"
                        >
                            <Icon
                                size={17}
                                strokeWidth={2}
                                className={`mt-0.5 shrink-0 ${meta.color}`}
                                aria-hidden="true"
                            />

                            <div className="min-w-0 flex-1">
                                <h4 className="truncate text-sm font-semibold text-card-foreground transition-colors group-hover/item:text-primary">
                                    {notice.title}
                                </h4>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                                <CalendarDays
                                    size={12}
                                    className="hidden sm:block"
                                    aria-hidden="true"
                                />
                                {notice.date}
                            </div>
                        </a>
                    );
                })}
            </div>

            {/* Footer */}
            <a
                href="#all-notices"
                className="flex w-full shrink-0 items-center justify-center gap-2 bg-primary py-4 text-sm font-bold tracking-widest text-primary-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            >
                VIEW ALL
                <ArrowRight
                    size={18}
                    strokeWidth={2.5}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                />
            </a>
        </section>
    );
}
