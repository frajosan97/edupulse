import { cn } from "@/lib/utils";

export interface ReviewRowProps {
    label: string;
    value: React.ReactNode;
    className?: string;
}

export function ReviewRow({ label, value, className }: ReviewRowProps) {
    return (
        <div
            className={cn(
                "flex flex-col gap-0.5 rounded-lg border bg-card p-3",
                className,
            )}
        >
            <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                {label}
            </span>
            <span className="text-sm font-medium text-foreground">{value}</span>
        </div>
    );
}
