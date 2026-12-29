// resources/js/components/staff/staff-form.tsx
import { Link, useForm } from "@inertiajs/react";
import {
    ArrowLeft,
    BadgeCheck,
    Briefcase,
    Check,
    Info,
    Lock,
    ShieldCheck,
    UserCog,
    UserPlus,
    UserRound,
} from "lucide-react";
import { useCallback, useMemo, useRef, type FormEvent } from "react";

import {
    FormFooter,
    FormSection,
    ReviewRow,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms/components";
import { Field } from "@/components/input-form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormSelect, selectValue } from "@/components/ui/form-select";
import type { RSOption } from "@/components/ui/form-select";
import { Input } from "@/components/ui/input";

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
    /* Error & completion → tab mapping                                       */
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

    const completedMap = useMemo<Partial<Record<TabKey, boolean>>>(
        () => ({
            identity: Boolean(
                data.first_name.trim() &&
                data.last_name.trim() &&
                data.email.trim(),
            ),
            role: Boolean(data.role && data.status),
        }),
        [data.first_name, data.last_name, data.email, data.role, data.status],
    );

    const [tab, setTab] = useTabbedForm(
        TABS,
        "identity",
        errorMap,
        processing,
        submittedOnce,
    );

    /* ---------------------------------------------------------------------- */
    /* Tab index + navigation                                                 */
    /* ---------------------------------------------------------------------- */

    const currentIndex = useMemo(
        () => TABS.findIndex((t) => t.key === tab),
        [tab],
    );
    const isFirst = currentIndex === 0;
    const isLast = currentIndex === TABS.length - 1;

    const goPrevious = useCallback(() => {
        if (!isFirst) setTab(TABS[currentIndex - 1].key);
    }, [isFirst, currentIndex, setTab]);

    const goNext = useCallback(() => {
        if (!isLast) setTab(TABS[currentIndex + 1].key);
    }, [isLast, currentIndex, setTab]);

    /* ---------------------------------------------------------------------- */
    /* Submit                                                                 */
    /* ---------------------------------------------------------------------- */

    const handleSubmit = useCallback(
        (event?: FormEvent<HTMLFormElement>) => {
            event?.preventDefault();
            submittedOnce.current = true;

            const submitter =
                event &&
                ((event.nativeEvent as SubmitEvent)
                    .submitter as HTMLButtonElement | null);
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

    const fullName = [data.first_name, data.middle_name, data.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();

    const SelectedRoleIcon = ROLE_ICONS[data.role as StaffRole] ?? UserRound;

    const roleLabel =
        roles.find((r) => r.value === data.role)?.label ?? data.role;

    const statusLabel =
        STATUS_OPTIONS.find((s) => s.value === data.status)?.label ??
        data.status;

    const genderOption =
        GENDER_OPTIONS.find((g) => g.value === data.gender) ?? null;

    /* ---------------------------------------------------------------------- */
    /* Aside inspector                                                        */
    /* ---------------------------------------------------------------------- */

    const inspectorAside = (
        <div className="space-y-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)]">
            <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Staff summary
                </span>
                <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                    {statusLabel}
                </Badge>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <ReviewRow
                    label="Staff member"
                    value={
                        fullName ? (
                            fullName
                        ) : (
                            <span className="text-muted-foreground">
                                New staff member
                            </span>
                        )
                    }
                />

                <ReviewRow
                    label="Role"
                    value={
                        <span className="inline-flex items-center gap-1.5">
                            <SelectedRoleIcon className="h-3.5 w-3.5 text-primary" />
                            <span>{roleLabel}</span>
                        </span>
                    }
                />
            </div>

            {!isEdit && (
                <div className="rounded-xl border border-border/60 bg-muted/35 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                    <p className="flex items-start gap-1.5">
                        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/70" />
                        <span>
                            A secure password will be generated automatically
                            and can be changed after first sign-in.
                        </span>
                    </p>
                </div>
            )}

            <Button
                asChild
                variant="ghost"
                size="sm"
                className="w-full justify-start rounded-xl text-xs text-muted-foreground hover:text-foreground"
            >
                <Link href={cancelHref}>
                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                    Back to staff
                </Link>
            </Button>
        </div>
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <TabbedForm
            tabs={TABS}
            active={tab}
            onSelect={setTab}
            errorMap={errorMap}
            completedMap={completedMap}
            aside={inspectorAside}
            onSubmit={handleSubmit}
            footer={
                <FormFooter
                    currentIndex={currentIndex}
                    totalTabs={TABS.length}
                    isFirst={isFirst}
                    isLast={isLast}
                    processing={processing}
                    submitLabel={
                        isEdit ? "Save changes" : "Create staff member"
                    }
                    processingLabel="Saving…"
                    submitIcon={isEdit ? undefined : UserPlus}
                    onPrevious={goPrevious}
                    onNext={goNext}
                    onSubmit={() => handleSubmit()}
                />
            }
        >
            {/* IDENTITY ------------------------------------------------ */}
            {tab === "identity" && (
                <>
                    <FormSection
                        icon={UserRound}
                        title="Personal details"
                        description="Basic identity of the staff member"
                        columns={3}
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
                                aria-invalid={Boolean(errors.first_name)}
                                className={cn(
                                    "w-full",
                                    errors.first_name && "border-destructive",
                                )}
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
                                aria-invalid={Boolean(errors.middle_name)}
                                className={cn(
                                    "w-full",
                                    errors.middle_name && "border-destructive",
                                )}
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
                                aria-invalid={Boolean(errors.last_name)}
                                className={cn(
                                    "w-full",
                                    errors.last_name && "border-destructive",
                                )}
                            />
                        </Field>

                        <div className="min-w-0 sm:col-span-2">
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
                                    aria-invalid={Boolean(errors.email)}
                                    className={cn(
                                        "w-full",
                                        errors.email && "border-destructive",
                                    )}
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
                                aria-invalid={Boolean(errors.phone)}
                                className={cn(
                                    "w-full",
                                    errors.phone && "border-destructive",
                                )}
                            />
                        </Field>
                    </FormSection>

                    <FormSection
                        icon={UserRound}
                        title="Demographics"
                        description="Optional personal information"
                        columns={2}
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
                        columns={2}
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
                                        "flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition-all",
                                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                                        selected
                                            ? "border-primary/50 bg-primary/[0.04] shadow-sm ring-1 ring-primary/20"
                                            : "border-border/80 bg-background hover:border-border hover:bg-muted/40",
                                    )}
                                >
                                    <div
                                        className={cn(
                                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                                            selected
                                                ? "border-primary/25 bg-primary text-primary-foreground shadow-sm"
                                                : "border-border/70 bg-muted/60 text-muted-foreground",
                                        )}
                                    >
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-foreground">
                                            {r.label}
                                        </p>
                                    </div>
                                    {selected && (
                                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                            <Check className="h-3.5 w-3.5" />
                                        </span>
                                    )}
                                </button>
                            );
                        })}

                        {errors.role && (
                            <p
                                role="alert"
                                className="col-span-full flex items-center gap-1.5 text-xs font-medium text-rose-600"
                            >
                                <Info className="h-3.5 w-3.5 shrink-0" />
                                {errors.role}
                            </p>
                        )}
                    </FormSection>

                    <FormSection
                        icon={BadgeCheck}
                        title="Account status"
                        description="Only active staff can sign in"
                        columns={2}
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
                    columns={3}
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
                            data.email ? (
                                <span className="break-all">{data.email}</span>
                            ) : (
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
                                <SelectedRoleIcon className="h-3.5 w-3.5 text-primary" />
                                {roleLabel}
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

                    <div className="col-span-full rounded-xl border border-dashed border-border/80 bg-muted/30 p-3.5 text-xs text-muted-foreground">
                        <p className="flex items-start gap-2">
                            <Info className="mt-0.5 h-4 w-4 shrink-0 text-foreground/70" />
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
