import type { ComponentType } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Props {
    icon: ComponentType<{ className?: string }>;
    title: string;
    description: string;
    checked: boolean;
    onChange: (value: boolean) => void;
}

export function ToggleRow({
    icon: Icon,
    title,
    description,
    checked,
    onChange,
}: Props) {
    return (
        <button
            type="button"
            onClick={() => onChange(!checked)}
            aria-pressed={checked}
            className={cn(
                "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
                checked
                    ? "border-primary/40 bg-primary/5"
                    : "border-input bg-background hover:bg-muted/50",
            )}
        >
            <div
                className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    checked
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground",
                )}
            >
                <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                        {title}
                    </span>
                    <Badge
                        variant={checked ? "default" : "secondary"}
                        className="shrink-0 text-[10px]"
                    >
                        {checked ? "On" : "Off"}
                    </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                    {description}
                </p>
            </div>
        </button>
    );
}
