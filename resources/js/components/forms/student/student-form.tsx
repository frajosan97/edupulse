import { useForm } from "@inertiajs/react";
import {
    BadgeCheck,
    GraduationCap,
    Lock,
    MapPin,
    Save,
    School,
    UserRound,
    UserPlus,
    Users,
} from "lucide-react";
import { useCallback, useMemo, useRef, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
    FormFooter,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms";

import { useAppData } from "@/hooks/use-app-data";
import { index as studentsIndex } from "@/routes/students";

import type { Student, StudentFormOptions } from "@/types/student";

import { defaultsFrom, type StudentFormValues, type TabKey } from "./types";

import { IdentityTab } from "./tabs/identity-tab";
import { GuardiansTab } from "./tabs/guardians-tab";
import { LocationTab } from "./tabs/location-tab";
import { EnrolmentTab } from "./tabs/enrolment-tab";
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

    const { primaryDomain } = useAppData();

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
    /* Email auto-generation                                                  */
    /* ---------------------------------------------------------------------- */

    const emailSuffix = useMemo(
        () => (primaryDomain ? `@student.${primaryDomain}` : ""),
        [primaryDomain],
    );

    const lastAutoEmail = useRef<string>("");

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
                description: "Family & emergency contacts",
                icon: Users,
            },
            {
                key: "review",
                label: "Review",
                description: "Confirm before saving",
                icon: BadgeCheck,
            },
        ],
        [isSchool],
    );

    /* ---------------------------------------------------------------------- */
    /* Validation errors → per-tab flags                                      */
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
                "email",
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

    const [tab, setTab] = useTabbedForm(
        tabs,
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
                    if (intent === "create-another") {
                        lastAutoEmail.current = "";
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
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <TabbedForm
            tabs={tabs}
            active={tab}
            onSelect={setTab}
            errorMap={errorMap}
            onSubmit={handleSubmit}
            aside={
                <div className="mt-4 hidden rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground lg:block">
                    <p className="flex items-start gap-1.5">
                        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                            A temporary password is generated and emailed to the
                            student. They must set their own password at first
                            sign-in.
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
                                {tabs.findIndex((t) => t.key === tab) + 1}
                            </span>{" "}
                            of {tabs.length}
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
                              : "Create student"}
                    </Button>
                </FormFooter>
            }
        >
            {tab === "identity" && (
                <IdentityTab
                    {...shared}
                    emailSuffix={emailSuffix}
                    lastAutoEmail={lastAutoEmail}
                />
            )}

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
