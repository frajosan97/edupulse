import { useForm } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import programmes from "@/routes/programmes";
import type { Programme, ProgrammePivots } from "@/types/programme";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface DepartmentOption {
    id: number;
    name: string;
    code: string;
}

interface GradingSystemOption {
    id: number;
    name: string;
}

interface CourseOption {
    id: number;
    name: string;
    code: string;
}

interface UnitOption {
    id: number;
    name: string;
    code: string;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    programme: Programme | null;
    departments: DepartmentOption[];
    gradingSystems?: GradingSystemOption[];
    /** Optional pickers — the index page currently doesn't pass these. */
    courses?: CourseOption[];
    units?: UnitOption[];
    onSuccess?: () => void;
}

interface FormData {
    department_id: string;
    grading_system_id: string;
    name: string;
    code: string;
    award_type: string;
    duration_value: string;
    duration_unit: string;
    duration_label: string;
    total_credit_hours: string;
    description: string;
    is_active: boolean;
    course_ids: number[];
    unit_ids: number[];
}

type FormErrors = Partial<Record<keyof FormData, string>>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const AWARD_TYPES = [
    { value: "certificate", label: "Certificate" },
    { value: "diploma", label: "Diploma" },
    { value: "higher_diploma", label: "Higher Diploma" },
    { value: "bachelor", label: "Bachelor" },
    { value: "postgraduate_diploma", label: "Postgraduate Diploma" },
    { value: "masters", label: "Masters" },
    { value: "phd", label: "PhD" },
];

const DURATION_UNITS = [
    { value: "weeks", label: "Weeks" },
    { value: "months", label: "Months" },
    { value: "years", label: "Years" },
];

/** Sentinel for shadcn Select — it disallows empty-string values on SelectItem. */
const NONE = "__none__";

