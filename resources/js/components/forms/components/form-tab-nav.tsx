import { AlertCircle, Check, ChevronRight } from "lucide-react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

export interface FormTab<K extends string = string> {
    key: K;
    label: string;
    description?: string;
    icon: React.ComponentType<{ className?: string }>;
}

export interface FormTabNavProps<K extends string = string> {
    tabs: FormTab<K>[];
    active: K;
    onSelect: (key: K) => void;
    /** Map of tab key → whether that tab currently has validation errors. */
    errorMap?: Partial<Record<K, boolean>>;
    /** Optional map of tab key → whether that tab is completed. */
    completedMap?: Partial<Record<K, boolean>>;
    className?: string;
}

export function FormTabNav<K extends string = string>({
    tabs,
    active,
    onSelect,
    errorMap,
    completedMap,
    className,
}: FormTabNavProps<K>) {
    const navRef = useRef<HTMLElement>(null);
    const activeBtnRef = useRef<HTMLButtonElement>(null);

    const activeIndex = Math.max(
        0,
        tabs.findIndex((t) => t.key === active),
    );
    const activeTab = tabs[activeIndex];
    const progressPercent =
        tabs.length > 0 ? ((activeIndex + 1) / tabs.length) * 100 : 0;

    // Keep the active tab pill centered in the mobile horizontal rail
    useEffect(() => {
        const nav = navRef.current;
        const btn = activeBtnRef.current;
        if (!nav || !btn || nav.scrollWidth <= nav.clientWidth) return;

        const targetLeft =
            btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) / 2;
        nav.scrollTo({
            left: Math.max(0, targetLeft),
            behavior: "smooth",
        });
    }, [active]);

    return (
        <div
            className={cn(
                "w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-border/80 bg-card/95 p-1.5 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)] backdrop-blur-sm",
                "lg:overflow-visible lg:p-2",
                className,
            )}
        >
            {/* Compact step header & progress bar for mobile / tablet (< lg) */}
            <div className="mb-1.5 flex min-w-0 items-center justify-between gap-2 px-2 pt-1 lg:hidden">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-5 shrink-0 items-center rounded-md bg-muted px-1.5 text-[11px] font-semibold tabular-nums text-foreground">
                        {activeIndex + 1}/{tabs.length}
                    </span>
                    {activeTab?.description && (
                        <span className="truncate text-[11px] text-muted-foreground">
                            {activeTab.description}
                        </span>
                    )}
                </div>
                <span className="shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground">
                    {Math.round(progressPercent)}%
                </span>
            </div>

            <div className="mx-2 mb-2 h-1 overflow-hidden rounded-full bg-muted lg:hidden">
                <div
                    className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
                    style={{ width: `${progressPercent}%` }}
                />
            </div>

            {/* Desktop inspector header */}
            <div className="hidden items-center justify-between px-2.5 pb-2 pt-1 lg:flex">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Sections
                </span>
                <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                    {activeIndex + 1} of {tabs.length}
                </span>
            </div>

            {/* `w-0 min-w-full` prevents horizontal flex items from expanding parent containers */}
            <nav
                ref={navRef}
                aria-label="Form sections"
                className={cn(
                    "relative flex w-0 min-w-full snap-x snap-mandatory gap-1 overflow-x-auto pb-0.5 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                    "lg:w-full lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0",
                )}
            >
                {tabs.map((t, i) => {
                    const isActive = active === t.key;
                    const hasError = Boolean(errorMap?.[t.key]);
                    const isCompleted =
                        Boolean(completedMap?.[t.key]) && !hasError;
                    const Icon = t.icon;

                    return (
                        <button
                            key={t.key}
                            ref={isActive ? activeBtnRef : undefined}
                            type="button"
                            onClick={() => onSelect(t.key)}
                            aria-current={isActive ? "step" : undefined}
                            className={cn(
                                "group relative flex shrink-0 snap-start items-center gap-2 rounded-xl px-2.5 py-1.5 text-left transition-all duration-150",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                                "lg:w-full lg:gap-3 lg:px-3 lg:py-2.5",
                                isActive
                                    ? "bg-muted/80 text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))] dark:bg-muted/60"
                                    : hasError
                                      ? "text-rose-600 hover:bg-rose-500/5 dark:text-rose-400"
                                      : "text-muted-foreground hover:bg-muted/45 hover:text-foreground",
                            )}
                        >
                            {/* Active vertical indicator (desktop) */}
                            {isActive && (
                                <span
                                    aria-hidden="true"
                                    className="hidden lg:absolute lg:bottom-2.5 lg:left-0 lg:top-2.5 lg:block lg:w-[3px] lg:rounded-r-full lg:bg-primary"
                                />
                            )}

                            {/* Icon / Step Tile */}
                            <span
                                className={cn(
                                    "relative flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold transition-colors lg:h-8 lg:w-8",
                                    hasError
                                        ? "border-rose-300/80 bg-rose-50 text-rose-600 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-400"
                                        : isActive
                                          ? "border-primary/25 bg-primary text-primary-foreground shadow-sm"
                                          : isCompleted
                                            ? "border-emerald-300/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-400"
                                            : "border-border/70 bg-background text-muted-foreground group-hover:border-border group-hover:text-foreground",
                                )}
                            >
                                {hasError ? (
                                    <AlertCircle className="h-3.5 w-3.5" />
                                ) : isCompleted && !isActive ? (
                                    <Check className="h-3.5 w-3.5" />
                                ) : (
                                    <Icon className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                                )}
                            </span>

                            {/* Labels */}
                            <span className="flex min-w-0 flex-1 flex-col">
                                <span className="flex items-center gap-1.5">
                                    <span className="hidden text-[10px] font-semibold tabular-nums text-muted-foreground/70 lg:inline">
                                        {String(i + 1).padStart(2, "0")}
                                    </span>
                                    <span
                                        className={cn(
                                            "whitespace-nowrap text-xs tracking-tight lg:truncate lg:text-[13px]",
                                            isActive
                                                ? "font-semibold text-foreground"
                                                : "font-medium",
                                        )}
                                    >
                                        {t.label}
                                    </span>
                                </span>
                                {t.description && (
                                    <span className="hidden truncate text-[11px] leading-tight text-muted-foreground lg:block">
                                        {t.description}
                                    </span>
                                )}
                            </span>

                            {/* Status / Chevron */}
                            {hasError ? (
                                <span
                                    aria-label="Has errors"
                                    className="h-2 w-2 shrink-0 rounded-full bg-rose-500 ring-4 ring-rose-500/15"
                                />
                            ) : (
                                <ChevronRight
                                    className={cn(
                                        "hidden h-3.5 w-3.5 shrink-0 transition-all lg:block",
                                        isActive
                                            ? "translate-x-0 text-foreground/70 opacity-100"
                                            : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-60",
                                    )}
                                />
                            )}
                        </button>
                    );
                })}
            </nav>
        </div>
    );
}
