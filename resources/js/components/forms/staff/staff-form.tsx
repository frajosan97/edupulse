// resources/js/components/forms/staff-form.tsx
import { Head, useForm } from "@inertiajs/react";
import React, { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import {
    AlertCircle,
    Image as ImageIcon,
    Loader2,
    Pencil,
    PenTool,
    Save,
    Upload,
    UserPlus,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Field } from "@/components/input-form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    FormSelect,
    findOption,
    selectValue,
    type RSOption,
} from "@/components/ui/form-select";

// Wayfinder route helpers
import {
    index as staffIndex,
    store as staffStore,
    update as staffUpdate,
} from "@/routes/staff";

import type {
    Staff,
    StaffRole,
    Gender,
    StaffStatus,
    RoleOption,
} from "@/types/staff";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

type GenderValue = "male" | "female" | "other" | "";

interface StaffFormData {
    first_name: string;
    other_name: string;
    last_name: string;
    email: string;
    phone: string;
    gender: GenderValue;
    status: StaffStatus;
    role: string;
    avatar: File | null;
    signature: File | null;
}

interface Props {
    staff?: Staff;
    mode?: "create" | "edit";
    roles: RoleOption[];
    genders?: Gender[];
    statuses?: StaffStatus[];
}

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

const STATUS_LABELS: Record<StaffStatus, string> = {
    pending: "Pending",
    active: "Active",
    inactive: "Inactive",
    suspended: "Suspended",
};

const DEFAULT_GENDERS: Gender[] = ["male", "female", "other"];
const DEFAULT_STATUSES: StaffStatus[] = [
    "active",
    "pending",
    "inactive",
    "suspended",
];

