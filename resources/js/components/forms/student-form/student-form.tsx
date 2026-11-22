// resources/js/components/forms/student-form/student-form.tsx
import { Head, useForm } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    Check,
    ChevronRight,
    GraduationCap,
    Hash,
    Info,
    Loader2,
    Lock,
    Save,
    User,
    UserPlus,
    Users,
    X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { cn } from "@/lib/utils";
import useAppData from "@/hooks/use-app-data";
import StudentController from "@/routes/students";
import type { GuardianFormRow } from "@/types/student";
import { DEFAULT_GENDERS, DEFAULT_STATUSES } from "../../../lib/student-form";

import { PersonalTab } from "./tabs/personal-tab";
import { AdmissionTab } from "./tabs/admission-tab";
import { PlacementTab } from "./tabs/placement-tab";
import { GuardiansTab } from "./tabs/guardians-tab";

import { TAB_ORDER, tabForErrorKey } from "./types";
import type {
    GenderValue,
    StudentFormData,
    StudentFormProps,
    StudentTab,
} from "./types";

/* -------------------------------------------------------------------------- */
/*                                  Constants                                 */
/* -------------------------------------------------------------------------- */

const TABS: {
    key: StudentTab;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
}[] = [
    {
        key: "personal",
        label: "Personal",
        description: "Name, contact & photo",
        icon: User,
    },
    {
        key: "admission",
        label: "Admission",
        description: "Numbers & dates",
        icon: Hash,
    },
    {
        key: "placement",
        label: "Placement",
        description: "Class, stream & pathway",
        icon: GraduationCap,
    },
    {
        key: "guardians",
        label: "Guardians",
        description: "Parents & primary contact",
        icon: Users,
    },
];

function todayISO(): string {
    return new Date().toISOString().slice(0, 10);
}

/* -------------------------------------------------------------------------- */
/*                                Tab nav                                     */
/* -------------------------------------------------------------------------- */

