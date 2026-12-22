// types/student.ts
/* -------------------------------------------------------------------------- */
/* Enums / unions                                                             */
/* -------------------------------------------------------------------------- */

import type { EnrolledUnit } from "@/types/unit";

export type { EnrolledUnit };

export type StudentStatus =
    | "active"
    | "inactive"
    | "graduated"
    | "transferred"
    | "withdrawn";

export type Gender = "male" | "female" | "other";

export type InstitutionLevel =
    | "primary"
    | "secondary"
    | "college"
    | "university";

/* -------------------------------------------------------------------------- */
/* Option shapes (shared with FormSelect)                                     */
/* -------------------------------------------------------------------------- */

export interface Option<T extends string | number = string> {
    value: T;
    label: string;
}

export type StatusOption = Option<StudentStatus>;
export type StreamOption = Option<number>;
export type AcademicYearOption = Option<number>;
export type ProgrammeOption = Option<number>;
export type CourseOption = Option<number>;
export type SubjectOption = Option<number>;
export type UnitOption = Option<number>;
export type GeoOption = Option<number>;

/** Class option enriched with curriculum info so the form can auto-fill it. */
export interface ClassOptionWithCurriculum {
    value: number;
    label: string;
    curriculum_id: number | null;
    curriculum_code: string | null;
}

/** Curriculum option — carries requires_pathway so the form can show/hide. */
export interface CurriculumOption {
    value: number;
    label: string;
    code: string | null;
    requires_pathway: boolean;
}

/** Pathway option — carries curriculum_id so the form can filter by selection. */
export interface PathwayOption {
    value: number;
    label: string;
    curriculum_id: number | null;
}

/** @deprecated Use ClassOptionWithCurriculum. Kept for backwards compat. */
export type ClassOption = Option<number>;

/* -------------------------------------------------------------------------- */
/* Geo shapes (what StudentResource returns)                                  */
/* -------------------------------------------------------------------------- */

export interface StudentGeo {
    county_id: number | null;
    county_name: string | null;

    constituency_id: number | null;
    constituency_name: string | null;

    ward_id: number | null;
    ward_name: string | null;

    location_id: number | null;
    location_name: string | null;
}

/* -------------------------------------------------------------------------- */
/* Subjects & units (inside an enrolment)                                     */
/* -------------------------------------------------------------------------- */

/**
 * Matches App\Http\Resources\Tenant\StudentSubjectResource.
 *
 * `id` is the StudentSubject row id (used for the drop endpoint);
 * `subject_id` is the underlying Subject id.
 */
export interface EnrolledSubject {
    id: number;
    subject_id: number;
    subject_code: string | null;
    subject_name: string | null;
    subject_short_name: string | null;
    subject_type: "core" | "elective" | null;
    subject_display_name: string | null;
    status: string | null;
    selected_at: string | null;
    remarks: string | null;
    is_active: boolean;
    display_label: string | null;
}

/*
 * EnrolledUnit is defined in `@/types/unit` and re-exported above.
 * It includes: credits, attempt_number, is_repeat, registered_at,
 * dropped_at, and timestamps.
 */

/* -------------------------------------------------------------------------- */
/* Enrolment sub-shapes (what StudentResource returns)                        */
/* -------------------------------------------------------------------------- */

/**
 * Matches App\Http\Resources\Tenant\StudentClassEnrolmentResource.
 */
export interface ClassEnrolment {
    id: number;
    academic_year_id: number | null;
    academic_year_code: string | null;

    class_id: number | null;
    class_name: string | null;

    class_stream_id: number | null;
    stream_name: string | null;

    // Curriculum (from class) + pathway (from enrolment)
    curriculum_id: number | null;
    curriculum_code: string | null;

    pathway_id: number | null;
    pathway_name: string | null;

    enrolment_date: string | null;
    status: string;
    is_active: boolean;
    display_label: string | null;

    // Auto-synced subjects
    subjects: EnrolledSubject[];
}

/**
 * Matches App\Http\Resources\Tenant\StudentProgrammeEnrolmentResource.
 */
export interface ProgrammeEnrolment {
    id: number;

    programme_id: number | null;
    programme_code: string | null;
    programme_name: string | null;

    course_id: number | null;
    course_code: string | null;
    course_name: string | null;

    academic_year_id: number | null;
    academic_year_code: string | null;

