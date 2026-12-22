// resources/js/components/ui/detail-row.tsx

import type { ComponentType, ReactNode } from "react";

import { cn } from "@/lib/utils";

interface DetailRowProps {
    icon?: ComponentType<{ className?: string }>;
    label?: string;
    children?: ReactNode;
    align?: "left" | "right";
    className?: string;
    valueClassName?: string;
    labelClassName?: string;
}

export function DetailRow({
    icon: Icon,
    label,
    children,
    align = "right",
    className,
    valueClassName,
    labelClassName,
}: DetailRowProps) {
    const hasValue = children !== undefined && children !== null;

    return (
        <div
            className={cn(
                // Outer row: icon + (label | value) on one baseline
                "group flex min-h-9 items-center gap-2.5 py-1.5",
                className,
            )}
        >
            {Icon && (
                <div
                    className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center",
                        "rounded-md bg-muted text-muted-foreground",
                        "transition-colors group-hover:bg-muted/80",
                    )}
                >
                    <Icon className="h-3.5 w-3.5 leading-none" />
                </div>
            )}

            <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                {label && (
                    <div
                        className={cn(
                            // leading-5 gives consistent centering against
                            // the 24px icon box; truncate keeps long labels
                            // from pushing the value column
                            "shrink-0 truncate text-sm font-medium leading-5 text-muted-foreground",
                            labelClassName,
                        )}
                    >
                        {label}:
                    </div>
                )}

                {hasValue && (
                    <div
                        className={cn(
                            "flex min-w-0 flex-1 items-center gap-1.5",
                            "text-sm leading-5 text-foreground",
                            align === "right" && "justify-end text-right",
                            align === "left" && "justify-start text-left",
                            valueClassName,
                        )}
                    >
                        <span className="min-w-0 break-words">{children}</span>
                    </div>
                )}
            </div>
        </div>
    );
}
