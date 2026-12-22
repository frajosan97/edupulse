import { type FormEvent, type ReactNode } from "react";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ScrollableFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: ReactNode;
    description?: ReactNode;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    children: ReactNode;
    submitLabel?: string;
    processingLabel?: string;
    cancelLabel?: string;
    processing?: boolean;
    disabled?: boolean;
    encType?: "application/x-www-form-urlencoded" | "multipart/form-data";
    maxWidthClass?: string;
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function ScrollableFormDialog({
    open,
    onOpenChange,
    title,
    description,
    onSubmit,
    children,
    submitLabel = "Save",
    processingLabel = "Saving...",
    cancelLabel = "Cancel",
    processing = false,
    disabled = false,
    encType = "application/x-www-form-urlencoded",
    maxWidthClass = "sm:max-w-2xl",
}: ScrollableFormDialogProps) {
    const isSubmitDisabled = processing || disabled;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className={`flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 ${maxWidthClass}`}
            >
                <form
                    onSubmit={onSubmit}
                    encType={encType}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    {/* Fixed header */}
                    <DialogHeader className="shrink-0 border-b px-6 py-4">
                        <DialogTitle>{title}</DialogTitle>

                        {description && (
                            <DialogDescription>{description}</DialogDescription>
                        )}
                    </DialogHeader>

                    {/* Scrollable body */}
                    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
                        <div className="space-y-6">{children}</div>
                    </div>

                    {/* Fixed footer */}
                    <DialogFooter className="shrink-0 border-t px-6 py-4 sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={processing}
                        >
                            {cancelLabel}
                        </Button>

                        <Button type="submit" disabled={isSubmitDisabled}>
                            {processing && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}

                            {processing ? processingLabel : submitLabel}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
