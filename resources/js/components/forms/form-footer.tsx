import { ChevronLeft, ChevronRight, Save } from "lucide-react";

import { Button } from "@/components/ui/button";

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
}: FormFooterProps) {
    return (
        <div className="sticky bottom-0 z-10 -mx-4 mt-2 flex items-center justify-between gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
            {!hideStepCaption && (
                <p className="hidden text-xs text-muted-foreground sm:block">
                    Section{" "}
                    <span className="font-medium text-foreground">
                        {currentIndex + 1}
                    </span>{" "}
                    of {totalTabs}
                </p>
            )}
            <div className="ml-auto flex items-center gap-2">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onPrevious}
                    disabled={processing || isFirst}
                >
                    <ChevronLeft className="mr-2 h-4 w-4" />
                    Previous
                </Button>

                {!isLast ? (
                    <Button
                        type="button"
                        size="sm"
                        onClick={onNext}
                        disabled={processing}
                    >
                        Next
                        <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                ) : (
                    <Button
                        type="button"
                        size="sm"
                        onClick={onSubmit}
                        disabled={processing}
                        className="min-w-[150px]"
                    >
                        <SubmitIcon className="mr-2 h-4 w-4" />
                        {processing ? processingLabel : submitLabel}
                    </Button>
                )}
            </div>
        </div>
    );
}
