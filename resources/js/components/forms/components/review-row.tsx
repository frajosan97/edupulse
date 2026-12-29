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
                "flex min-w-0 flex-col gap-1 rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 transition-colors hover:bg-muted/40",
                className,
            )}
        >
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {label}
            </span>
            <span className="min-w-0 break-words text-[13px] font-medium leading-snug text-foreground">
                {value}
            </span>
        </div>
    );
}