function TabNav({
    active,
    onSelect,
    errorMap,
}: {
    active: StudentTab;
    onSelect: (t: StudentTab) => void;
    errorMap: Record<StudentTab, boolean>;
}) {
    return (
        // ✅ FIX: w-full + min-w-0 so nav can't push the parent grid wider on mobile.
        //    overflow-x-auto is preserved but now contained.
        <nav
            aria-label="Form sections"
            className="flex w-full min-w-0 gap-1 overflow-x-auto overscroll-x-contain rounded-xl border bg-card p-1 scrollbar-thin lg:flex-col lg:gap-0.5 lg:overflow-visible lg:p-2"
        >
            {TABS.map((t, i) => {
                const isActive = active === t.key;
                const hasError = errorMap[t.key];
                const Icon = t.icon;
                return (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => onSelect(t.key)}
                        aria-current={isActive ? "step" : undefined}
                        className={cn(
                            // ✅ FIX: shrink-0 on mobile so buttons don't squash inside
                            //    the scroll container; lg:shrink back on desktop column.
                            "group relative flex shrink-0 min-w-fit items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors lg:w-full lg:shrink",
                            isActive
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                    >
                        <span
                            className={cn(
                                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                                isActive
                                    ? "border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground"
                                    : hasError
                                      ? "border-rose-300 bg-rose-50 text-rose-600 dark:bg-rose-900/20"
                                      : "border-muted bg-background text-muted-foreground group-hover:border-foreground/20",
                            )}
                        >
                            {hasError ? (
                                <Info className="h-3.5 w-3.5" />
                            ) : isActive ? (
                                <Check className="h-3.5 w-3.5" />
                            ) : (
                                i + 1
                            )}
                        </span>
                        <span className="hidden min-w-0 flex-col lg:flex">
                            <span className="truncate text-xs font-semibold">
                                {t.label}
                            </span>
                            <span
                                className={cn(
                                    "truncate text-[11px]",
                                    isActive
                                        ? "text-primary-foreground/70"
                                        : "text-muted-foreground/80",
                                )}
                            >
                                {t.description}
                            </span>
                        </span>
                        <span className="text-xs font-medium lg:hidden">
                            {t.label}
                        </span>
                        {!isActive && (
                            <ChevronRight className="ml-auto hidden h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 lg:block" />
                        )}
                        <Icon className="ml-auto h-4 w-4 shrink-0 opacity-60 lg:hidden" />
                    </button>
                );
            })}
        </nav>
    );
}

/* -------------------------------------------------------------------------- */
/*                                  Component                                 */
/* -------------------------------------------------------------------------- */

export function StudentForm({
    student,
    mode = student ? "edit" : "create",
    genders = DEFAULT_GENDERS,
    statuses = DEFAULT_STATUSES,
    classes,
    streams,
    curricula,
    pathways,
    guardianOptions = [],
}: StudentFormProps) {
    const isEdit = mode === "edit" && !!student;
    const { tenant, contacts } = useAppData();

    const primaryDomain = useMemo(() => {
        const fromTenant = (tenant as { domain?: string } | null)?.domain;
        if (fromTenant)
            return fromTenant.trim().toLowerCase().replace(/^@/, "");
        const fromEmail = contacts?.email?.split("@")[1];
        if (fromEmail) return fromEmail.trim().toLowerCase();
        return "school.ac.ke";
    }, [tenant, contacts]);

    const initialGuardians: GuardianFormRow[] =
        student?.parents?.map((p) => ({
            mode: "existing",
            user_id: String(p.id),
            first_name: "",
            last_name: "",
            email: "",
            phone: "",
            relationship_type: p.relationship_type ?? "guardian",
            is_primary: p.is_primary,
        })) ?? [];

    const {
        data,
        setData,
        post,
        put,
        processing,
        errors,
        reset,
        clearErrors,
        setError,
        setDefaults,
    } = useForm<StudentFormData>({
        first_name: student?.user?.first_name ?? "",
        other_name: student?.user?.other_name ?? "",
        last_name: student?.user?.last_name ?? "",
        email: student?.user?.email ?? "",
        phone: student?.user?.phone ?? "",
        gender: (student?.user?.gender as GenderValue) ?? "",
        status: (student?.user?.status as any) ?? "active",
        avatar: null,
        signature: null,
        admission_number: student?.admission_number ?? "",
        assessment_number: student?.assessment_number ?? "",
        date_of_birth: student?.date_of_birth ?? "",
        admission_date: student?.admission_date ?? todayISO(),
        curriculum_id: student?.curriculum_id
            ? String(student.curriculum_id)
            : "",
        pathway_id: student?.pathway_id ? String(student.pathway_id) : "",
        class_id: student?.class_id ? String(student.class_id) : "",
        class_stream_id: student?.class_stream_id
            ? String(student.class_stream_id)
            : "",
        kcpe_marks:
            student?.kcpe_marks != null ? String(student.kcpe_marks) : "",
        points: student?.points != null ? String(student.points) : "",
        guardians: initialGuardians,
    });

    const [submitting, setSubmitting] = useState(false);
    const [activeTab, setActiveTab] = useState<StudentTab>("personal");
    const busy = processing || submitting;

    /* -------------------- Generated email -------------------- */
    const generatedEmail = useMemo(() => {
        const local = (data.admission_number ?? "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9._-]/g, "");
        return local ? `${local}@${primaryDomain}` : "";
    }, [data.admission_number, primaryDomain]);

    useEffect(() => {
        if (data.email !== generatedEmail) setData("email", generatedEmail);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [generatedEmail]);

    /* -------------------- Guardian handlers -------------------- */
    const addGuardian = () => {
        setData("guardians", [
            ...data.guardians,
            {
                mode: "existing",
                user_id: "",
                first_name: "",
                last_name: "",
                email: "",
                phone: "",
                relationship_type: "guardian",
                is_primary: data.guardians.length === 0,
            },
        ]);
    };
    const updateGuardian = (index: number, patch: Partial<GuardianFormRow>) => {
        const next = data.guardians.map((g, i) =>
            i === index ? { ...g, ...patch } : g,
        );
        if (patch.is_primary === true)
            next.forEach((g, i) => {
                if (i !== index) g.is_primary = false;
            });
        setData("guardians", next);
    };
    const removeGuardian = (index: number) => {
        const next = data.guardians.filter((_, i) => i !== index);
        if (!next.some((g) => g.is_primary) && next.length > 0)
            next[0].is_primary = true;
        setData("guardians", next);
    };

    /* -------------------- Error → tab mapping -------------------- */
    const errorMap = useMemo<Record<StudentTab, boolean>>(() => {
        const keys = Object.keys(errors as Record<string, unknown>);
        const has = (fields: string[]) => fields.some((f) => keys.includes(f));
        return {
            personal: has([
                "first_name",
                "other_name",
                "last_name",
                "email",
                "phone",
                "gender",
                "status",
                "avatar",
                "signature",
                "date_of_birth",
            ]),
            admission: has([
                "admission_number",
                "assessment_number",
                "admission_date",
                "kcpe_marks",
                "points",
            ]),
            placement: has([
                "curriculum_id",
                "pathway_id",
                "class_id",
                "class_stream_id",
            ]),
            guardians: keys.some((k) => k.startsWith("guardians")),
        };
    }, [errors]);

    const submittedOnce = useRef(false);
    useEffect(() => {
        if (!submittedOnce.current || processing) return;
        const firstErrorTab = TAB_ORDER.find((t) => errorMap[t]);
        if (firstErrorTab) setActiveTab(firstErrorTab);
    }, [errorMap, processing]);

    /* -------------------- Submit -------------------- */
    const submit = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault();
            submittedOnce.current = true;
            setSubmitting(true);
            const options = {
                preserveScroll: true,
                onSuccess: () => {
                    setSubmitting(false);
                    reset();
                    setDefaults();
                    setData("admission_date", todayISO());
                },
                onError: (errs: Record<string, string>) => {
                    setSubmitting(false);
                    clearErrors();
                    setError(errs);
                },
                onFinish: () => setSubmitting(false),
            };
            if (isEdit && student)
                put(StudentController.update.url(student.id), options);
            else post(StudentController.store.url(), options);
        },
        [
            isEdit,
            student,
            put,
            post,
            reset,
            setDefaults,
            setData,
            setError,
            clearErrors,
        ],
    );

    const cancel = useCallback(() => {
        reset();
        clearErrors();
        window.location.href = StudentController.index.url();
    }, [reset, clearErrors]);

    /* -------------------- Shared tab props -------------------- */
    const tabProps = {
        data,
        setData,
        errors: errors as Record<string, string>,
        busy,
        generatedEmail,
        primaryDomain,
    };

    /* -------------------- Render -------------------- */
    return (
        <>
            <Head
                title={
                    isEdit
                        ? `Edit ${student?.user?.name ?? "Student"}`
                        : "Add Student"
                }
            />

            {/* ✅ FIX: min-w-0 + overflow-x-clip prevent any child from causing page-level
                     horizontal scroll on mobile. */}
            <div className="mx-auto w-full min-w-0 max-w-6xl space-y-5 overflow-x-clip p-4 md:p-6">
                <PageHeader
                    title={isEdit ? "Edit Student" : "Add Student"}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                            {isEdit ? (
                                <User className="h-6 w-6" />
                            ) : (
                                <UserPlus className="h-6 w-6" />
                            )}
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            {isEdit
                                ? `Updating ${student?.user?.name ?? "student"}. Changes take effect immediately.`
                                : "Add a new student to your school."}
                        </p>
                    }
                    backHref={StudentController.index.url()}
                />

                <form
                    onSubmit={submit}
                    // ✅ FIX: min-w-0 on grid so 1fr column can shrink below content size on mobile.
                    className="grid min-w-0 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]"
                >
                    {/* ✅ FIX: min-w-0 on aside so the horizontal nav can scroll
                             without stretching the grid column. */}
                    <aside className="min-w-0 lg:sticky lg:top-4 lg:self-start">
                        <TabNav
                            active={activeTab}
                            onSelect={setActiveTab}
                            errorMap={errorMap}
                        />
                        <div className="mt-4 hidden rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground lg:block">
                            <p className="flex items-start gap-1.5">
                                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span>
                                    Required fields are marked with a red dot.
                                    Save to validate all sections.
                                </span>
                            </p>
                        </div>
                    </aside>

                    <div className="flex min-w-0 flex-col gap-4">
                        {/* Global error banner */}
                        {Object.keys(errors).length > 0 && (
                            <div
                                role="alert"
                                className="flex min-w-0 items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300"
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
                                    {/* ✅ FIX: break long field keys so they don't overflow the banner. */}
                                    <ul className="mt-1 list-disc break-words pl-5">
                                        {Object.entries(errors).map(
                                            ([field, msg]) => (
                                                <li
                                                    key={field}
                                                    className="break-words"
                                                >
                                                    <span className="font-mono text-xs">
                                                        {field}
                                                    </span>
                                                    : {msg as string}
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {/* ✅ FIX: Card gets min-w-0 so inner grids can shrink. */}
                        <Card className="min-w-0 shadow-sm">
                            <CardContent className="min-w-0 p-4 sm:p-5">
                                {activeTab === "personal" && (
                                    <PersonalTab
                                        {...tabProps}
                                        genders={genders}
                                        statuses={statuses}
                                    />
                                )}
                                {activeTab === "admission" && (
                                    <AdmissionTab {...tabProps} />
                                )}
                                {activeTab === "placement" && (
                                    <PlacementTab
                                        {...tabProps}
                                        classes={classes}
                                        streams={streams}
                                        curricula={curricula}
                                        pathways={pathways}
                                    />
                                )}
                                {activeTab === "guardians" && (
                                    <GuardiansTab
                                        {...tabProps}
                                        guardianOptions={guardianOptions}
                                        onAdd={addGuardian}
                                        onChange={updateGuardian}
                                        onRemove={removeGuardian}
                                    />
                                )}
                            </CardContent>
                        </Card>

                        {/* ✅ FIX: Sticky footer no longer uses negative margins.
                                 It's a normal rounded bar inside the column, so it can't
                                 bleed past the page padding. Buttons wrap on tiny screens. */}
                        <div className="sticky bottom-0 z-10 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background/95 px-3 py-2.5 backdrop-blur sm:px-4 sm:py-3">
                            <p className="hidden text-xs text-muted-foreground sm:block">
                                Section{" "}
                                <span className="font-medium text-foreground">
                                    {TABS.findIndex(
                                        (t) => t.key === activeTab,
                                    ) + 1}
                                </span>{" "}
                                of {TABS.length}
                            </p>
                            <div className="ml-auto flex flex-1 items-center justify-end gap-2 sm:flex-none">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={cancel}
                                    disabled={busy}
                                >
                                    <X className="mr-2 h-4 w-4" /> Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={busy}
                                    className="min-w-[130px] flex-shrink-0"
                                >
                                    {busy ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                                            Saving…
                                        </>
                                    ) : (
                                        <>
                                            <Save className="mr-2 h-4 w-4" />{" "}
                                            {isEdit
                                                ? "Save changes"
                                                : "Create student"}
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