const EMPTY_FORM: FormData = {
    department_id: "",
    grading_system_id: "",
    name: "",
    code: "",
    award_type: "certificate",
    duration_value: "",
    duration_unit: "",
    duration_label: "",
    total_credit_hours: "",
    description: "",
    is_active: true,
    course_ids: [],
    unit_ids: [],
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function toStr(value: number | null | undefined): string {
    return value === null || value === undefined ? "" : String(value);
}

function getInitialData(programme: Programme | null): FormData {
    if (!programme) return { ...EMPTY_FORM };

    return {
        department_id: String(programme.department_id ?? ""),
        grading_system_id: toStr(programme.grading_system_id),
        name: programme.name ?? "",
        code: programme.code ?? "",
        award_type: programme.award_type ?? "certificate",
        duration_value: toStr(programme.duration_value),
        duration_unit: programme.duration_unit ?? "",
        duration_label: programme.duration_label ?? "",
        total_credit_hours: toStr(programme.total_credit_hours),
        description: programme.description ?? "",
        is_active: Boolean(programme.is_active),
        // Pivot ids are loaded separately from the show endpoint.
        course_ids: [],
        unit_ids: [],
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function ProgrammeDialog({
    open,
    onOpenChange,
    programme,
    departments,
    gradingSystems = [],
    courses,
    units,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = programme !== null;
    const hasDepartments = departments.length > 0;

    /* ---------------------------------------------------------------------- */
    /* Load pivot ids for edit (show endpoint)                                */
    /* ---------------------------------------------------------------------- */

    const [loadingPivots, setLoadingPivots] = useState(false);

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            setLoadingPivots(false);
            return;
        }

        clearErrors();
        setData(getInitialData(programme));

        if (!programme) {
            setLoadingPivots(false);
            return;
        }

        // Interface exposes only counts, so fetch the pivot ids.
        const controller = new AbortController();
        setLoadingPivots(true);

        fetch(programmes.show.url(programme.id), {
            headers: { Accept: "application/json" },
            signal: controller.signal,
            credentials: "same-origin",
        })
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json() as Promise<ProgrammePivots>;
            })
            .then((pivots) => {
                setData((current) => ({
                    ...current,
                    course_ids: pivots.course_ids ?? [],
                    unit_ids: pivots.unit_ids ?? [],
                }));
            })
            .catch((err) => {
                if (err?.name !== "AbortError") {
                    // Non-fatal: user can still edit scalar fields.
                    console.warn("Could not load programme pivots", err);
                }
            })
            .finally(() => setLoadingPivots(false));

        return () => controller.abort();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, programme?.id]);

    /* ---------------------------------------------------------------------- */
    /* Field helpers                                                          */
    /* ---------------------------------------------------------------------- */

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData(field, value as never);
            clearErrors(field);
        },
        [setData, clearErrors],
    );

    const toggleCourse = useCallback(
        (id: number) => {
            setData(
                "course_ids",
                data.course_ids.includes(id)
                    ? data.course_ids.filter((x) => x !== id)
                    : [...data.course_ids, id],
            );
            clearErrors("course_ids");
        },
        [data.course_ids, setData, clearErrors],
    );

    const toggleUnit = useCallback(
        (id: number) => {
            setData(
                "unit_ids",
                data.unit_ids.includes(id)
                    ? data.unit_ids.filter((x) => x !== id)
                    : [...data.unit_ids, id],
            );
            clearErrors("unit_ids");
        },
        [data.unit_ids, setData, clearErrors],
    );

    /* ---------------------------------------------------------------------- */
    /* Submit                                                                 */
    /* ---------------------------------------------------------------------- */

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                onSuccess?.();
            },
        };

        if (programme) {
            put(programmes.update.url(programme.id), options);
            return;
        }

        post(programmes.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    const isUnitsOnly =
        data.course_ids.length === 0 && data.unit_ids.length > 0;

    const departmentOptions = useMemo(
        () =>
            departments.map((d) => ({
                id: d.id,
                label: `${d.name} (${d.code})`,
            })),
        [departments],
    );

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Programme" : "Create Programme"}
            description={
                isEditing
                    ? "Update the programme details. Courses and units are both optional."
                    : "Create a programme. You can build it from courses, units, or a mix of both."
            }
            onSubmit={submit}
            processing={processing || loadingPivots}
            disabled={!hasDepartments}
            submitLabel={isEditing ? "Update Programme" : "Create Programme"}
            processingLabel={
                loadingPivots
                    ? "Loading..."
                    : isEditing
                      ? "Updating..."
                      : "Creating..."
            }
            maxWidthClass="sm:max-w-2xl"
        >
            {/* Name */}
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Programme Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Bachelor of Computer Science"
                    disabled={processing}
                    required
                    maxLength={255}
                    aria-invalid={Boolean(formErrors.name)}
                />

                {formErrors.name && (
                    <p className="text-xs text-destructive">
                        {formErrors.name}
                    </p>
                )}
            </div>

            {/* Code + Department */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="code">
                        Code
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Input
                        id="code"
                        value={data.code}
                        onChange={(e) =>
                            updateField("code", e.target.value.toUpperCase())
                        }
                        placeholder="e.g. BSC-CS"
                        disabled={processing}
                        required
                        maxLength={50}
                        aria-invalid={Boolean(formErrors.code)}
                    />

                    {formErrors.code && (
                        <p className="text-xs text-destructive">
                            {formErrors.code}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="department_id">
                        Department
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Select
                        value={data.department_id}
                        onValueChange={(value) =>
                            updateField("department_id", value)
                        }
                        disabled={processing || !hasDepartments}
                    >
                        <SelectTrigger
                            id="department_id"
                            aria-invalid={Boolean(formErrors.department_id)}
                        >
                            <SelectValue placeholder="Select department" />
                        </SelectTrigger>

                        <SelectContent>
                            {departmentOptions.map((d) => (
                                <SelectItem key={d.id} value={String(d.id)}>
                                    {d.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {formErrors.department_id && (
                        <p className="text-xs text-destructive">
                            {formErrors.department_id}
                        </p>
                    )}
                </div>
            </div>

            {/* Award type + Grading system */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="award_type">
                        Award Type
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Select
                        value={data.award_type}
                        onValueChange={(value) =>
                            updateField("award_type", value)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger
                            id="award_type"
                            aria-invalid={Boolean(formErrors.award_type)}
                        >
                            <SelectValue placeholder="Select award type" />
                        </SelectTrigger>

                        <SelectContent>
                            {AWARD_TYPES.map((t) => (
                                <SelectItem key={t.value} value={t.value}>
                                    {t.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {formErrors.award_type && (
                        <p className="text-xs text-destructive">
                            {formErrors.award_type}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="grading_system_id">Grading System</Label>

                    <Select
                        value={data.grading_system_id || NONE}
                        onValueChange={(value) =>
                            updateField(
                                "grading_system_id",
                                value === NONE ? "" : value,
                            )
                        }
                        disabled={processing || gradingSystems.length === 0}
                    >
                        <SelectTrigger
                            id="grading_system_id"
                            aria-invalid={Boolean(formErrors.grading_system_id)}
                        >
                            <SelectValue placeholder="None" />
                        </SelectTrigger>

                        <SelectContent>
                            <SelectItem value={NONE}>None</SelectItem>

                            {gradingSystems.map((g) => (
                                <SelectItem key={g.id} value={String(g.id)}>
                                    {g.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {formErrors.grading_system_id && (
                        <p className="text-xs text-destructive">
                            {formErrors.grading_system_id}
                        </p>
                    )}
                </div>
            </div>

            {/* Duration */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                    <Label htmlFor="duration_value">Duration</Label>

                    <Input
                        id="duration_value"
                        type="number"
                        min="1"
                        step="1"
                        value={data.duration_value}
                        onChange={(e) =>
                            updateField("duration_value", e.target.value)
                        }
                        placeholder="e.g. 4"
                        disabled={processing}
                        aria-invalid={Boolean(formErrors.duration_value)}
                    />

                    {formErrors.duration_value && (
                        <p className="text-xs text-destructive">
                            {formErrors.duration_value}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="duration_unit">Unit</Label>

                    <Select
                        value={data.duration_unit || NONE}
                        onValueChange={(value) =>
                            updateField(
                                "duration_unit",
                                value === NONE ? "" : value,
                            )
                        }
                        disabled={processing}
                    >
                        <SelectTrigger
                            id="duration_unit"
                            aria-invalid={Boolean(formErrors.duration_unit)}
                        >
                            <SelectValue placeholder="—" />
                        </SelectTrigger>

                        <SelectContent>
                            <SelectItem value={NONE}>—</SelectItem>

                            {DURATION_UNITS.map((u) => (
                                <SelectItem key={u.value} value={u.value}>
                                    {u.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {formErrors.duration_unit && (
                        <p className="text-xs text-destructive">
                            {formErrors.duration_unit}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="duration_label">Duration Label</Label>

                    <Input
                        id="duration_label"
                        value={data.duration_label}
                        onChange={(e) =>
                            updateField("duration_label", e.target.value)
                        }
                        placeholder="e.g. 4 years"
                        disabled={processing}
                        maxLength={100}
                        aria-invalid={Boolean(formErrors.duration_label)}
                    />

                    {formErrors.duration_label && (
                        <p className="text-xs text-destructive">
                            {formErrors.duration_label}
                        </p>
                    )}
                </div>
            </div>

            {/* Credit hours */}
            <div className="space-y-1.5">
                <Label htmlFor="total_credit_hours">Total Credit Hours</Label>

                <Input
                    id="total_credit_hours"
                    type="number"
                    min="0"
                    step="1"
                    value={data.total_credit_hours}
                    onChange={(e) =>
                        updateField("total_credit_hours", e.target.value)
                    }
                    placeholder="e.g. 120"
                    disabled={processing}
                    aria-invalid={Boolean(formErrors.total_credit_hours)}
                />

                {formErrors.total_credit_hours && (
                    <p className="text-xs text-destructive">
                        {formErrors.total_credit_hours}
                    </p>
                )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>

                <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Brief description of the programme..."
                    rows={3}
                    maxLength={2000}
                    disabled={processing}
                    aria-invalid={Boolean(formErrors.description)}
                />

                {formErrors.description && (
                    <p className="text-xs text-destructive">
                        {formErrors.description}
                    </p>
                )}
            </div>

            {/* Active */}
            <div className="flex items-center gap-2">
                <Checkbox
                    id="is_active"
                    checked={data.is_active}
                    onCheckedChange={(checked) =>
                        updateField("is_active", checked === true)
                    }
                    disabled={processing}
                />

                <Label htmlFor="is_active" className="cursor-pointer">
                    Active
                </Label>
            </div>

            {/* Courses (optional picker) */}
            {courses && courses.length > 0 && (
                <div className="space-y-2">
                    <Label>Courses (optional)</Label>

                    <div className="max-h-40 overflow-y-auto rounded-md border p-2">
                        {courses.map((c) => (
                            <label
                                key={c.id}
                                className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-sm hover:bg-muted/50"
                            >
                                <Checkbox
                                    checked={data.course_ids.includes(c.id)}
                                    onCheckedChange={() => toggleCourse(c.id)}
                                    disabled={processing}
                                />
                                <span>
                                    {c.code} — {c.name}
                                </span>
                            </label>
                        ))}
                    </div>

                    {formErrors.course_ids && (
                        <p className="text-xs text-destructive">
                            {formErrors.course_ids}
                        </p>
                    )}
                </div>
            )}

            {/* Units (optional picker) */}
            {units && units.length > 0 && (
                <div className="space-y-2">
                    <Label>Units (optional)</Label>

                    <div className="max-h-40 overflow-y-auto rounded-md border p-2">
                        {units.map((u) => (
                            <label
                                key={u.id}
                                className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-sm hover:bg-muted/50"
                            >
                                <Checkbox
                                    checked={data.unit_ids.includes(u.id)}
                                    onCheckedChange={() => toggleUnit(u.id)}
                                    disabled={processing}
                                />
                                <span>
                                    {u.code} — {u.name}
                                </span>
                            </label>
                        ))}
                    </div>

                    {formErrors.unit_ids && (
                        <p className="text-xs text-destructive">
                            {formErrors.unit_ids}
                        </p>
                    )}
                </div>
            )}

            {isUnitsOnly && (
                <p className="text-xs text-muted-foreground">
                    This programme has units but no courses — that's valid.
                </p>
            )}
        </ScrollableFormDialog>
    );
}
