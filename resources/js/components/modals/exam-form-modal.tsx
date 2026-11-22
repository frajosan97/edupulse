import { useForm } from "@inertiajs/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Search } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import {
    FormSelect,
    findOption,
    selectValue,
    toOptions,
} from "@/components/ui/form-select";

import { cn } from "@/lib/utils";

import exams from "@/routes/exams";
import type { Exam } from "@/types";

// --------------------------------------------------
// PROPS
// --------------------------------------------------

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    exam: Exam | null;
    terms: { value: number; label: string }[];
    classes: { value: number; label: string }[];
}

// --------------------------------------------------
// FORM DATA
// --------------------------------------------------

interface FormData {
    term_id: string;
    name: string;
    code: string;
    description: string;
    start_date: string;
    end_date: string;
    is_published: boolean;
    class_ids: number[];
}

// --------------------------------------------------
// DEFAULT FORM VALUES
// --------------------------------------------------

const emptyForm: FormData = {
    term_id: "",
    name: "",
    code: "",
    description: "",
    start_date: "",
    end_date: "",
    is_published: false,
    class_ids: [],
};

// --------------------------------------------------
// GENERATE EXAM CODE
// --------------------------------------------------

function deriveCode(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);

    if (words.length === 0) return "";

    if (words.length === 1) {
        return words[0].slice(0, 4).toUpperCase();
    }

    return words
        .map((word) => word[0])
        .join("")
        .toUpperCase()
        .slice(0, 10);
}

// --------------------------------------------------
// SAFE DATE CONVERSION
// --------------------------------------------------

