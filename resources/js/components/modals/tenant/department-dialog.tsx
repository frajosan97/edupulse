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

import departments from "@/routes/departments";
import type { Department } from "@/types/department";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface FacultyOption {
    id: number;
    name: string;
    code: string;
}

interface SchoolOption {
    id: number;
    faculty_id: number | null;
    name: string;
    code: string;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    department: Department | null;
    faculties: FacultyOption[];
    schools: SchoolOption[];
    onSuccess?: () => void;
}

interface FormData {
    faculty_id: string;
    school_id: string;
    name: string;
    code: string;
    description: string;
    email: string;
    phone: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

/* -------------------------------------------------------------------------- */
/* Defaults                                                                   */
/* -------------------------------------------------------------------------- */

const EMPTY_FORM: FormData = {
    faculty_id: "",
    school_id: "",
    name: "",
    code: "",
    description: "",
    email: "",
    phone: "",
    is_active: true,
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getInitialData(department: Department | null): FormData {
    if (!department) {
        return { ...EMPTY_FORM };
    }

    return {
        faculty_id: String(department.faculty_id ?? ""),
        school_id: String(department.school_id ?? ""),
        name: department.name ?? "",
        code: department.code ?? "",
        description: department.description ?? "",
        email: department.email ?? "",
        phone: department.phone ?? "",
        is_active: department.is_active ?? true,
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function DepartmentDialog({
    open,
    onOpenChange,
    department,
    faculties,
    schools,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = department !== null;

    const showFaculty = faculties.length > 0;
    const showSchool = schools.length > 0;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();
        setData(getInitialData(department));

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, department?.id]);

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

        if (department) {
            put(departments.update.url(department.id), options);
            return;
        }

        post(departments.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Department" : "Create Department"}
            description={
                isEditing
                    ? "Update the department details below."
                    : "Add a new department to your institution."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Department" : "Create Department"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            {/* Faculty (conditional) */}
            {showFaculty && (
                <div className="space-y-1.5">
                    <Label htmlFor="faculty_id">Faculty</Label>

                    <Select
                        value={data.faculty_id}
                        onValueChange={(value) =>
                            updateField("faculty_id", value)
                        }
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
                                    {faculty.name} ({faculty.code})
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
            )}

            {/* School (conditional) */}
            {showSchool && (
                <div className="space-y-1.5">
                    <Label htmlFor="school_id">School</Label>

                    <Select
                        value={data.school_id}
                        onValueChange={(value) =>
                            updateField("school_id", value)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="Select a school..." />
                        </SelectTrigger>

                        <SelectContent>
                            {schools.map((school) => (
                                <SelectItem
                                    key={school.id}
                                    value={String(school.id)}
                                >
                                    {school.name} ({school.code})
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {formErrors.school_id && (
                        <p className="text-xs text-destructive">
                            {formErrors.school_id}
                        </p>
                    )}
                </div>
            )}

            {/* Name */}
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Department Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Computer Science"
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
                    placeholder="e.g. CS"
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
                    placeholder="Brief description of the department..."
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

            {/* Contact (email + phone) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>

                    <Input
                        id="email"
                        type="email"
                        value={data.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        placeholder="department@example.com"
                        disabled={processing}
                        maxLength={255}
                    />

                    {formErrors.email && (
                        <p className="text-xs text-destructive">
                            {formErrors.email}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="phone">Phone</Label>

                    <Input
                        id="phone"
                        value={data.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                        placeholder="+1234567890"
                        disabled={processing}
                        maxLength={50}
                    />

                    {formErrors.phone && (
                        <p className="text-xs text-destructive">
                            {formErrors.phone}
                        </p>
                    )}
                </div>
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
