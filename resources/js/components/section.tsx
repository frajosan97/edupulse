import { type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { shell } from "@/lib/tokens";
import SectionHeading, { type SectionHeadingProps } from "./section-heading";

export interface SectionProps extends Partial<SectionHeadingProps> {
    children: ReactNode;
    className?: string;
    contentClassName?: string;
    columns?: 1 | 2 | 3 | 4;
    elevated?: boolean;
    useShell?: boolean;
}

const GRID_COLUMNS = {
    1: "grid-cols-1",
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 md:grid-cols-2 lg:grid-cols-4",
} as const;

export default function Section({
    children,
    className,
    contentClassName,
    columns = 2,
    elevated = false,
    useShell = false,
    title,
    ...headingProps
}: SectionProps) {
    return (
        <section
            className={cn(
                "bg-card",
                elevated && "shadow-sm transition-shadow hover:shadow-md",
                className,
            )}
        >
            <div className={useShell ? shell : undefined}>
                {title && <SectionHeading title={title} {...headingProps} />}

                <div
                    className={cn(
                        "grid gap-5",
                        GRID_COLUMNS[columns],
                        contentClassName,
                    )}
                >
                    {children}
                </div>
            </div>
        </section>
    );
}