function revokeIfBlobUrl(url: string | null) {
    if (url && url.startsWith("blob:")) URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/*                                  Component                                 */
/* -------------------------------------------------------------------------- */

export function StaffForm({
    staff,
    mode = staff ? "edit" : "create",
    roles,
    genders = DEFAULT_GENDERS,
    statuses = DEFAULT_STATUSES,
}: Props) {
    const isEdit = mode === "edit" && !!staff;

    const {
        data,
        setData,
        post,
        processing,
        errors,
        reset,
        clearErrors,
        progress,
        transform,
    } = useForm<StaffFormData>({
        first_name: staff?.first_name ?? "",
        other_name: staff?.other_name ?? "",
        last_name: staff?.last_name ?? "",
        email: staff?.email ?? "",
        phone: staff?.phone ?? "",
        gender: (staff?.gender as GenderValue) ?? "",
        status: (staff?.status as StaffStatus) ?? "active",
        role: (staff?.primary_role as string | null) ?? "",
        avatar: null,
        signature: null,
    });

    /** Update a field and clear its previous validation error. */
    const updateField = <K extends keyof StaffFormData>(
        field: K,
        value: StaffFormData[K],
    ) => {
        setData(field, value as never);
        clearErrors(field);
    };

    const avatarInputRef = useRef<HTMLInputElement>(null);
    const signatureInputRef = useRef<HTMLInputElement>(null);

    /* ---------------------------- option lists ---------------------------- */

    const genderOptions = useMemo<RSOption<GenderValue>[]>(
        () =>
            genders.map((g) => ({
                value: g as GenderValue,
                label: g.charAt(0).toUpperCase() + g.slice(1),
            })),
        [genders],
    );

    const statusOptions = useMemo<RSOption<StaffStatus>[]>(
        () =>
            statuses.map((s) => ({
                value: s,
                label: STATUS_LABELS[s] ?? s,
            })),
        [statuses],
    );

    const roleOptions = useMemo<RSOption<string>[]>(
        () =>
            roles.map((r) => ({
                value: r.value,
                label: r.label,
            })),
        [roles],
    );

    /* ------------------------------ previews ------------------------------ */

    const avatarBlobRef = useRef<string | null>(null);
    const signatureBlobRef = useRef<string | null>(null);

    const avatarPreview = useMemo(() => {
        revokeIfBlobUrl(avatarBlobRef.current);
        const next = data.avatar
            ? URL.createObjectURL(data.avatar)
            : (staff?.avatar_url ?? null);
        avatarBlobRef.current = next;
        return next;
    }, [data.avatar, staff?.avatar_url]);

    const signaturePreview = useMemo(() => {
        revokeIfBlobUrl(signatureBlobRef.current);
        const next = data.signature
            ? URL.createObjectURL(data.signature)
            : (staff?.signature_url ?? null);
        signatureBlobRef.current = next;
        return next;
    }, [data.signature, staff?.signature_url]);

    useEffect(
        () => () => {
            revokeIfBlobUrl(avatarBlobRef.current);
            revokeIfBlobUrl(signatureBlobRef.current);
        },
        [],
    );

    /* ------------------------------ Submit -------------------------------- */

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (processing) return;

        const options = {
            preserveScroll: true,
            forceFormData: !!data.avatar || !!data.signature,
            onSuccess: () => {
                toast.success(
                    isEdit ? "Staff member updated." : "Staff member created.",
                );
                if (!isEdit) reset();
            },
            onError: () => {
                toast.error("Please fix the highlighted fields.");
            },
        };

        if (isEdit && staff) {
            transform((payload) => ({ ...payload, _method: "put" }));
            post(staffUpdate(staff.id).url, options);
        } else {
            post(staffStore().url, options);
        }
    };

    const handleReset = () => {
        clearErrors();
        reset();
        toast.info("Form reset.");
    };

    /* ------------------------------ Render -------------------------------- */

    return (
        <>
            <Head title={isEdit ? `Edit ${staff!.name}` : "Add Staff Member"} />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={isEdit ? "Edit Staff Member" : "Add Staff Member"}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                            {isEdit ? (
                                <Pencil className="h-6 w-6" />
                            ) : (
                                <UserPlus className="h-6 w-6" />
                            )}
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            {isEdit
                                ? `Updating ${staff!.name}. Changes take effect immediately.`
                                : "Add a new staff member to your school."}
                        </p>
                    }
                    backHref={staffIndex().url}
                />

                <form onSubmit={submit} className="space-y-4" noValidate>
                    {/* Error banner */}
                    {Object.keys(errors).length > 0 && (
                        <div
                            role="alert"
                            className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300"
                        >
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <div className="min-w-0">
                                <strong className="block">
                                    Please fix {Object.keys(errors).length}{" "}
                                    field
                                    {Object.keys(errors).length === 1
                                        ? ""
                                        : "s"}
                                    :
                                </strong>
                                <ul className="mt-1 list-disc pl-5">
                                    {Object.entries(errors).map(
                                        ([field, msg]) => (
                                            <li key={field}>
                                                <span className="font-mono text-xs">
                                                    {field}
                                                </span>
                                                : {msg}
                                            </li>
                                        ),
                                    )}
                                </ul>
                            </div>
                        </div>
                    )}

                    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
                        {/* LEFT SIDEBAR */}
                        <aside className="flex h-fit flex-col gap-5 rounded-xl border bg-card p-4 shadow-sm">
                            {/* Avatar */}
                            <Field label="Profile Photo" error={errors.avatar}>
                                <div className="flex flex-col items-center">
                                    <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-muted bg-muted shadow-sm">
                                        {avatarPreview ? (
                                            <img
                                                src={avatarPreview}
                                                alt="Avatar preview"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <ImageIcon className="h-8 w-8 text-muted-foreground/50" />
                                        )}
                                    </div>

                                    <input
                                        type="file"
                                        ref={avatarInputRef}
                                        className="hidden"
                                        accept="image/jpeg,image/png,image/gif,image/webp"
                                        onChange={(e) =>
                                            updateField(
                                                "avatar",
                                                e.target.files?.[0] ?? null,
                                            )
                                        }
                                    />

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            avatarInputRef.current?.click()
                                        }
                                        className="mt-4 w-full border-emerald-600 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500 dark:text-emerald-400 dark:hover:bg-emerald-950"
                                    >
                                        <Upload className="mr-2 h-3.5 w-3.5" />
                                        Change Photo
                                    </Button>
                                    <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
                                        JPG, PNG, GIF or WEBP. Max 2MB.
                                    </p>
                                </div>
                            </Field>

                            <div className="h-px w-full bg-border" />

                            {/* Signature */}
                            <Field label="Signature" error={errors.signature}>
                                <div className="flex flex-col items-center">
                                    <div className="flex h-16 w-32 items-center justify-center overflow-hidden rounded-md border border-dashed bg-muted/50">
                                        {signaturePreview ? (
                                            <img
                                                src={signaturePreview}
                                                alt="Signature preview"
                                                className="h-full w-full object-contain"
                                            />
                                        ) : (
                                            <PenTool className="h-5 w-5 text-muted-foreground/50" />
                                        )}
                                    </div>

                                    <input
                                        type="file"
                                        ref={signatureInputRef}
                                        className="hidden"
                                        accept="image/*"
                                        onChange={(e) =>
                                            updateField(
                                                "signature",
                                                e.target.files?.[0] ?? null,
                                            )
                                        }
                                    />

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            signatureInputRef.current?.click()
                                        }
                                        className="mt-3 w-full"
                                    >
                                        <PenTool className="mr-2 h-3.5 w-3.5" />
                                        Upload Signature
                                    </Button>
                                    <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
                                        Max 1MB.
                                    </p>
                                </div>
                            </Field>
                        </aside>

                        {/* RIGHT AREA */}
                        <div className="flex flex-col gap-6 rounded-xl border bg-card p-6 shadow-sm">
                            {/* Personal Information */}
                            <section className="space-y-4">
                                <h3 className="text-base font-semibold text-emerald-600 dark:text-emerald-500">
                                    Personal Information
                                </h3>

                                <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                                    <Field
                                        label="Surname *"
                                        error={errors.last_name}
                                    >
                                        <Input
                                            id="last_name"
                                            value={data.last_name}
                                            onChange={(e) =>
                                                updateField(
                                                    "last_name",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="e.g. Kitalinga"
                                            autoComplete="family-name"
                                            aria-invalid={!!errors.last_name}
                                        />
                                    </Field>

                                    <Field
                                        label="First Name *"
                                        error={errors.first_name}
                                    >
                                        <Input
                                            id="first_name"
                                            value={data.first_name}
                                            onChange={(e) =>
                                                updateField(
                                                    "first_name",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="e.g. Brian"
                                            autoComplete="given-name"
                                            aria-invalid={!!errors.first_name}
                                        />
                                    </Field>

                                    <Field
                                        label="Other Name"
                                        error={errors.other_name}
                                    >
                                        <Input
                                            id="other_name"
                                            value={data.other_name}
                                            onChange={(e) =>
                                                updateField(
                                                    "other_name",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Enter other name"
                                            autoComplete="additional-name"
                                            aria-invalid={!!errors.other_name}
                                        />
                                    </Field>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field
                                        label="Email Address *"
                                        error={errors.email}
                                    >
                                        <Input
                                            id="email"
                                            type="email"
                                            value={data.email}
                                            onChange={(e) =>
                                                updateField(
                                                    "email",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="brian@example.com"
                                            autoComplete="email"
                                            aria-invalid={!!errors.email}
                                        />
                                    </Field>

                                    <Field
                                        label="Phone Number *"
                                        error={errors.phone}
                                    >
                                        <Input
                                            id="phone"
                                            type="tel"
                                            value={data.phone}
                                            onChange={(e) =>
                                                updateField(
                                                    "phone",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="254726361574"
                                            autoComplete="tel"
                                            inputMode="tel"
                                            aria-invalid={!!errors.phone}
                                        />
                                    </Field>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormSelect<RSOption<GenderValue>, false>
                                        id="gender"
                                        label="Gender"
                                        usePortal
                                        options={genderOptions}
                                        isClearable
                                        placeholder="Select gender"
                                        isDisabled={processing}
                                        value={findOption(
                                            data.gender || null,
                                            genderOptions,
                                        )}
                                        onChange={(opt) =>
                                            updateField(
                                                "gender",
                                                (selectValue(opt) ??
                                                    "") as GenderValue,
                                            )
                                        }
                                        error={errors.gender}
                                    />
                                </div>
                            </section>

                            <div className="h-px w-full bg-border" />

                            {/* Role & Access */}
                            <section className="space-y-4">
                                <h3 className="text-base font-semibold text-emerald-600 dark:text-emerald-500">
                                    Role &amp; Access
                                </h3>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormSelect<RSOption<string>, false>
                                        id="role"
                                        label="Role"
                                        required
                                        usePortal
                                        options={roleOptions}
                                        placeholder={
                                            roleOptions.length === 0
                                                ? "No assignable roles found."
                                                : "Select role"
                                        }
                                        noOptionsMessage={() =>
                                            "No assignable roles found."
                                        }
                                        isDisabled={
                                            processing ||
                                            roleOptions.length === 0
                                        }
                                        value={findOption(
                                            data.role || null,
                                            roleOptions,
                                        )}
                                        onChange={(opt) =>
                                            updateField(
                                                "role",
                                                (selectValue(opt) ??
                                                    "") as string,
                                            )
                                        }
                                        error={errors.role}
                                    />

                                    <FormSelect<RSOption<StaffStatus>, false>
                                        id="status"
                                        label="Status"
                                        required
                                        usePortal
                                        options={statusOptions}
                                        placeholder="Select status"
                                        isDisabled={processing}
                                        value={findOption(
                                            data.status,
                                            statusOptions,
                                        )}
                                        onChange={(opt) =>
                                            updateField(
                                                "status",
                                                (selectValue(opt) ??
                                                    "active") as StaffStatus,
                                            )
                                        }
                                        error={errors.status}
                                    />
                                </div>
                            </section>

                            {/* Footer */}
                            <div className="flex flex-col gap-2 pt-4 sm:flex-row sm:justify-between">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleReset}
                                    disabled={processing}
                                >
                                    Reset form
                                </Button>
                                <Button type="submit" disabled={processing}>
                                    {processing ? (
                                        <>
                                            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                                            Saving…
                                            {progress?.percentage != null && (
                                                <span className="ml-2 text-xs opacity-70">
                                                    {progress.percentage}%
                                                </span>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            <Save className="mr-1.5 h-4 w-4" />
                                            {isEdit
                                                ? "Save changes"
                                                : "Create staff member"}
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </>
    );
}
