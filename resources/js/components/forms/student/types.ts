import type {
    Gender,
    Student,
    StudentFormOptions,
    StudentStatus,
} from "@/types/student";
import type { RSOption } from "@/components/ui/form-select";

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

    // optional geography
    county_id: number | null;
    constituency_id: number | null;
    ward_id: number | null;
    location_id: number | null;

    guardians: GuardianFormValues[];
}

export type StudentFormData = ReturnType<typeof Object>;
export type TabKey = "identity" | "guardians" | "location" | "enrolment" | "review";

export type StudentWithGuardians = Student & {
    guardians?: GuardianFormValues[];
};

/** Anything the tabs need to set a single field. */
export type SetField = <K extends keyof StudentFormValues>(
    field: K,
    value: StudentFormValues[K],
) => void;

/** Anything the tabs need to atomically patch several fields. */
export type PatchFields = (
    patch:
        | Partial<StudentFormValues>
        | ((prev: StudentFormValues) => Partial<StudentFormValues>),
) => void;

export interface TabSharedProps {
    data: StudentFormValues;
    errors: Record<string, string | undefined>;
    options: StudentFormOptions;
    setData: SetField;
    patch: PatchFields;
}

/* -------------------------------------------------------------------------- */
/* Guardian relationships                                                     */
/* -------------------------------------------------------------------------- */

export const RELATIONSHIP_OPTIONS: RSOption<string>[] = [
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

export const createEmptyGuardian = (): GuardianFormValues => ({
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

export const DEFAULT_VALUES: StudentFormValues = {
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

    county_id: null,
    constituency_id: null,
    ward_id: null,
    location_id: null,

    guardians: [],
};

export function defaultsFrom(student?: Student): StudentFormValues {
    if (!student) {
        return { ...DEFAULT_VALUES, guardians: [] };
    }

    const existingGuardians =
        (student as StudentWithGuardians).guardians ?? [];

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

        county_id: student.county_id ?? null,
        constituency_id: student.constituency_id ?? null,
        ward_id: student.ward_id ?? null,
        location_id: student.location_id ?? null,

        guardians: existingGuardians.map((guardian) => ({
            ...createEmptyGuardian(),
            ...guardian,
        })),
    };
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

export function emailLocalPart(admissionNumber: string): string {
    return admissionNumber
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
}

export function guardianFullName(guardian: GuardianFormValues): string {
    return [guardian.first_name, guardian.middle_name, guardian.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();
}