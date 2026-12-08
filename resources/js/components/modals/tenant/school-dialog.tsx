import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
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

import schools from "@/routes/schools";
import type { School } from "@/types/school";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface FacultyOption {
    id: number;
    name: string;
    code: string;
    display_name: string;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    school: School | null;
    faculties: FacultyOption[];
    onSuccess?: () => void;
}

interface FormData {
    faculty_id: string;
    name: string;
    code: string;
    description: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

/* -------------------------------------------------------------------------- */
/* Defaults                                                                   */
/* -------------------------------------------------------------------------- */

const EMPTY_FORM: FormData = {
    faculty_id: "",
    name: "",
    code: "",
    description: "",
    is_active: true,
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getInitialData(school: School | null): FormData {
    if (!school) {
        return { ...EMPTY_FORM };
    }

    return {
        faculty_id: String(school.faculty_id ?? ""),
        name: school.name ?? "",
        code: school.code ?? "",
        description: school.description ?? "",
        is_active: school.is_active ?? true,
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function SchoolDialog({
    open,
    onOpenChange,
    school,
    faculties,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = school !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();
        setData(getInitialData(school));

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, school?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData(field, value as never);
            clearErrors(field);
        },
        [setData, clearErrors],
    );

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

        if (school) {
            put(schools.update.url(school.id), options);
            return;
        }

        post(schools.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit School" : "Create School"}
            description={
                isEditing
                    ? "Update the school details below."
                    : "Add a new school under a faculty."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update School" : "Create School"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            {/* Faculty */}
            <div className="space-y-1.5">
                <Label htmlFor="faculty_id">
                    Faculty
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <Select
                    value={data.faculty_id}
                    onValueChange={(value) => updateField("faculty_id", value)}
                    disabled={processing}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Select a faculty..." />
                    </SelectTrigger>

                    <SelectContent>
                        {faculties.map((faculty) => (
                            <SelectItem
                                key={faculty.id}
                                value={String(faculty.id)}
                            >
                                {faculty.display_name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {formErrors.faculty_id && (
                    <p className="text-xs text-destructive">
                        {formErrors.faculty_id}
                    </p>
                )}
            </div>

            {/* Name */}
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    School Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. School of Engineering"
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

            {/* Code */}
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
                    placeholder="e.g. SOE"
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

            {/* Description */}
            <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>

                <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Brief description of the school..."
                    disabled={processing}
                    rows={3}
                    maxLength={2000}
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
        </ScrollableFormDialog>
    );
}
