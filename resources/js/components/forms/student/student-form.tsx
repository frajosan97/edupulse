import { useForm } from "@inertiajs/react";
import {
    BadgeCheck,
    Calendar,
    GraduationCap,
    Info,
    Lock,
    Save,
    School,
    UserRound,
    UserPlus,
    Users,
    Plus,
    Trash2,
    Star,
    Phone,
    Mail,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, type FormEvent } from "react";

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

import { useAppData } from "@/hooks/use-app-data";
import { index as studentsIndex } from "@/routes/students";

import type {
    Gender,
    Student,
    StudentFormOptions,
    StudentStatus,
} from "@/types/student";

/* -------------------------------------------------------------------------- */
/* Required label                                                             */
/* -------------------------------------------------------------------------- */

function reqLabel(text: string) {
    return (
        <>
            {text} <span className="text-destructive">*</span>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface GuardianFormValues {
    id?: number;
    first_name: string;
    middle_name: string;
    last_name: string;
    relationship: string;
    phone: string;
    alternative_phone: string;
    email: string;
    occupation: string;
    residential_address: string;
    is_primary_contact: boolean;
    is_emergency_contact: boolean;
    can_collect: boolean;
}

export interface StudentFormValues {
    first_name: string;
    middle_name: string;
    last_name: string;
    email: string;
    phone: string;
    gender: "" | Gender;

    admission_number: string;
    admission_date: string;
    date_of_birth: string;
    nationality: string;
    citizenship: string;
    residential_address: string;
    student_status: StudentStatus;

    academic_year_id: number | null;
    class_id: number | null;
    class_stream_id: number | null;

    programme_id: number | null;
    course_id: number | null;

    guardians: GuardianFormValues[];
}

export interface StudentFormProps {
    mode: "create" | "edit";
    student?: Student;
    options: StudentFormOptions;
    submitUrl: string;
    cancelUrl?: string;
    method?: "post" | "put" | "patch";
}

type TabKey = "identity" | "guardians" | "enrolment" | "review";

type StudentWithGuardians = Student & {
    guardians?: GuardianFormValues[];
};

/* -------------------------------------------------------------------------- */
/* Guardian relationships                                                     */
/* -------------------------------------------------------------------------- */

const RELATIONSHIP_OPTIONS: RSOption<string>[] = [
    { value: "father", label: "Father" },
    { value: "mother", label: "Mother" },
    { value: "guardian", label: "Legal guardian" },
    { value: "stepfather", label: "Stepfather" },
    { value: "stepmother", label: "Stepmother" },
    { value: "grandfather", label: "Grandfather" },
    { value: "grandmother", label: "Grandmother" },
    { value: "uncle", label: "Uncle" },
    { value: "aunt", label: "Aunt" },
    { value: "sibling", label: "Sibling" },
    { value: "other", label: "Other" },
];

/* -------------------------------------------------------------------------- */
/* Defaults                                                                   */
/* -------------------------------------------------------------------------- */

const createEmptyGuardian = (): GuardianFormValues => ({
    first_name: "",
    middle_name: "",
    last_name: "",
    relationship: "",
    phone: "",
    alternative_phone: "",
    email: "",
    occupation: "",
    residential_address: "",
    is_primary_contact: false,
    is_emergency_contact: false,
    can_collect: false,
});

const DEFAULT_VALUES: StudentFormValues = {
    first_name: "",
    middle_name: "",
    last_name: "",
    email: "",
    phone: "",
    gender: "",

    admission_number: "",
    admission_date: "",
    date_of_birth: "",
    nationality: "",
    citizenship: "",
    residential_address: "",
    student_status: "active",

    academic_year_id: null,
    class_id: null,
    class_stream_id: null,

    programme_id: null,
    course_id: null,

    guardians: [],
};

function defaultsFrom(student?: Student): StudentFormValues {
    if (!student) {
        return {
            ...DEFAULT_VALUES,
            guardians: [],
        };
    }

    const existingGuardians = (student as StudentWithGuardians).guardians ?? [];

    return {
        first_name: student.first_name ?? "",
        middle_name: student.middle_name ?? "",
        last_name: student.last_name ?? "",
        email: student.email ?? "",
        phone: student.phone ?? "",
        gender: (student.gender ?? "") as "" | Gender,

        admission_number: student.admission_number ?? "",
        admission_date: student.admission_date ?? "",
        date_of_birth: student.date_of_birth ?? "",
        nationality: student.nationality ?? "",
        citizenship: student.citizenship ?? "",
        residential_address: student.residential_address ?? "",
        student_status: student.student_status ?? "active",

        academic_year_id: student.class_enrolment?.academic_year_id ?? null,
        class_id: student.class_enrolment?.class_id ?? null,
        class_stream_id: student.class_enrolment?.class_stream_id ?? null,

        programme_id: student.programme_enrolment?.programme_id ?? null,
        course_id: student.programme_enrolment?.course_id ?? null,

        guardians: existingGuardians.map((guardian) => ({
            ...createEmptyGuardian(),
            ...guardian,
        })),
    };
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function emailLocalPart(admissionNumber: string): string {
    return admissionNumber
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
}

function guardianFullName(guardian: GuardianFormValues) {
    return [guardian.first_name, guardian.middle_name, guardian.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();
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
    const isTertiary = options.is_tertiary_level;

    const { primaryDomain } = useAppData();

    const { data, setData, post, put, patch, processing, errors, reset } =
        useForm<StudentFormValues>(defaultsFrom(student));

    const submittedOnce = useRef(false);
    const resolvedMethod = method ?? (isEdit ? "put" : "post");
    const cancelHref = cancelUrl ?? studentsIndex().url;

    /* ---------------------------------------------------------------------- */
    /* Auto-generated student email                                           */
    /* ---------------------------------------------------------------------- */

    const emailSuffix = useMemo(
        () => (primaryDomain ? `@student.${primaryDomain}` : ""),
        [primaryDomain],
    );

    const lastAutoEmail = useRef<string>("");

    useEffect(() => {
        if (!emailSuffix) return;

        const localPart = emailLocalPart(data.admission_number);
        if (!localPart) return;

        const autoEmail = `${localPart}${emailSuffix}`;

        if (lastAutoEmail.current === autoEmail) return;

        const current = data.email.trim();

        const shouldOverwrite =
            current === "" || current === lastAutoEmail.current;

        if (!shouldOverwrite) return;

        lastAutoEmail.current = autoEmail;
        setData("email", autoEmail);
    }, [data.admission_number, data.email, emailSuffix, setData]);

    /* ---------------------------------------------------------------------- */
    /* Guardian management                                                    */
    /* ---------------------------------------------------------------------- */

    const addGuardian = useCallback(() => {
        setData("guardians", [...data.guardians, createEmptyGuardian()]);
    }, [data.guardians, setData]);

    const removeGuardian = useCallback(
        (index: number) => {
            setData(
                "guardians",
                data.guardians.filter((_, i) => i !== index),
            );
        },
        [data.guardians, setData],
    );

    const updateGuardian = useCallback(
        <K extends keyof GuardianFormValues>(
            index: number,
            field: K,
            value: GuardianFormValues[K],
        ) => {
            setData(
                "guardians",
                data.guardians.map((guardian, i) =>
                    i === index ? { ...guardian, [field]: value } : guardian,
                ),
            );
        },
        [data.guardians, setData],
    );

    const setPrimaryGuardian = useCallback(
        (index: number) => {
            setData(
                "guardians",
                data.guardians.map((guardian, i) => ({
                    ...guardian,
                    is_primary_contact: i === index,
                })),
            );
        },
        [data.guardians, setData],
    );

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
                key: "guardians",
                label: "Parents / Guardians",
                description: "Family & emergency contacts",
                icon: Users,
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
                key: "review",
                label: "Review",
                description: "Confirm before saving",
                icon: BadgeCheck,
            },
        ],
        [isSchool],
    );

    /* ---------------------------------------------------------------------- */
    /* Validation errors                                                      */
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

            guardians: keys.some(
                (key) => key === "guardians" || key.startsWith("guardians."),
            ),

            enrolment: has([
                "class_id",
                "class_stream_id",
                "academic_year_id",
                "programme_id",
                "course_id",
            ]),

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

    const guardianErrors = errors as Record<string, string | undefined>;

    const getGuardianError = (index: number, field: keyof GuardianFormValues) =>
        guardianErrors[`guardians.${index}.${field}`];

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
    /* Select options                                                         */
    /* ---------------------------------------------------------------------- */

    const genderOption =
        options.genders.find((g) => g.value === data.gender) ?? null;

    const statusOption =
        options.statuses.find((s) => s.value === data.student_status) ?? null;

    const classOption =
        options.classes.find((c) => c.value === data.class_id) ?? null;

    const streamOption =
        options.streams.find((s) => s.value === data.class_stream_id) ?? null;

    const yearOption =
        options.academic_years.find((y) => y.value === data.academic_year_id) ??
        null;

    const programmeOption =
        options.programmes.find((p) => p.value === data.programme_id) ?? null;

    const courseOption =
        options.courses.find((c) => c.value === data.course_id) ?? null;

    /* ---------------------------------------------------------------------- */
    /* Derived                                                                */
    /* ---------------------------------------------------------------------- */

    const fullName = [data.first_name, data.middle_name, data.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();

    const primaryGuardian = data.guardians.find(
        (guardian) => guardian.is_primary_contact,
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
            {/* ============================================================= */}
            {/* IDENTITY                                                      */}
            {/* ============================================================= */}

            {tab === "identity" && (
                <>
                    <FormSection
                        icon={UserRound}
                        title="Personal details"
                        description="The student's identity"
                    >
                        <Field
                            label={reqLabel("First name")}
                            error={errors.first_name}
                        >
                            <Input
                                id="first_name"
                                value={data.first_name}
                                onChange={(e) =>
                                    setData("first_name", e.target.value)
                                }
                                placeholder="Amina"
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
                                placeholder="W."
                                autoComplete="additional-name"
                            />
                        </Field>

                        <Field
                            label={reqLabel("Last name")}
                            error={errors.last_name}
                        >
                            <Input
                                id="last_name"
                                value={data.last_name}
                                onChange={(e) =>
                                    setData("last_name", e.target.value)
                                }
                                placeholder="Otieno"
                                autoComplete="family-name"
                                required
                            />
                        </Field>

                        <Field
                            label={reqLabel("Admission number")}
                            error={errors.admission_number}
                            hint="Used to auto-generate the student email."
                        >
                            <Input
                                id="admission_number"
                                value={data.admission_number}
                                onChange={(e) =>
                                    setData("admission_number", e.target.value)
                                }
                                placeholder="ADM-2025-001"
                                required
                            />
                        </Field>

                        <div className="sm:col-span-2">
                            <Field
                                label={reqLabel("Email")}
                                error={errors.email}
                                hint={
                                    emailSuffix
                                        ? `Auto-generated from the admission number. Ends with ${emailSuffix}.`
                                        : undefined
                                }
                            >
                                <Input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => {
                                        lastAutoEmail.current = "";
                                        setData("email", e.target.value);
                                    }}
                                    placeholder={
                                        emailSuffix
                                            ? `adm-2025-001${emailSuffix}`
                                            : "student@school.edu"
                                    }
                                    autoComplete="email"
                                    required
                                />
                            </Field>
                        </div>

                        <Field label="Phone" error={errors.phone}>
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

                        <Field label="Gender" error={errors.gender}>
                            <FormSelect<RSOption<Gender>>
                                id="gender"
                                usePortal
                                isSearchable={false}
                                options={options.genders}
                                value={genderOption}
                                onChange={(option) => {
                                    const value = selectValue(option);
                                    if (value != null) setData("gender", value);
                                }}
                            />
                        </Field>
                    </FormSection>

                    <FormSection
                        icon={Info}
                        title="Profile"
                        description="Enrolment dates & demographic details"
                    >
                        <Field
                            label="Date of birth"
                            error={errors.date_of_birth}
                        >
                            <Input
                                id="date_of_birth"
                                type="date"
                                value={data.date_of_birth}
                                onChange={(e) =>
                                    setData("date_of_birth", e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Admission date"
                            error={errors.admission_date}
                        >
                            <Input
                                id="admission_date"
                                type="date"
                                value={data.admission_date}
                                onChange={(e) =>
                                    setData("admission_date", e.target.value)
                                }
                            />
                        </Field>

                        <Field label="Nationality" error={errors.nationality}>
                            <Input
                                id="nationality"
                                value={data.nationality}
                                onChange={(e) =>
                                    setData("nationality", e.target.value)
                                }
                                placeholder="Kenyan"
                            />
                        </Field>

                        <Field label="Citizenship" error={errors.citizenship}>
                            <Input
                                id="citizenship"
                                value={data.citizenship}
                                onChange={(e) =>
                                    setData("citizenship", e.target.value)
                                }
                            />
                        </Field>

                        <div className="sm:col-span-2">
                            <Field
                                label="Residential address"
                                error={errors.residential_address}
                            >
                                <Input
                                    id="residential_address"
                                    value={data.residential_address}
                                    onChange={(e) =>
                                        setData(
                                            "residential_address",
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>

                        <Field
                            label={reqLabel("Student status")}
                            error={errors.student_status}
                        >
                            <FormSelect<RSOption<StudentStatus>>
                                id="student_status"
                                usePortal
                                isSearchable={false}
                                options={options.statuses}
                                value={statusOption}
                                onChange={(option) => {
                                    const value = selectValue(option);
                                    if (value != null)
                                        setData("student_status", value);
                                }}
                            />
                        </Field>
                    </FormSection>
                </>
            )}

            {/* ============================================================= */}
            {/* PARENTS / GUARDIANS                                            */}
            {/* ============================================================= */}

            {tab === "guardians" && (
                <>
                    <FormSection
                        icon={Users}
                        title="Parents & guardians"
                        description="Add the people responsible for this student. A student can have multiple parents or guardians."
                    >
                        <div className="col-span-full flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
                            <div>
                                <p className="text-sm font-medium">
                                    {data.guardians.length}{" "}
                                    {data.guardians.length === 1
                                        ? "guardian"
                                        : "guardians"}{" "}
                                    added
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    At least one guardian is recommended.
                                </p>
                            </div>

                            <Button
                                type="button"
                                size="sm"
                                onClick={addGuardian}
                                variant="outline"
                            >
                                <Plus className="mr-2 h-4 w-4" />
                                Add guardian
                            </Button>
                        </div>

                        {data.guardians.length === 0 && (
                            <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center">
                                <Users className="mb-3 h-9 w-9 text-muted-foreground" />

                                <p className="text-sm font-medium">
                                    No parents or guardians added
                                </p>

                                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                                    Add a parent or guardian to keep emergency
                                    contacts and family information on the
                                    student's record.
                                </p>

                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="mt-4"
                                    onClick={addGuardian}
                                >
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add first guardian
                                </Button>
                            </div>
                        )}

                        {data.guardians.map((guardian, index) => {
                            const relationshipOption =
                                RELATIONSHIP_OPTIONS.find(
                                    (option) =>
                                        option.value === guardian.relationship,
                                ) ?? null;

                            return (
                                <div
                                    key={guardian.id ?? `guardian-${index}`}
                                    className="col-span-full space-y-5 rounded-xl border bg-card p-4"
                                >
                                    {/* Guardian heading */}

                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                                <UserRound className="h-5 w-5" />
                                            </div>

                                            <div>
                                                <p className="text-sm font-semibold">
                                                    Guardian {index + 1}
                                                </p>

                                                <p className="text-xs text-muted-foreground">
                                                    {guardianFullName(
                                                        guardian,
                                                    ) || "New guardian"}
                                                </p>
                                            </div>
                                        </div>

                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="ghost"
                                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                            onClick={() =>
                                                removeGuardian(index)
                                            }
                                            aria-label={`Remove guardian ${index + 1}`}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>

                                    {/* Personal information */}

                                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        <Field
                                            label={reqLabel("First name")}
                                            error={getGuardianError(
                                                index,
                                                "first_name",
                                            )}
                                        >
                                            <Input
                                                value={guardian.first_name}
                                                onChange={(e) =>
                                                    updateGuardian(
                                                        index,
                                                        "first_name",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="John"
                                                required
                                            />
                                        </Field>

                                        <Field
                                            label="Middle name"
                                            error={getGuardianError(
                                                index,
                                                "middle_name",
                                            )}
                                        >
                                            <Input
                                                value={guardian.middle_name}
                                                onChange={(e) =>
                                                    updateGuardian(
                                                        index,
                                                        "middle_name",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Optional"
                                            />
                                        </Field>

                                        <Field
                                            label={reqLabel("Last name")}
                                            error={getGuardianError(
                                                index,
                                                "last_name",
                                            )}
                                        >
                                            <Input
                                                value={guardian.last_name}
                                                onChange={(e) =>
                                                    updateGuardian(
                                                        index,
                                                        "last_name",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Doe"
                                                required
                                            />
                                        </Field>

                                        <Field
                                            label={reqLabel("Relationship")}
                                            error={getGuardianError(
                                                index,
                                                "relationship",
                                            )}
                                        >
                                            <FormSelect<RSOption<string>>
                                                usePortal
                                                isSearchable
                                                options={RELATIONSHIP_OPTIONS}
                                                value={relationshipOption}
                                                onChange={(option) => {
                                                    const value =
                                                        selectValue(option);

                                                    updateGuardian(
                                                        index,
                                                        "relationship",
                                                        value ?? "",
                                                    );
                                                }}
                                            />
                                        </Field>

                                        <Field
                                            label={reqLabel("Phone")}
                                            error={getGuardianError(
                                                index,
                                                "phone",
                                            )}
                                        >
                                            <Input
                                                type="tel"
                                                value={guardian.phone}
                                                onChange={(e) =>
                                                    updateGuardian(
                                                        index,
                                                        "phone",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="+254 700 000 000"
                                                required
                                            />
                                        </Field>

                                        <Field
                                            label="Alternative phone"
                                            error={getGuardianError(
                                                index,
                                                "alternative_phone",
                                            )}
                                        >
                                            <Input
                                                type="tel"
                                                value={
                                                    guardian.alternative_phone
                                                }
                                                onChange={(e) =>
                                                    updateGuardian(
                                                        index,
                                                        "alternative_phone",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="+254 700 000 000"
                                            />
                                        </Field>

                                        <Field
                                            label="Email"
                                            error={getGuardianError(
                                                index,
                                                "email",
                                            )}
                                        >
                                            <Input
                                                type="email"
                                                value={guardian.email}
                                                onChange={(e) =>
                                                    updateGuardian(
                                                        index,
                                                        "email",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="parent@example.com"
                                            />
                                        </Field>

                                        <Field
                                            label="Occupation"
                                            error={getGuardianError(
                                                index,
                                                "occupation",
                                            )}
                                        >
                                            <Input
                                                value={guardian.occupation}
                                                onChange={(e) =>
                                                    updateGuardian(
                                                        index,
                                                        "occupation",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Teacher"
                                            />
                                        </Field>

                                        <Field
                                            label="Residential address"
                                            error={getGuardianError(
                                                index,
                                                "residential_address",
                                            )}
                                        >
                                            <Input
                                                value={
                                                    guardian.residential_address
                                                }
                                                onChange={(e) =>
                                                    updateGuardian(
                                                        index,
                                                        "residential_address",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Residential address"
                                            />
                                        </Field>
                                    </div>

                                    {/* Guardian responsibilities */}

                                    <div className="space-y-3 border-t pt-4">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Contact & permissions
                                        </p>

                                        <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                                            <input
                                                type="checkbox"
                                                checked={
                                                    guardian.is_primary_contact
                                                }
                                                onChange={() =>
                                                    setPrimaryGuardian(index)
                                                }
                                                className="mt-0.5 h-4 w-4 accent-primary"
                                            />

                                            <span className="min-w-0">
                                                <span className="flex items-center gap-2 text-sm font-medium">
                                                    <Star className="h-4 w-4 text-amber-500" />
                                                    Primary contact
                                                </span>
                                                <span className="mt-1 block text-xs text-muted-foreground">
                                                    Main person the institution
                                                    should contact about the
                                                    student. Selecting this
                                                    makes this guardian the only
                                                    primary contact.
                                                </span>
                                            </span>
                                        </label>

                                        <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                                            <input
                                                type="checkbox"
                                                checked={
                                                    guardian.is_emergency_contact
                                                }
                                                onChange={(e) =>
                                                    updateGuardian(
                                                        index,
                                                        "is_emergency_contact",
                                                        e.target.checked,
                                                    )
                                                }
                                                className="mt-0.5 h-4 w-4 accent-primary"
                                            />

                                            <span>
                                                <span className="flex items-center gap-2 text-sm font-medium">
                                                    <Phone className="h-4 w-4 text-muted-foreground" />
                                                    Emergency contact
                                                </span>
                                                <span className="mt-1 block text-xs text-muted-foreground">
                                                    Can be contacted in an
                                                    emergency. Multiple
                                                    emergency contacts are
                                                    allowed.
                                                </span>
                                            </span>
                                        </label>

                                        <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                                            <input
                                                type="checkbox"
                                                checked={guardian.can_collect}
                                                onChange={(e) =>
                                                    updateGuardian(
                                                        index,
                                                        "can_collect",
                                                        e.target.checked,
                                                    )
                                                }
                                                className="mt-0.5 h-4 w-4 accent-primary"
                                            />

                                            <span>
                                                <span className="flex items-center gap-2 text-sm font-medium">
                                                    <Users className="h-4 w-4 text-muted-foreground" />
                                                    Authorised to collect
                                                </span>
                                                <span className="mt-1 block text-xs text-muted-foreground">
                                                    Authorised to collect the
                                                    student from the
                                                    institution.
                                                </span>
                                            </span>
                                        </label>
                                    </div>
                                </div>
                            );
                        })}

                        {data.guardians.length > 0 && (
                            <div className="col-span-full">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={addGuardian}
                                >
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add another guardian
                                </Button>
                            </div>
                        )}

                        {errors.guardians && (
                            <p className="col-span-full text-sm text-destructive">
                                {errors.guardians}
                            </p>
                        )}
                    </FormSection>
                </>
            )}

            {/* ============================================================= */}
            {/* ENROLMENT                                                      */}
            {/* ============================================================= */}

            {tab === "enrolment" && isSchool && (
                <FormSection
                    icon={School}
                    title="Class enrolment"
                    description="Required for primary & secondary students"
                >
                    <Field
                        label={reqLabel("Academic year")}
                        error={errors.academic_year_id}
                    >
                        <FormSelect<RSOption<number>>
                            id="academic_year_id"
                            usePortal
                            options={options.academic_years}
                            value={yearOption}
                            onChange={(option) => {
                                const value = selectValue(option);
                                if (value != null)
                                    setData("academic_year_id", value);
                            }}
                        />
                    </Field>

                    <Field label={reqLabel("Class")} error={errors.class_id}>
                        <FormSelect<RSOption<number>>
                            id="class_id"
                            usePortal
                            options={options.classes}
                            value={classOption}
                            onChange={(option) => {
                                const value = selectValue(option);
                                if (value != null) setData("class_id", value);
                            }}
                        />
                    </Field>

                    <Field
                        label="Stream"
                        error={errors.class_stream_id}
                        hint="Optional."
                    >
                        <FormSelect<RSOption<number>>
                            id="class_stream_id"
                            usePortal
                            isClearable
                            options={options.streams}
                            value={streamOption}
                            onChange={(option) => {
                                const value = selectValue(option);
                                setData("class_stream_id", value ?? null);
                            }}
                        />
                    </Field>
                </FormSection>
            )}

            {tab === "enrolment" && isTertiary && (
                <FormSection
                    icon={GraduationCap}
                    title="Programme enrolment"
                    description="Required for college & university students"
                >
                    <Field
                        label={reqLabel("Academic year")}
                        error={errors.academic_year_id}
                    >
                        <FormSelect<RSOption<number>>
                            id="academic_year_id"
                            usePortal
                            options={options.academic_years}
                            value={yearOption}
                            onChange={(option) => {
                                const value = selectValue(option);
                                if (value != null)
                                    setData("academic_year_id", value);
                            }}
                        />
                    </Field>

                    <Field
                        label={reqLabel("Programme")}
                        error={errors.programme_id}
                    >
                        <FormSelect<RSOption<number>>
                            id="programme_id"
                            usePortal
                            options={options.programmes}
                            value={programmeOption}
                            onChange={(option) => {
                                const value = selectValue(option);
                                if (value != null)
                                    setData("programme_id", value);
                            }}
                        />
                    </Field>

                    <Field
                        label="Course"
                        error={errors.course_id}
                        hint="Optional."
                    >
                        <FormSelect<RSOption<number>>
                            id="course_id"
                            usePortal
                            isClearable
                            options={options.courses}
                            value={courseOption}
                            onChange={(option) => {
                                const value = selectValue(option);
                                setData("course_id", value ?? null);
                            }}
                        />
                    </Field>
                </FormSection>
            )}

            {/* ============================================================= */}
            {/* REVIEW                                                         */}
            {/* ============================================================= */}

            {tab === "review" && (
                <>
                    <FormSection
                        icon={BadgeCheck}
                        title="Student details"
                        description="Confirm the student's information"
                        contentClassName="sm:grid-cols-2 xl:grid-cols-3"
                    >
                        <ReviewRow label="Full name" value={fullName || "—"} />

                        <ReviewRow
                            label="Admission no."
                            value={data.admission_number || "—"}
                        />

                        <ReviewRow label="Email" value={data.email || "—"} />

                        <ReviewRow label="Phone" value={data.phone || "—"} />

                        <ReviewRow
                            label="Gender"
                            value={genderOption?.label ?? "Not specified"}
                        />

                        <ReviewRow
                            label="Student status"
                            value={
                                <Badge
                                    variant="outline"
                                    className="font-medium"
                                >
                                    {statusOption?.label ?? data.student_status}
                                </Badge>
                            }
                        />

                        {isSchool && (
                            <>
                                <ReviewRow
                                    label="Academic year"
                                    value={yearOption?.label ?? "—"}
                                />
                                <ReviewRow
                                    label="Class"
                                    value={classOption?.label ?? "—"}
                                />
                                <ReviewRow
                                    label="Stream"
                                    value={streamOption?.label ?? "—"}
                                />
                            </>
                        )}

                        {isTertiary && (
                            <>
                                <ReviewRow
                                    label="Academic year"
                                    value={yearOption?.label ?? "—"}
                                />
                                <ReviewRow
                                    label="Programme"
                                    value={programmeOption?.label ?? "—"}
                                />
                                <ReviewRow
                                    label="Course"
                                    value={courseOption?.label ?? "—"}
                                />
                            </>
                        )}
                    </FormSection>

                    <FormSection
                        icon={Users}
                        title="Parents & guardians"
                        description="Review the student's family and contact information"
                        contentClassName="sm:grid-cols-2 xl:grid-cols-3"
                    >
                        {data.guardians.length === 0 ? (
                            <div className="col-span-full rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                                No parents or guardians have been added.
                            </div>
                        ) : (
                            data.guardians.map((guardian, index) => (
                                <div
                                    key={guardian.id ?? `review-${index}`}
                                    className="space-y-3 rounded-lg border p-4"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-sm font-semibold">
                                                {guardianFullName(guardian) ||
                                                    `Guardian ${index + 1}`}
                                            </p>

                                            <p className="text-xs capitalize text-muted-foreground">
                                                {RELATIONSHIP_OPTIONS.find(
                                                    (option) =>
                                                        option.value ===
                                                        guardian.relationship,
                                                )?.label ??
                                                    guardian.relationship ??
                                                    "Relationship not specified"}
                                            </p>
                                        </div>

                                        {guardian.is_primary_contact && (
                                            <Badge variant="secondary">
                                                Primary
                                            </Badge>
                                        )}
                                    </div>

                                    <div className="space-y-2 text-xs text-muted-foreground">
                                        {guardian.phone && (
                                            <p className="flex items-center gap-2">
                                                <Phone className="h-3.5 w-3.5" />
                                                {guardian.phone}
                                            </p>
                                        )}

                                        {guardian.email && (
                                            <p className="flex items-center gap-2 break-all">
                                                <Mail className="h-3.5 w-3.5" />
                                                {guardian.email}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap gap-1.5">
                                        {guardian.is_emergency_contact && (
                                            <Badge variant="outline">
                                                Emergency contact
                                            </Badge>
                                        )}

                                        {guardian.can_collect && (
                                            <Badge variant="outline">
                                                Can collect
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}

                        {primaryGuardian && (
                            <div className="col-span-full rounded-lg border border-dashed bg-muted/30 p-3 text-xs text-muted-foreground">
                                Primary contact:{" "}
                                <span className="font-medium text-foreground">
                                    {guardianFullName(primaryGuardian)}
                                </span>
                            </div>
                        )}
                    </FormSection>

                    <FormSection
                        icon={Calendar}
                        title="Final confirmation"
                        description="Before saving the student record"
                    >
                        <div className="col-span-full rounded-lg border border-dashed bg-muted/30 p-3 text-xs text-muted-foreground">
                            <p className="flex items-start gap-1.5">
                                <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0" />

                                <span>
                                    {isEdit
                                        ? "Updates take effect immediately. Changing the class or programme starts a new enrolment record on the backend."
                                        : "A temporary password will be generated and emailed to the student."}
                                </span>
                            </p>
                        </div>
                    </FormSection>
                </>
            )}
        </TabbedForm>
    );
}
