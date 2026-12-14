/* -------------------------------------------------------------------------- */
/* Enums / unions                                                             */
/* -------------------------------------------------------------------------- */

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
export type ClassOption = Option<number>;
export type StreamOption = Option<number>;
export type AcademicYearOption = Option<number>;
export type ProgrammeOption = Option<number>;
export type CourseOption = Option<number>;
export type SubjectOption = Option<number>;
export type UnitOption = Option<number>;
export type GeoOption = Option<number>;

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
/* Enrolment sub-shapes (what StudentResource returns)                        */
/* -------------------------------------------------------------------------- */

export interface ClassEnrolment {
    id: number;
    academic_year_id: number | null;
    academic_year_code: string | null;
    class_id: number | null;
    class_name: string | null;
    class_stream_id: number | null;
    stream_name: string | null;
    enrolment_date: string | null;
    status: string;
    is_active: boolean;
    display_label: string;
}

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
    display_label: string;
}

/* -------------------------------------------------------------------------- */
/* Main student shape                                                         */
/* -------------------------------------------------------------------------- */

export interface Student {
    id: number;

    // user identity
    first_name: string;
    middle_name: string | null;
    last_name: string;
    name: string;
    initials: string;
    email: string;
    phone: string | null;
    gender: Gender | null;
    gender_label: string;
    avatar_url: string | null;

    // account
    status: string;
    status_label: string;
    can_login: boolean;
    password_changed: boolean;

    // student profile
    admission_number: string;
    admission_date: string | null;
    date_of_birth: string | null;
    age: number | null;
    nationality: string | null;
    citizenship: string | null;
    residential_address: string | null;
    student_status: StudentStatus;
    student_status_label: string;
    is_active: boolean;

    // enrolments (only one branch populated, per institution level)
    class_enrolment: ClassEnrolment | null;
    programme_enrolment: ProgrammeEnrolment | null;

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
    classes: ClassOption[];
    streams: StreamOption[];
    academic_years: AcademicYearOption[];
    subjects: SubjectOption[];

    // tertiary branch
    programmes: ProgrammeOption[];
    courses: CourseOption[];
    units: UnitOption[];

    // geo (optional — only present if the form exposes geo selects)
    counties?: GeoOption[];
    constituencies?: GeoOption[];
    wards?: GeoOption[];
    locations?: GeoOption[];
}