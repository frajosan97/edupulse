import { Check, ChevronRight, Info } from "lucide-react";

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
    className?: string;
}

export function FormTabNav<K extends string = string>({
    tabs,
    active,
    onSelect,
    errorMap,
    className,
}: FormTabNavProps<K>) {
    return (
        <nav
            aria-label="Form sections"
            className={cn(
                "flex gap-1 overflow-x-auto rounded-xl border bg-card p-1",
                "lg:flex-col lg:gap-0.5 lg:overflow-visible lg:p-2",
                className,
            )}
        >
            {tabs.map((t, i) => {
                const isActive = active === t.key;
                const hasError = Boolean(errorMap?.[t.key]);
                const Icon = t.icon;

                return (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => onSelect(t.key)}
                        aria-current={isActive ? "step" : undefined}
                        className={cn(
                            "group relative flex min-w-fit items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors lg:w-full",
                            isActive
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                    >
                        <span
                            className={cn(
                                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                                isActive
                                    ? "border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground"
                                    : hasError
                                      ? "border-rose-300 bg-rose-50 text-rose-600 dark:bg-rose-900/20"
                                      : "border-muted bg-background text-muted-foreground group-hover:border-foreground/20",
                            )}
                        >
                            {hasError ? (
                                <Info className="h-3.5 w-3.5" />
                            ) : isActive ? (
                                <Check className="h-3.5 w-3.5" />
                            ) : (
                                i + 1
                            )}
                        </span>

                        <span className="hidden min-w-0 flex-col lg:flex">
                            <span className="truncate text-xs font-semibold">
                                {t.label}
                            </span>
                            {t.description && (
                                <span
                                    className={cn(
                                        "truncate text-[11px]",
                                        isActive
                                            ? "text-primary-foreground/70"
                                            : "text-muted-foreground/80",
                                    )}
                                >
                                    {t.description}
                                </span>
                            )}
                        </span>

                        <span className="text-xs font-medium lg:hidden">
                            {t.label}
                        </span>

                        {!isActive && (
                            <ChevronRight className="ml-auto hidden h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 lg:block" />
                        )}
                        <Icon className="ml-auto h-4 w-4 shrink-0 opacity-60 lg:hidden" />
                    </button>
                );
            })}
        </nav>
    );
}
