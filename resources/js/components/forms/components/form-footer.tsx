import { ChevronLeft, ChevronRight, Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface FormFooterProps {
    currentIndex: number;
    totalTabs: number;
    isFirst: boolean;
    isLast: boolean;
    processing?: boolean;
    submitLabel: string;
    processingLabel?: string;
    submitIcon?: React.ComponentType<{ className?: string }>;
    hideStepCaption?: boolean;
    onPrevious: () => void;
    onNext: () => void;
    onSubmit: () => void;
    className?: string;
}

export function FormFooter({
    currentIndex,
    totalTabs,
    isFirst,
    isLast,
    processing = false,
    submitLabel,
    processingLabel = "Saving…",
    submitIcon: SubmitIcon = Save,
    hideStepCaption = false,
    onPrevious,
    onNext,
    onSubmit,
    className,
}: FormFooterProps) {
    return (
        <div
            className={cn(
                "sticky bottom-3 z-20 flex w-full min-w-0 max-w-full flex-col gap-3 rounded-2xl border border-border/80 bg-background/90 px-3.5 py-3 shadow-[0_8px_24px_-6px_rgb(0_0_0_/_0.08)] backdrop-blur-md",
                "sm:bottom-4 sm:flex-row sm:items-center sm:justify-between sm:px-5",
                className,
            )}
        >
            {!hideStepCaption && (
                <div className="hidden items-center gap-3 sm:flex">
                    <div aria-hidden="true" className="flex items-center gap-1">
                        {Array.from({ length: totalTabs }).map((_, idx) => {
                            const isCurrent = idx === currentIndex;
                            const isPassed = idx < currentIndex;
                            return (
                                <span
                                    key={idx}
                                    className={cn(
                                        "h-1.5 rounded-full transition-all duration-200",
                                        isCurrent
                                            ? "w-5 bg-primary"
                                            : isPassed
                                              ? "w-1.5 bg-primary/45"
                                              : "w-1.5 bg-border",
                                    )}
                                />
                            );
                        })}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Section{" "}
                        <span className="font-semibold tabular-nums text-foreground">
                            {currentIndex + 1}
                        </span>{" "}
                        of <span className="tabular-nums">{totalTabs}</span>
                    </p>
                </div>
            )}

            <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 sm:ml-auto sm:w-auto sm:flex-nowrap">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onPrevious}
                    disabled={processing || isFirst}
                    className="h-9 min-w-[100px] flex-1 rounded-xl px-3.5 sm:flex-initial"
                >
                    <ChevronLeft className="mr-1.5 h-4 w-4 shrink-0" />
                    Previous
                </Button>

                {!isLast ? (
                    <Button
                        type="button"
                        size="sm"
                        onClick={onNext}
                        disabled={processing}
                        className="h-9 min-w-[100px] flex-1 rounded-xl px-4 shadow-sm sm:min-w-[110px] sm:flex-initial"
                    >
                        Next
                        <ChevronRight className="ml-1.5 h-4 w-4 shrink-0" />
                    </Button>
                ) : (
                    <Button
                        type="button"
                        size="sm"
                        onClick={onSubmit}
                        disabled={processing}
                        className="h-9 min-w-[140px] flex-1 rounded-xl px-4 shadow-sm sm:min-w-[156px] sm:flex-initial"
                    >
                        {processing ? (
                            <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin" />
                        ) : (
                            <SubmitIcon className="mr-2 h-4 w-4 shrink-0" />
                        )}
                        <span className="truncate">
                            {processing ? processingLabel : submitLabel}
                        </span>
                    </Button>
                )}
            </div>
        </div>
    );
}