    enrolment_date: string | null;
    status: string;
    is_active: boolean;
    display_label: string | null;

    // Portal-registered units
    units: EnrolledUnit[];
}

/* -------------------------------------------------------------------------- */
/* Enrolment history (all enrolments, newest first)                           */
/* -------------------------------------------------------------------------- */

/**
 * Matches App\Http\Resources\Tenant\StudentClassEnrolmentHistoryResource.
 */
export interface ClassEnrolmentHistoryRow {
    id: number;
    academic_year_id: number | null;
    academic_year_code: string | null;

    class_id: number | null;
    class_name: string | null;

    class_stream_id: number | null;
    stream_name: string | null;

    pathway_id: number | null;
    pathway_name: string | null;

    status: string;
    enrolment_date: string | null;
    completion_date: string | null;
    remarks: string | null;
    display_label: string | null;
}

/**
 * Matches App\Http\Resources\Tenant\StudentProgrammeEnrolmentHistoryResource.
 */
export interface ProgrammeEnrolmentHistoryRow {
    id: number;
    academic_year_id: number | null;
    academic_year_code: string | null;

    programme_id: number | null;
    programme_name: string | null;

    course_id: number | null;
    course_name: string | null;

    status: string;
    enrolment_date: string | null;
    completion_date: string | null;
    remarks: string | null;
    display_label: string | null;
}

/* -------------------------------------------------------------------------- */
/* Guardians                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Matches App\Http\Resources\Tenant\StudentGuardianResource.
 */
export interface StudentGuardian {
    id: number;
    user_id: number;

    first_name: string;
    middle_name: string | null;
    last_name: string;
    full_name: string;

    email: string | null;
    phone: string | null;
    alternative_phone: string | null;
    occupation: string | null;
    residential_address: string | null;

    relationship: string | null;
    is_primary_contact: boolean;
    is_emergency_contact: boolean;
    can_collect: boolean;
}

/* -------------------------------------------------------------------------- */
/* Exams                                                                      */
/* -------------------------------------------------------------------------- */

export interface ExamMarkItem {
    id: number;
    markable_type: string;
    markable_id: number;
    markable_name: string | null;
    component: string | null;
    score: number | null;
    maximum_score: number | null;
    percentage: number | null;
    grade: string | null;
    grade_label: string | null;
    grade_points: number | null;
    status: string | null;
    remarks: string | null;
}

export interface ExamMarkExamSummary {
    id: number;
    name: string;
    code: string | null;
    exam_type: string;
    status: string;
    start_date: string | null;
    end_date: string | null;
    academic_year: string | null;
}

export interface ExamMark {
    id: number;
    exam_id: number;

    exam: ExamMarkExamSummary | null;

    total_score: number | null;
    maximum_score: number | null;
    percentage: number | null;
    grade: string | null;
    grade_label: string | null;
    grade_points: number | null;
    classification: string | null;
    position: number | null;
    class_size: number | null;
    status: string;
    remarks: string | null;

    items: ExamMarkItem[];

    entered_at: string | null;
    verified_at: string | null;
    published_at: string | null;
}

/* -------------------------------------------------------------------------- */
/* Fees                                                                       */
/* -------------------------------------------------------------------------- */

export interface StudentFeeInvoice {
    id: number;
    reference: string | null;
    description: string | null;
    amount: number | null;
    amount_paid: number | null;
    balance: number | null;
    status: string | null;
    due_date: string | null;
    academic_year: string | null;
}

export interface StudentFeePayment {
    id: number;
    reference: string | null;
    receipt_number: string | null;
    amount: number | null;
    method: string | null;
    paid_at: string | null;
}

export interface StudentFees {
    currency: string;
    total_fees: number;
    total_paid: number;
    total_outstanding: number;
    invoices: StudentFeeInvoice[];
    payments: StudentFeePayment[];
}

/* -------------------------------------------------------------------------- */
/* Main student shape                                                         */
/* -------------------------------------------------------------------------- */

export interface Student {
    id: number;
    user_id: number | null;

    // user identity
    first_name: string | null;
    middle_name: string | null;
    last_name: string | null;
    name: string | null;
    initials: string | null;
    email: string | null;
    phone: string | null;
    gender: Gender | null;
    gender_label: string | null;
    avatar_url: string | null;

    // account
    status: string | null;
    status_label: string | null;
    can_login: boolean | null;
    password_changed: boolean;

