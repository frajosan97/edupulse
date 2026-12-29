import { Link, useForm } from "@inertiajs/react";
import {
    ArrowLeft,
    BadgeCheck,
    GraduationCap,
    Lock,
    MapPin,
    School,
    UserPlus,
    UserRound,
    Users,
} from "lucide-react";
import { useCallback, useMemo, useRef, type FormEvent } from "react";

import {
    FormFooter,
    ReviewRow,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms/components";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { index as studentsIndex } from "@/routes/students";

import type { Student, StudentFormOptions } from "@/types/student";

import {
    defaultsFrom,
    type StudentFormValues,
    type TabKey,
} from "@/types/student-form";

import { EnrolmentTab } from "./tabs/enrolment-tab";
import { GuardiansTab } from "./tabs/guardians-tab";
import { IdentityTab } from "./tabs/identity-tab";
import { LocationTab } from "./tabs/location-tab";
import { ReviewTab } from "./tabs/review-tab";

/* -------------------------------------------------------------------------- */
/* Props                                                                      */
/* -------------------------------------------------------------------------- */

export interface StudentFormProps {
    mode: "create" | "edit";
    student?: Student;
    options: StudentFormOptions;
    submitUrl: string;
    cancelUrl?: string;
    method?: "post" | "put" | "patch";
}

/* -------------------------------------------------------------------------- */
/* Form                                                                       */
/* -------------------------------------------------------------------------- */

export function StudentForm({
    mode,
    student,
    options,
    submitUrl,
    cancelUrl,
    method,
}: StudentFormProps) {
    const isEdit = mode === "edit";
    const isSchool = options.is_school_level;

    const { data, setData, post, put, patch, processing, errors, reset } =
        useForm<StudentFormValues>(defaultsFrom(student));

    const submittedOnce = useRef(false);
    const resolvedMethod = method ?? (isEdit ? "put" : "post");
    const cancelHref = cancelUrl ?? studentsIndex().url;

    /* ---------------------------------------------------------------------- */
    /* Helpers exposed to child tabs                                          */
    /* ---------------------------------------------------------------------- */

    const setField = useCallback(
        <K extends keyof StudentFormValues>(
            field: K,
            value: StudentFormValues[K],
        ) => {
            setData(field, value as Parameters<typeof setData<K>>[1]);
        },
        [setData],
    );

    const patchFields = useCallback(
        (
            patch:
                | Partial<StudentFormValues>
                | ((prev: StudentFormValues) => Partial<StudentFormValues>),
        ) => {
            setData((prev) => {
                const delta = typeof patch === "function" ? patch(prev) : patch;
                return { ...prev, ...delta };
            });
        },
        [setData],
    );

    /* ---------------------------------------------------------------------- */
    /* Derived                                                                */
    /* ---------------------------------------------------------------------- */

    const guardianCount = Array.isArray(data.guardians)
        ? data.guardians.length
        : 0;

    const fullName = [data.first_name, data.middle_name, data.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();

    /* ---------------------------------------------------------------------- */
    /* Tabs                                                                   */
    /* ---------------------------------------------------------------------- */

    const tabs = useMemo<FormTab<TabKey>[]>(
        () => [
            {
                key: "identity",
                label: "Identity",
                description: "Name, contact & status",
                icon: UserRound,
            },
            {
                key: "enrolment",
                label: isSchool ? "Class enrolment" : "Programme enrolment",
                description: isSchool
                    ? "Class, stream & year"
                    : "Programme, course & year",
                icon: isSchool ? School : GraduationCap,
            },
            {
                key: "location",
                label: "Location",
                description: "County, constituency, ward",
                icon: MapPin,
            },
            {
                key: "guardians",
                label: "Parents / Guardians",
                description: `${guardianCount} contact${guardianCount === 1 ? "" : "s"}`,
                icon: Users,
            },
            {
                key: "review",
                label: "Review",
                description: "Confirm before saving",
                icon: BadgeCheck,
            },
        ],
        [isSchool, guardianCount],
    );

    /* ---------------------------------------------------------------------- */
    /* Validation errors & completion → per-tab flags                         */
    /* ---------------------------------------------------------------------- */

    const errorMap = useMemo<Partial<Record<TabKey, boolean>>>(() => {
        const keys = Object.keys(errors as Record<string, unknown>);

        const has = (fields: string[]) =>
            fields.some((field) => keys.includes(field));

        return {
            identity: has([
                "first_name",
                "middle_name",
                "last_name",
                "phone",
                "gender",
                "admission_number",
                "admission_date",
                "date_of_birth",
                "nationality",
                "citizenship",
                "residential_address",
                "student_status",
            ]),

            enrolment: has([
                "academic_year_id",
                "curriculum_id",
                "pathway_id",
                "class_id",
                "class_stream_id",
                "programme_id",
                "course_id",
            ]),

            location: has([
                "county_id",
                "constituency_id",
                "ward_id",
                "location_id",
            ]),

            guardians: keys.some(
                (key) => key === "guardians" || key.startsWith("guardians."),
            ),

            review: false,
        };
    }, [errors]);

    const completedMap = useMemo<Partial<Record<TabKey, boolean>>>(
        () => ({
            identity: Boolean(
                data.first_name?.trim() && data.last_name?.trim(),
            ),
            enrolment: Boolean(
                data.academic_year_id &&
                (isSchool ? data.class_id : data.programme_id),
            ),
            location: Boolean(data.county_id || data.county_label),
            guardians: guardianCount > 0,
        }),
        [
            data.first_name,
            data.last_name,
            data.academic_year_id,
            data.class_id,
            data.programme_id,
            data.county_id,
            data.county_label,
            isSchool,
            guardianCount,
        ],
    );

    const [tab, setTab] = useTabbedForm(
        tabs,
        "identity",
        errorMap,
        processing,
        submittedOnce,
    );

    /* ---------------------------------------------------------------------- */
    /* Tab index + navigation                                                 */
    /* ---------------------------------------------------------------------- */

    const currentIndex = useMemo(
        () => tabs.findIndex((t) => t.key === tab),
        [tabs, tab],
    );
    const isFirst = currentIndex === 0;
    const isLast = currentIndex === tabs.length - 1;

    const goPrevious = useCallback(() => {
        if (!isFirst) setTab(tabs[currentIndex - 1].key);
    }, [isFirst, currentIndex, tabs, setTab]);

    const goNext = useCallback(() => {
        if (!isLast) setTab(tabs[currentIndex + 1].key);
    }, [isLast, currentIndex, tabs, setTab]);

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
                    if (intent === "create-another") {
                        reset();
                    }
                },
            };

            if (resolvedMethod === "post") post(submitUrl, opts);
            else if (resolvedMethod === "patch") patch(submitUrl, opts);
            else put(submitUrl, opts);
        },
        [resolvedMethod, submitUrl, post, put, patch, reset],
    );

    /* ---------------------------------------------------------------------- */
    /* Shared tab props                                                       */
    /* ---------------------------------------------------------------------- */

    const shared = {
        data,
        errors: errors as Record<string, string | undefined>,
        options,
        setData: setField,
        patch: patchFields,
    };

    /* ---------------------------------------------------------------------- */
    /* Live Inspector Summary (aside)                                         */
    /* ---------------------------------------------------------------------- */

    const inspectorAside = (
        <div className="space-y-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)]">
            <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Student summary
                </span>
                <Badge
                    variant="outline"
                    className="h-5 px-1.5 text-[10px] capitalize"
                >
                    {data.student_status || "active"}
                </Badge>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <ReviewRow
                    label="Student"
                    value={
                        fullName || (
                            <span className="text-muted-foreground">
                                New student
                            </span>
                        )
                    }
                />

                <ReviewRow
                    label="Admission #"
                    value={
                        data.admission_number?.trim() ? (
                            <span className="font-mono text-xs">
                                {data.admission_number}
                            </span>
                        ) : (
                            <span className="text-muted-foreground">
                                Auto / Pending
                            </span>
                        )
                    }
                />

                <ReviewRow
                    label="Guardians"
                    value={
                        <span className="tabular-nums">
                            {guardianCount} contact
                            {guardianCount === 1 ? "" : "s"}
                        </span>
                    }
                />
            </div>

            {!isEdit && (
                <div className="rounded-xl border border-border/60 bg-muted/35 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                    <p className="flex items-start gap-1.5">
                        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/70" />
                        <span>
                            A temporary password is generated and emailed to the
                            student at their system-generated address. They must
                            set their own password at first sign-in.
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
                    Back to students
                </Link>
            </Button>
        </div>
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <TabbedForm
            tabs={tabs}
            active={tab}
            onSelect={setTab}
            errorMap={errorMap}
            completedMap={completedMap}
            aside={inspectorAside}
            onSubmit={handleSubmit}
            footer={
                <FormFooter
                    currentIndex={currentIndex}
                    totalTabs={tabs.length}
                    isFirst={isFirst}
                    isLast={isLast}
                    processing={processing}
                    submitLabel={isEdit ? "Save changes" : "Create student"}
                    processingLabel="Saving…"
                    submitIcon={isEdit ? undefined : UserPlus}
                    onPrevious={goPrevious}
                    onNext={goNext}
                    onSubmit={() => handleSubmit()}
                />
            }
        >
            {tab === "identity" && <IdentityTab {...shared} />}

            {tab === "enrolment" && <EnrolmentTab {...shared} />}

            {tab === "location" && <LocationTab {...shared} />}

            {tab === "guardians" && <GuardiansTab {...shared} />}

            {tab === "review" && (
                <ReviewTab
                    {...shared}
                    isEdit={isEdit}
                    countyLabel={data.county_label}
                    constituencyLabel={data.constituency_label}
                    wardLabel={data.ward_label}
                    locationLabel={data.location_label}
                />
            )}
        </TabbedForm>
    );
}
