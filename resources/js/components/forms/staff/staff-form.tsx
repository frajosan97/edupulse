import { useForm } from "@inertiajs/react";
import {
    BadgeCheck,
    Briefcase,
    Check,
    Info,
    Lock,
    Save,
    ShieldCheck,
    UserCog,
    UserPlus,
    UserRound,
} from "lucide-react";
import { useCallback, useMemo, useRef, type FormEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSelect, selectValue } from "@/components/ui/form-select";
import type { RSOption } from "@/components/ui/form-select";
import { Field } from "@/components/input-form-field";

import {
    FormFooter,
    FormSection,
    ReviewRow,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms";

import { cn } from "@/lib/utils";

import { index as staffIndex } from "@/routes/staff";

import type {
    Gender,
    RoleOption,
    Staff,
    StaffRole,
    StaffStatus,
} from "@/types/staff";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface StaffFormValues {
    first_name: string;
    middle_name: string;
    last_name: string;
    email: string;
    phone: string;
    gender: "" | Gender;
    status: StaffStatus;
    role: StaffRole;
}

export interface StaffFormProps {
    mode: "create" | "edit";
    staff?: Staff;
    roleOptions?: RoleOption[];
    submitUrl: string;
    cancelUrl?: string;
    method?: "post" | "put" | "patch";
}

type TabKey = "identity" | "role" | "review";

const TABS: FormTab<TabKey>[] = [
    {
        key: "identity",
        label: "Identity",
        description: "Name, email & phone",
        icon: UserRound,
    },
    {
        key: "role",
        label: "Role & status",
        description: "Access & account state",
        icon: ShieldCheck,
    },
    {
        key: "review",
        label: "Review",
        description: "Confirm before saving",
        icon: BadgeCheck,
    },
];

const DEFAULT_VALUES: StaffFormValues = {
    first_name: "",
    middle_name: "",
    last_name: "",
    email: "",
    phone: "",
    gender: "",
    status: "active",
    role: "teacher",
};

const GENDER_OPTIONS: RSOption<Gender>[] = [
    { value: "male", label: "Male" },
    { value: "female", label: "Female" },
    { value: "other", label: "Other" },
];

const STATUS_OPTIONS: RSOption<StaffStatus>[] = [
    { value: "pending", label: "Pending" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
    { value: "suspended", label: "Suspended" },
];

/* -------------------------------------------------------------------------- */
/* Role icon map                                                              */
/* -------------------------------------------------------------------------- */

const ROLE_ICONS: Record<
    StaffRole,
    React.ComponentType<{ className?: string }>
> = {
    admin: UserCog,
    sales: Briefcase,
    teacher: UserRound,
    finance: BadgeCheck,
};

/* -------------------------------------------------------------------------- */
/* Defaults from existing Staff                                               */
/* -------------------------------------------------------------------------- */

function defaultsFrom(staff?: Staff): StaffFormValues {
    if (!staff) return DEFAULT_VALUES;

    const firstRole = (staff.primary_role_slug ??
        staff.role_slugs?.[0] ??
        DEFAULT_VALUES.role) as StaffRole;

    return {
        first_name: staff.first_name ?? "",
        middle_name: staff.middle_name ?? "",
        last_name: staff.last_name ?? "",
        email: staff.email ?? "",
        phone: staff.phone ?? "",
        gender: (staff.gender ?? "") as "" | Gender,
        status: staff.status,
        role: firstRole,
    };
}

/* -------------------------------------------------------------------------- */
/* Form                                                                       */
/* -------------------------------------------------------------------------- */

export function StaffForm({
    mode,
    staff,
    roleOptions,
    submitUrl,
    cancelUrl,
    method,
}: StaffFormProps) {
    const isEdit = mode === "edit";

    const { data, setData, post, put, patch, processing, errors, reset } =
        useForm<StaffFormValues>(defaultsFrom(staff));

    const submittedOnce = useRef(false);
    const resolvedMethod = method ?? (isEdit ? "put" : "post");
    const cancelHref = cancelUrl ?? staffIndex().url;

    const roles: RoleOption[] =
        roleOptions && roleOptions.length > 0
            ? roleOptions
            : (Object.keys(ROLE_ICONS) as StaffRole[]).map((value) => ({
                  value,
                  label: value.charAt(0).toUpperCase() + value.slice(1),
              }));

    /* ---------------------------------------------------------------------- */
    /* Error → tab mapping                                                    */
    /* ---------------------------------------------------------------------- */

    const errorMap = useMemo<Partial<Record<TabKey, boolean>>>(() => {
        const keys = Object.keys(errors as Record<string, unknown>);
        const has = (fields: string[]) => fields.some((f) => keys.includes(f));

        return {
            identity: has([
                "first_name",
                "middle_name",
                "last_name",
                "email",
                "phone",
                "gender",
            ]),
            role: has(["role", "status"]),
            review: false,
        };
    }, [errors]);

    const [tab, setTab] = useTabbedForm(
        TABS,
        "identity",
        errorMap,
        processing,
        submittedOnce,
    );

    /* ---------------------------------------------------------------------- */
    /* Submit                                                                 */
    /* ---------------------------------------------------------------------- */

    const handleSubmit = useCallback(
        (event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            submittedOnce.current = true;

            const submitter = (event.nativeEvent as SubmitEvent)
                .submitter as HTMLButtonElement | null;
            const intent = submitter?.value;

            const opts = {
                preserveScroll: true,
                onSuccess: () => {
                    if (intent === "create-another") reset();
                },
            };

            if (resolvedMethod === "post") post(submitUrl, opts);
            else if (resolvedMethod === "patch") patch(submitUrl, opts);
            else put(submitUrl, opts);
        },
        [resolvedMethod, submitUrl, post, put, patch, reset],
    );

    /* ---------------------------------------------------------------------- */
    /* Derived                                                                */
    /* ---------------------------------------------------------------------- */

    const fullName = [data.first_name, data.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();

    const SelectedRoleIcon = ROLE_ICONS[data.role as StaffRole] ?? UserRound;

    const statusLabel =
        STATUS_OPTIONS.find((s) => s.value === data.status)?.label ??
        data.status;

    const genderOption =
        GENDER_OPTIONS.find((g) => g.value === data.gender) ?? null;

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <TabbedForm
            tabs={TABS}
            active={tab}
            onSelect={setTab}
            errorMap={errorMap}
            onSubmit={handleSubmit}
            aside={
                <div className="mt-4 hidden rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground lg:block">
                    <p className="flex items-start gap-1.5">
                        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                            A secure password will be generated for the account.
                            The staff member can change it after first sign-in.
                        </span>
                    </p>
                </div>
            }
            footer={
                <FormFooter
                    leftSlot={
                        <>
                            Section{" "}
                            <span className="font-medium text-foreground">
                                {TABS.findIndex((t) => t.key === tab) + 1}
                            </span>{" "}
                            of {TABS.length}
                        </>
                    }
                >
                    {!isEdit && (
                        <Button
                            type="submit"
                            name="intent"
                            value="create-another"
                            variant="secondary"
                            size="sm"
                            disabled={processing}
                        >
                            Save & add another
                        </Button>
                    )}

                    <Button
                        type="submit"
                        size="sm"
                        disabled={processing}
                        className="min-w-[150px]"
                    >
                        {isEdit ? (
                            <Save className="mr-2 h-4 w-4" />
                        ) : (
                            <UserPlus className="mr-2 h-4 w-4" />
                        )}
                        {processing
                            ? "Saving…"
                            : isEdit
                              ? "Save changes"
                              : "Create staff member"}
                    </Button>
                </FormFooter>
            }
        >
            {/* IDENTITY ------------------------------------------------ */}
            {tab === "identity" && (
                <>
                    <FormSection
                        icon={UserRound}
                        title="Personal details"
                        description="Basic identity of the staff member"
                    >
                        <Field label="First name" error={errors.first_name}>
                            <Input
                                id="first_name"
                                value={data.first_name}
                                onChange={(e) =>
                                    setData("first_name", e.target.value)
                                }
                                placeholder="Jane"
                                autoComplete="given-name"
                                autoFocus
                                required
                            />
                        </Field>

                        <Field label="Middle name" error={errors.middle_name}>
                            <Input
                                id="middle_name"
                                value={data.middle_name}
                                onChange={(e) =>
                                    setData("middle_name", e.target.value)
                                }
                                placeholder="A."
                                autoComplete="additional-name"
                            />
                        </Field>

                        <Field label="Last name" error={errors.last_name}>
                            <Input
                                id="last_name"
                                value={data.last_name}
                                onChange={(e) =>
                                    setData("last_name", e.target.value)
                                }
                                placeholder="Doe"
                                autoComplete="family-name"
                                required
                            />
                        </Field>

                        <div className="sm:col-span-2">
                            <Field
                                label="Email"
                                error={errors.email}
                                hint="Used to sign in and receive notifications."
                            >
                                <Input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData("email", e.target.value)
                                    }
                                    placeholder="jane.doe@school.edu"
                                    autoComplete="email"
                                    required
                                />
                            </Field>
                        </div>

                        <Field
                            label="Phone"
                            error={errors.phone}
                            hint="Optional. Used for SMS notifications."
                        >
                            <Input
                                id="phone"
                                value={data.phone}
                                onChange={(e) =>
                                    setData("phone", e.target.value)
                                }
                                placeholder="+254 700 000 000"
                                autoComplete="tel"
                            />
                        </Field>
                    </FormSection>

                    <FormSection
                        icon={UserRound}
                        title="Demographics"
                        description="Optional personal information"
                    >
                        <Field label="Gender" error={errors.gender}>
                            <FormSelect<RSOption<Gender>>
                                id="gender"
                                usePortal
                                isSearchable={false}
                                options={GENDER_OPTIONS}
                                value={genderOption}
                                onChange={(option) => {
                                    const value = selectValue(option);
                                    if (value != null) {
                                        setData("gender", value);
                                    }
                                }}
                            />
                        </Field>
                    </FormSection>
                </>
            )}

            {/* ROLE --------------------------------------------------- */}
            {tab === "role" && (
                <>
                    <FormSection
                        icon={ShieldCheck}
                        title="Staff role"
                        description="Determines what this account can access"
                        contentClassName="sm:grid-cols-2 xl:grid-cols-2"
                    >
                        {roles.map((r) => {
                            const value = r.value as StaffRole;
                            const Icon = ROLE_ICONS[value] ?? ShieldCheck;
                            const selected = data.role === value;

                            return (
                                <button
                                    key={r.value}
                                    type="button"
                                    onClick={() => setData("role", value)}
                                    disabled={processing}
                                    aria-pressed={selected}
                                    className={cn(
                                        "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
                                        selected
                                            ? "border-primary/50 bg-primary/5 shadow-sm"
                                            : "border-border hover:bg-muted/50",
                                    )}
                                >
                                    <div
                                        className={cn(
                                            "mt-0.5 rounded-md p-1.5",
                                            selected
                                                ? "bg-primary text-primary-foreground"
                                                : "bg-muted text-muted-foreground",
                                        )}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-foreground">
                                            {r.label}
                                        </p>
                                    </div>
                                    {selected && (
                                        <Check className="ml-auto h-4 w-4 shrink-0 text-primary" />
                                    )}
                                </button>
                            );
                        })}

                        {errors.role && (
                            <p
                                role="alert"
                                className="col-span-full flex items-center gap-1 text-xs font-medium text-rose-600"
                            >
                                <Info className="h-3 w-3" />
                                {errors.role}
                            </p>
                        )}
                    </FormSection>

                    <FormSection
                        icon={BadgeCheck}
                        title="Account status"
                        description="Only active staff can sign in"
                    >
                        <Field label="Status" error={errors.status}>
                            <FormSelect<RSOption<StaffStatus>>
                                id="status"
                                usePortal
                                isSearchable={false}
                                options={STATUS_OPTIONS}
                                value={
                                    STATUS_OPTIONS.find(
                                        (s) => s.value === data.status,
                                    ) ??
                                    STATUS_OPTIONS[0] ??
                                    null
                                }
                                onChange={(option) => {
                                    const value = selectValue(option);
                                    if (value != null) {
                                        setData("status", value);
                                    }
                                }}
                            />
                        </Field>
                    </FormSection>
                </>
            )}

            {/* REVIEW ------------------------------------------------- */}
            {tab === "review" && (
                <FormSection
                    icon={BadgeCheck}
                    title="Review"
                    description="Confirm before saving"
                    contentClassName="sm:grid-cols-2 xl:grid-cols-3"
                >
                    <ReviewRow
                        label="Full name"
                        value={
                            fullName || (
                                <span className="text-muted-foreground">—</span>
                            )
                        }
                    />
                    <ReviewRow
                        label="Email"
                        value={
                            data.email || (
                                <span className="text-muted-foreground">—</span>
                            )
                        }
                    />
                    <ReviewRow
                        label="Phone"
                        value={
                            data.phone || (
                                <span className="text-muted-foreground">—</span>
                            )
                        }
                    />
                    <ReviewRow
                        label="Gender"
                        value={genderOption?.label ?? "Not specified"}
                    />
                    <ReviewRow
                        label="Role"
                        value={
                            <span className="inline-flex items-center gap-1.5">
                                <SelectedRoleIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                {roles.find((r) => r.value === data.role)
                                    ?.label ?? data.role}
                            </span>
                        }
                    />
                    <ReviewRow
                        label="Status"
                        value={
                            <Badge variant="outline" className="font-medium">
                                {statusLabel}
                            </Badge>
                        }
                    />

                    <div className="col-span-full rounded-lg border border-dashed bg-muted/30 p-3 text-xs text-muted-foreground">
                        <p className="flex items-start gap-1.5">
                            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>
                                {isEdit
                                    ? "Saving updates the account immediately. If the status is no longer active, the user will be signed out on their next request."
                                    : "A secure password will be generated and emailed to the staff member."}
                            </span>
                        </p>
                    </div>
                </FormSection>
            )}
        </TabbedForm>
    );
}