    // student profile
    admission_number: string | null;
    admission_date: string | null;
    date_of_birth: string | null;
    age: number | null;
    nationality: string | null;
    citizenship: string | null;
    residential_address: string | null;
    student_status: StudentStatus;
    student_status_label: string | null;
    is_active: boolean;

    // enrolments (only one branch populated, per institution level)
    class_enrolment: ClassEnrolment | null;
    programme_enrolment: ProgrammeEnrolment | null;

    // full enrolment history (both always arrays — empty when not applicable)
    class_enrolment_history: ClassEnrolmentHistoryRow[];
    programme_enrolment_history: ProgrammeEnrolmentHistoryRow[];

    // guardians
    guardians: StudentGuardian[];

    // exam results
    exam_marks?: ExamMark[];

    // fees
    fees?: StudentFees | null;

    institution_level: InstitutionLevel;
    is_school_level: boolean;
    is_tertiary_level: boolean;

    // geo location (from users table)
    county_id: number | null;
    county_name: string | null;

    constituency_id: number | null;
    constituency_name: string | null;

    ward_id: number | null;
    ward_name: string | null;

    location_id: number | null;
    location_name: string | null;

    geo: StudentGeo | null;

    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}

/* -------------------------------------------------------------------------- */
/* Index filters                                                              */
/* -------------------------------------------------------------------------- */

export interface StudentFilters {
    search: string;
    status: "" | StudentStatus;
    trashed?: "" | "only" | "with";

    county_id?: string | number | null;
    constituency_id?: string | number | null;
    ward_id?: string | number | null;
    location_id?: string | number | null;
    gender?: "" | Gender;
    admission_year?: string | number | null;
    enrolment_status?: "" | string;

    sort: string;
    dir: "asc" | "desc";
    per_page: number;
}

/* -------------------------------------------------------------------------- */
/* Create / edit page option bundle                                           */
/* -------------------------------------------------------------------------- */

export interface StudentFormOptions {
    institution_level: InstitutionLevel;
    is_school_level: boolean;
    is_tertiary_level: boolean;

    genders: Option<Gender>[];
    statuses: StatusOption[];

    // school branch
    classes: ClassOptionWithCurriculum[];
    streams: StreamOption[];
    curricula: CurriculumOption[];
    pathways: PathwayOption[];

    // tertiary branch
    programmes: ProgrammeOption[];
    courses: CourseOption[];

    // shared
    academic_years: AcademicYearOption[];

    // geo (optional — only present if the form exposes geo selects)
    counties?: GeoOption[];
    constituencies?: GeoOption[];
    wards?: GeoOption[];
    locations?: GeoOption[];
}

/* ========================================================================== */
/* NEW — Slim shapes for Transcripts / Certificates / other index pages       */
/* ========================================================================== */

/**
 * Minimal `{ id, name }` reference used for embedded relations
 * (programme, course, etc.) inside reduced payloads.
 */
export interface StudentRef {
    id: number;
    name: string;
}

/**
 * Shape emitted by `TranscriptController::index()` and
 * `CertificateController::index()` via `->through(...)`.
 *
 * This is what the paginator actually carries, NOT the full `Student`.
 * Use this as `PaginatedData<StudentIndexRow>` on the index page.
 */
export interface StudentIndexRow {
    id: number;
    admission_number: string | null;
    name: string | null;
    email: string | null;
    is_active: boolean;

    /**
     * Latest programme from `programmeEnrolments`.
     * Null when the student has no programme enrolment yet.
     */
    programme: StudentRef | null;

    /**
     * Mirrors `programme` by default (the service exposes programme name as
     * `program.course`). Replace the controller mapping if "course" should
     * mean something else in your domain.
     */
    course: StudentRef | null;
}

/**
 * Structural union for components that can render either the full `Student`
 * or a reduced `StudentIndexRow`.
 *
 * Only the fields shared by both shapes are guaranteed:
 *   - id, name, admission_number, email, is_active
 *   - programme?.name, course?.name
 *
 * Anything else (first_name, student_status, enrolments, etc.) must be
 * accessed after narrowing, or via `"student_status" in student`.
 */
export type StudentDisplay = Pick<
    Student,
    "id" | "name" | "admission_number" | "email" | "is_active"
> & {
    programme?: StudentRef | null;
    course?: StudentRef | null;
};