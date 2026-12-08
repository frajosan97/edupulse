import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";

import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import faculties from "@/routes/faculties";
import type { Faculty } from "@/types/faculty";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    faculty: Faculty | null;
    onSuccess?: () => void;
}

interface FormData {
    name: string;
    code: string;
    description: string;
    email: string;
    phone: string;
    is_active: boolean;
}

/* -------------------------------------------------------------------------- */
/* Defaults                                                                   */
/* -------------------------------------------------------------------------- */

const EMPTY_FORM: FormData = {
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

function getInitialData(faculty: Faculty | null): FormData {
    if (!faculty) return { ...EMPTY_FORM };

    return {
        name: faculty.name ?? "",
        code: faculty.code ?? "",
        description: faculty.description ?? "",
        email: faculty.email ?? "",
        phone: faculty.phone ?? "",
        is_active: faculty.is_active ?? true,
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function FacultyDialog({
    open,
    onOpenChange,
    faculty,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = faculty !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();
        setData(getInitialData(faculty));

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, faculty?.id]);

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

        if (faculty) {
            put(faculties.update.url(faculty.id), options);
            return;
        }

        post(faculties.store.url(), options);
    };

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Faculty" : "Create Faculty"}
            description={
                isEditing
                    ? "Update the faculty details below."
                    : "Add a new faculty to your institution."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Faculty" : "Create Faculty"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Faculty Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Faculty of Engineering"
                    disabled={processing}
                    required
                    maxLength={255}
                />
                {errors.name && (
                    <p className="text-xs text-destructive">{errors.name}</p>
                )}
            </div>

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
                    placeholder="e.g. FOE"
                    disabled={processing}
                    required
                    maxLength={50}
                />
                {errors.code && (
                    <p className="text-xs text-destructive">{errors.code}</p>
                )}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Brief description of the faculty..."
                    disabled={processing}
                    rows={3}
                    maxLength={2000}
                />
                {errors.description && (
                    <p className="text-xs text-destructive">
                        {errors.description}
                    </p>
                )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        value={data.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        placeholder="faculty@example.com"
                        disabled={processing}
                        maxLength={255}
                    />
                    {errors.email && (
                        <p className="text-xs text-destructive">
                            {errors.email}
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
                    {errors.phone && (
                        <p className="text-xs text-destructive">
                            {errors.phone}
                        </p>
                    )}
                </div>
            </div>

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
