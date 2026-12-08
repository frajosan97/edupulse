import { type ReactNode } from "react";
import { type LucideIcon, ArrowRight } from "lucide-react";
import { Link } from "@inertiajs/react";

import { cn } from "@/lib/utils";

export interface SectionHeadingProps {
    icon?: LucideIcon;
    eyebrow?: string;
    title: string;
    description?: string;
    actionLabel?: string;
    actionHref?: string;
    actionElement?: ReactNode;
    actionIcon?: LucideIcon;
    className?: string;
    titleClassName?: string;
    descriptionClassName?: string;
    eyebrowClassName?: string;
    margin?: string;
    padding?: string;
    align?: "left" | "center";
    size?: "xs" | "sm" | "md" | "lg";
}

const TITLE_SIZES = {
    xs: "text-sm sm:text-base",
    sm: "text-xl sm:text-2xl",
    md: "text-2xl sm:text-3xl",
    lg: "text-3xl sm:text-4xl",
} as const;

const DESCRIPTION_SIZES = {
    xs: "text-xs",
    sm: "text-sm",
    md: "text-sm sm:text-[15px]",
    lg: "text-base",
} as const;

const ICON_SIZES = {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
} as const;

export default function SectionHeading({
    icon: Icon,
    eyebrow,
    title,
    description,
    actionLabel,
    actionHref,
    actionElement,
    actionIcon: ActionIcon = ArrowRight,
    className,
    titleClassName,
    descriptionClassName,
    eyebrowClassName,
    margin,
    padding,
    align = "left",
    size = "md",
}: SectionHeadingProps) {
    const centered = align === "center";

    const action =
        actionElement ??
        (actionLabel && actionHref ? (
            <Link
                href={actionHref}
                className="group inline-flex shrink-0 items-center gap-2 text-sm font-bold uppercase tracking-widest text-primary transition-colors hover:text-primary/80"
            >
                {actionLabel}
                <ActionIcon
                    size={16}
                    strokeWidth={2.5}
                    className="transition-transform group-hover:translate-x-1"
                />
            </Link>
        ) : null);

    return (
        <div
            className={cn(
                "flex flex-col gap-4 md:flex-row md:items-end md:justify-between",
                centered && "md:flex-col md:items-center md:text-center",
                margin,
                padding,
                className,
            )}
        >
            <div
                className={cn(
                    "min-w-0 max-w-2xl",
                    centered && "mx-auto flex flex-col items-center",
                )}
            >
                {eyebrow && (
                    <div
                        className={cn(
                            "mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground",
                            centered && "justify-center",
                            eyebrowClassName,
                        )}
                    >
                        {Icon && (
                            <Icon size={ICON_SIZES[size]} strokeWidth={2.5} />
                        )}
                        <span>{eyebrow}</span>
                    </div>
                )}

                <h2
                    className={cn(
                        "font-bold tracking-tight text-primary",
                        TITLE_SIZES[size],
                        titleClassName,
                    )}
                >
                    {title}
                </h2>

                {description && (
                    <p
                        className={cn(
                            "mt-2 leading-relaxed text-muted-foreground",
                            DESCRIPTION_SIZES[size],
                            descriptionClassName,
                        )}
                    >
                        {description}
                    </p>
                )}
            </div>

            {action && (
                <div className={cn("shrink-0", centered && "self-center")}>
                    {action}
                </div>
            )}
        </div>
    );
}
