import { useForm } from "@inertiajs/react";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    FormSelect,
    findOption,
    selectValue,
    toOptions,
} from "@/components/ui/form-select";

import TermController from "@/routes/terms";

import type { Term } from "@/types";

// --------------------------------------------------
// PROPS
// --------------------------------------------------

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    term: Term | null;
    academicYears: { value: number; label: string }[];
}

// --------------------------------------------------
// FORM DATA
// --------------------------------------------------

interface FormData {
    name: string;
    academic_year_id: string;
    start_date: string;
    end_date: string;
}

// --------------------------------------------------
// DEFAULT FORM VALUES
// --------------------------------------------------

const emptyForm: FormData = {
    name: "",
    academic_year_id: "",
    start_date: "",
    end_date: "",
};

// --------------------------------------------------
// DATE HELPER
// --------------------------------------------------

function toDateInput(value: string | null): string {
    if (!value) return "";

    // Handle YYYY-MM-DD directly.
    const dateOnly = value.match(/^\d{4}-\d{2}-\d{2}$/);

    if (dateOnly) {
        const date = new Date(`${value}T00:00:00`);

        return !Number.isNaN(date.getTime()) &&
            date.toISOString().slice(0, 10) === value
            ? value
            : "";
    }

    // Handle other valid date formats.
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toISOString().slice(0, 10);
}

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function TermFormModal({
    open,
    onOpenChange,
    term,
    academicYears,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...emptyForm });

    // --------------------------------------------------
    // ACADEMIC YEAR OPTIONS
    // --------------------------------------------------

    const yearOptions = toOptions(
        academicYears,
        (y) => String(y.value),
        (y) => y.label,
    );

    // --------------------------------------------------
    // INITIALIZE FORM
    // --------------------------------------------------

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();

        if (term) {
            setData({
                name: term.name ?? "",

                academic_year_id: term.academic_year_id
                    ? String(term.academic_year_id)
                    : "",

                start_date: toDateInput(term.start_date),

                end_date: toDateInput(term.end_date),
            });
        } else {
            setData({ ...emptyForm });
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, term?.id]);

    // --------------------------------------------------
    // SUBMIT FORM
    // --------------------------------------------------

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,

            onSuccess: () => {
                reset();
                clearErrors();
                onOpenChange(false);

                toast.success(
                    term
                        ? "Term updated successfully."
                        : "Term created successfully.",
                );
            },

            onError: () => {
                toast.error("Please fix the highlighted errors.");
            },
        };

        if (term) {
            put(TermController.update.url(term.id), options);
        } else {
            post(TermController.store.url(), options);
        }
    };

    // --------------------------------------------------
    // MODAL HANDLING
    // --------------------------------------------------

    const handleOpenChange = (next: boolean) => {
        if (processing) return;

        onOpenChange(next);
    };

    // --------------------------------------------------
    // RENDER
    // --------------------------------------------------

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {term ? "Edit Term" : "Create Term"}
                    </DialogTitle>

                    <DialogDescription>
                        {term
                            ? "Update the term details below."
                            : "Add a new term and assign it to an academic year."}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    {/* TERM NAME */}
                    <div className="space-y-1.5">
                        <Label htmlFor="name">
                            Name <span className="text-destructive">*</span>
                        </Label>

                        <Input
                            id="name"
                            value={data.name}
                            onChange={(e) => setData("name", e.target.value)}
                            placeholder="e.g. Term 1"
                            autoFocus
                            aria-invalid={!!errors.name}
                        />

                        {errors.name && (
                            <p className="text-xs text-destructive">
                                {errors.name}
                            </p>
                        )}
                    </div>

                    {/* ACADEMIC YEAR */}
                    <div className="space-y-1.5">
                        <Label htmlFor="academic_year_id">
                            Academic year{" "}
                            <span className="text-destructive">*</span>
                        </Label>

                        <FormSelect
                            id="academic_year_id"
                            options={yearOptions}
                            value={findOption(
                                data.academic_year_id,
                                yearOptions,
                            )}
                            onChange={(o) =>
                                setData(
                                    "academic_year_id",
                                    selectValue(o) ?? "",
                                )
                            }
                            placeholder="— Select an academic year —"
                            isSearchable
                            error={errors.academic_year_id}
                        />
                    </div>

                    {/* TERM DATES */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="start_date">
                                Start{" "}
                                <span className="text-destructive">*</span>
                            </Label>

                            <Input
                                id="start_date"
                                type="date"
                                value={data.start_date}
                                onChange={(e) =>
                                    setData("start_date", e.target.value)
                                }
                                aria-invalid={!!errors.start_date}
                            />

                            {errors.start_date && (
                                <p className="text-xs text-destructive">
                                    {errors.start_date}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="end_date">
                                End <span className="text-destructive">*</span>
                            </Label>

                            <Input
                                id="end_date"
                                type="date"
                                value={data.end_date}
                                onChange={(e) =>
                                    setData("end_date", e.target.value)
                                }
                                aria-invalid={!!errors.end_date}
                            />

                            {errors.end_date && (
                                <p className="text-xs text-destructive">
                                    {errors.end_date}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* ACTIONS */}
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleOpenChange(false)}
                            disabled={processing}
                        >
                            Cancel
                        </Button>

                        <Button type="submit" disabled={processing}>
                            {processing && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}

                            {term ? "Update" : "Create"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