function toDateInput(value: string | null): string {
    if (!value) return "";

    const dateOnly = value.match(/^\d{4}-\d{2}-\d{2}$/);

    if (dateOnly) {
        const date = new Date(`${value}T00:00:00`);

        return !Number.isNaN(date.getTime()) &&
            date.toISOString().slice(0, 10) === value
            ? value
            : "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toISOString().slice(0, 10);
}

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function ExamFormModal({
    open,
    onOpenChange,
    exam,
    terms,
    classes,
}: Props) {
    const {
        data,
        setData,
        post,
        put,
        transform,
        processing,
        errors,
        reset,
        clearErrors,
    } = useForm<FormData>({ ...emptyForm });

    const codeTouched = useRef(false);

    const [classSearch, setClassSearch] = useState("");
    const [activeTab, setActiveTab] = useState("details");

    // --------------------------------------------------
    // TERM OPTIONS
    // --------------------------------------------------

    const termOptions = toOptions(
        terms,
        (term) => String(term.value),
        (term) => term.label,
    );

    // --------------------------------------------------
    // FILTER CLASSES
    // --------------------------------------------------

    const filteredClasses = useMemo(() => {
        const query = classSearch.trim().toLowerCase();

        if (!query) return classes;

        return classes.filter((item) =>
            item.label.toLowerCase().includes(query),
        );
    }, [classes, classSearch]);

    // --------------------------------------------------
    // INITIALIZE FORM
    // --------------------------------------------------

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();

            codeTouched.current = false;

            setClassSearch("");
            setActiveTab("details");

            return;
        }

        clearErrors();

        codeTouched.current = !!exam;

        setActiveTab("details");
        setClassSearch("");

        if (exam) {
            setData({
                term_id: exam.term_id ? String(exam.term_id) : "",
                name: exam.name ?? "",
                code: exam.code ?? "",
                description: exam.description ?? "",
                start_date: toDateInput(exam.start_date),
                end_date: toDateInput(exam.end_date),
                is_published: exam.is_published ?? false,
                class_ids: exam.class_ids ?? [],
            });
        } else {
            setData({ ...emptyForm });
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, exam?.id]);

    // --------------------------------------------------
    // NAME CHANGE
    // --------------------------------------------------

    const handleNameChange = (value: string) => {
        setData((previous) => ({
            ...previous,
            name: value,
            code:
                !exam && !codeTouched.current
                    ? deriveCode(value)
                    : previous.code,
        }));
    };

    // --------------------------------------------------
    // CLASS SELECTION
    // --------------------------------------------------

    const toggleClass = (classId: number, checked: boolean) => {
        setData(
            "class_ids",
            checked
                ? [...new Set([...data.class_ids, classId])]
                : data.class_ids.filter((id) => id !== classId),
        );
    };

    // --------------------------------------------------
    // SUBMIT FORM
    // --------------------------------------------------

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        transform((formData) => ({
            ...formData,
            code: formData.code.trim() || deriveCode(formData.name),
        }));

        const options = {
            preserveScroll: true,

            onSuccess: () => {
                reset();
                clearErrors();

                codeTouched.current = false;

                setClassSearch("");
                setActiveTab("details");

                onOpenChange(false);

                toast.success(
                    exam
                        ? "Exam updated successfully."
                        : "Exam created successfully.",
                );
            },

            onError: () => {
                toast.error("Please fix the highlighted errors.");
            },
        };

        if (exam) {
            put(exams.update.url(exam.id), options);
        } else {
            post(exams.store.url(), options);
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
            <DialogContent className="sm:max-w-2xl w-full max-h-none overflow-visible">
                <DialogHeader>
                    <DialogTitle>
                        {exam ? "Edit Exam" : "Create Exam"}
                    </DialogTitle>

                    <DialogDescription>
                        {exam
                            ? "Update the exam details, class assignments and publication settings."
                            : "Define the exam details, assign classes and configure publication settings."}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-5">
                    <Tabs
                        value={activeTab}
                        onValueChange={setActiveTab}
                        className="w-full"
                    >
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="details">
                                Exam Details
                            </TabsTrigger>

                            <TabsTrigger value="classes">Classes</TabsTrigger>

                            <TabsTrigger value="publication">
                                Publication
                            </TabsTrigger>
                        </TabsList>

                        {/* ---------------------------------- */}
                        {/* EXAM DETAILS TAB */}
                        {/* ---------------------------------- */}

                        <TabsContent value="details" className="space-y-4 pt-4">
                            {/* TERM */}
                            <div className="space-y-1.5">
                                <Label htmlFor="term_id">
                                    Term{" "}
                                    <span className="text-destructive">*</span>
                                </Label>

                                <FormSelect
                                    id="term_id"
                                    options={termOptions}
                                    value={findOption(
                                        data.term_id,
                                        termOptions,
                                    )}
                                    onChange={(option) =>
                                        setData(
                                            "term_id",
                                            selectValue(option) ?? "",
                                        )
                                    }
                                    placeholder="— Select a term —"
                                    isSearchable
                                    error={errors.term_id}
                                />
                            </div>

                            {/* NAME AND CODE */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="name">
                                        Name{" "}
                                        <span className="text-destructive">
                                            *
                                        </span>
                                    </Label>

                                    <Input
                                        id="name"
                                        value={data.name}
                                        onChange={(e) =>
                                            handleNameChange(e.target.value)
                                        }
                                        placeholder="e.g. End of Term 1"
                                        autoFocus
                                        aria-invalid={!!errors.name}
                                    />

                                    {errors.name && (
                                        <p className="text-xs text-destructive">
                                            {errors.name}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="code">
                                        Exam Code
                                        <span className="ml-1 text-xs font-normal text-muted-foreground">
                                            (Auto-generated)
                                        </span>
                                    </Label>

                                    <Input
                                        id="code"
                                        value={data.code}
                                        readOnly
                                        aria-readonly="true"
                                        placeholder="Generated from exam name"
                                        maxLength={50}
                                        className="bg-muted font-mono uppercase cursor-not-allowed"
                                    />

                                    {errors.code && (
                                        <p className="text-xs text-destructive">
                                            {errors.code}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* EXAM DATES */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="start_date">
                                        Start Date{" "}
                                        <span className="text-destructive">
                                            *
                                        </span>
                                    </Label>

                                    <Input
                                        id="start_date"
                                        type="date"
                                        value={data.start_date}
                                        onChange={(e) =>
                                            setData(
                                                "start_date",
                                                e.target.value,
                                            )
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
                                        End Date{" "}
                                        <span className="text-destructive">
                                            *
                                        </span>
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

                            {/* DESCRIPTION */}
                            <div className="space-y-1.5">
                                <Label htmlFor="description">Description</Label>

                                <Textarea
                                    id="description"
                                    value={data.description}
                                    onChange={(e) =>
                                        setData("description", e.target.value)
                                    }
                                    rows={3}
                                    maxLength={1000}
                                    placeholder="Optional description..."
                                />

                                {errors.description && (
                                    <p className="text-xs text-destructive">
                                        {errors.description}
                                    </p>
                                )}
                            </div>
                        </TabsContent>

                        {/* ---------------------------------- */}
                        {/* CLASSES TAB */}
                        {/* ---------------------------------- */}

                        <TabsContent value="classes" className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <div>
                                        <Label>Assign Classes</Label>

                                        <p className="text-xs text-muted-foreground">
                                            Select the classes that will sit for
                                            this exam.
                                        </p>
                                    </div>

                                    <span className="shrink-0 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                                        {data.class_ids.length} selected
                                    </span>
                                </div>

                                {data.class_ids.length > 0 && (
                                    <div className="flex justify-end">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                setData("class_ids", [])
                                            }
                                        >
                                            Clear all
                                        </Button>
                                    </div>
                                )}

                                {/* SEARCH */}
                                <div className="relative">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                                    <Input
                                        value={classSearch}
                                        onChange={(e) =>
                                            setClassSearch(e.target.value)
                                        }
                                        placeholder="Search classes..."
                                        className="pl-9"
                                    />
                                </div>

                                {/* CLASS LIST */}
                                <div className="max-h-64 overflow-y-auto rounded-lg border">
                                    {filteredClasses.length === 0 ? (
                                        <p className="p-6 text-center text-sm text-muted-foreground">
                                            No classes match your search.
                                        </p>
                                    ) : (
                                        <ul className="divide-y">
                                            {filteredClasses.map((item) => {
                                                const checked =
                                                    data.class_ids.includes(
                                                        item.value,
                                                    );

                                                return (
                                                    <li key={item.value}>
                                                        <label
                                                            className={cn(
                                                                "flex cursor-pointer items-center gap-3 px-4 py-3 text-sm transition-colors",
                                                                checked
                                                                    ? "bg-primary/5"
                                                                    : "hover:bg-muted/50",
                                                            )}
                                                        >
                                                            <Checkbox
                                                                checked={
                                                                    checked
                                                                }
                                                                onCheckedChange={(
                                                                    value,
                                                                ) =>
                                                                    toggleClass(
                                                                        item.value,
                                                                        value ===
                                                                            true,
                                                                    )
                                                                }
                                                            />

                                                            <span className="flex-1 truncate">
                                                                {item.label}
                                                            </span>

                                                            {checked && (
                                                                <span className="text-xs font-medium text-primary">
                                                                    Selected
                                                                </span>
                                                            )}
                                                        </label>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </div>

                                {errors["class_ids"] && (
                                    <p className="text-xs text-destructive">
                                        {errors["class_ids"]}
                                    </p>
                                )}

                                {errors["class_ids.0"] && (
                                    <p className="text-xs text-destructive">
                                        {errors["class_ids.0"]}
                                    </p>
                                )}
                            </div>
                        </TabsContent>

                        {/* ---------------------------------- */}
                        {/* PUBLICATION TAB */}
                        {/* ---------------------------------- */}

                        <TabsContent
                            value="publication"
                            className="space-y-4 pt-4"
                        >
                            <div className="rounded-lg border p-4">
                                <div className="flex items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <Label
                                            htmlFor="is_published"
                                            className="cursor-pointer"
                                        >
                                            Publish Exam
                                        </Label>

                                        <p className="text-sm text-muted-foreground">
                                            Published exams are visible to
                                            teachers and students.
                                        </p>
                                    </div>

                                    <Switch
                                        id="is_published"
                                        checked={data.is_published}
                                        onCheckedChange={(value) =>
                                            setData("is_published", value)
                                        }
                                    />
                                </div>
                            </div>

                            <div className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
                                <p className="font-medium text-foreground">
                                    Publication status
                                </p>

                                <p className="mt-1">
                                    {data.is_published
                                        ? "This exam will be published and visible to teachers and students."
                                        : "This exam will remain unpublished until you choose to publish it."}
                                </p>
                            </div>
                        </TabsContent>
                    </Tabs>

                    {/* ---------------------------------- */}
                    {/* ACTIONS */}
                    {/* ---------------------------------- */}

                    <DialogFooter className="gap-2 border-t pt-4">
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

                            {exam ? "Update Exam" : "Create Exam"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
