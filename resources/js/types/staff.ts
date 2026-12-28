// resources/js/types/staff.ts
import type { Gender, UserStatus } from "./common";

export type { Gender, UserStatus };

export type StaffRole = "admin" | "sales" | "teacher" | "finance";
export type StaffStatus = UserStatus;

export type StaffShowTab =
    | "profile"
    | "classes"
    | "subjects"
    | "invoices"
    | "payments"
    | "expenses"
    | "attendance"
    | "notifications";

/** Picker options — used on forms and the show page. */
export interface RoleOption {
    value: string;
    label: string;
}

/** Assigned role as emitted by StaffResource.roles. */
export interface AssignedRole {
    name: string;
    label: string;
}

export interface StaffTeachingClass {
    id: number;
    name: string;
    grade_level: string | null;
}

export interface StaffTeachingSubject {
    id: number;
    name: string;
    code: string | null;
}

export interface StaffTeachingCounts {
    classes: number;
    subjects: number;
    students: number;
    assignments: number;
    streams: number;
}

export interface StaffTeaching {
    classes: StaffTeachingClass[];
    subjects: StaffTeachingSubject[];
    counts: StaffTeachingCounts;
}

export interface StaffTeacherProfile {
    id: number;
    employee_id: string | null;
    joining_date: string | null;
    department: string | null;
    qualifications: unknown;
    specialization: string | null;
}

export interface StaffClassAssignment {
    id: number;
    class_id: number;
    class_stream_id: number | null;
    class_name: string | null;
    stream: string | null;
    level: "class" | "stream";
    role: "primary" | "assistant" | "substitute";
    term: string | null;
    year: string | null;
}

export interface StaffSubjectAssignment {
    id: number;
    subject_id: number;
    class_id: number;
    class_stream_id: number | null;
    subject: string | null;
    class_name: string | null;
    stream: string | null;
    role: "primary" | "assistant";
    can_grade: boolean;
    can_finalize_grades: boolean;
    term: string | null;
    year: string | null;
}

export interface AssignmentOptions {
    academic_years: { value: number; label: string }[];
    terms: { value: number; label: string }[];
    classes: { value: number; label: string }[];
    streams_by_class: Record<number, { value: number; label: string }[]>;
    subjects: { value: number; label: string }[];
}

export interface AssignmentContext {
    academic_year_id: number | null;
    term_id: number | null;
}

export interface Staff {
    id: number;
    username: string;
    name: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    email: string;
    phone: string | null;
    email_verified_at: string | null;
    gender: Gender | null;
    gender_label: string | null;
    status: StaffStatus;
    status_label: string | null;
    can_login: boolean;
    avatar_url: string | null;
    signature_url: string | null;
    password_changed: boolean;

    /** Assigned roles (from Spatie). Only present when `roles` was eager-loaded. */
    roles?: AssignedRole[];
    /** Role picker options. Only emitted on form/show pages. */
    roles_options?: RoleOption[];
    role_slugs: string[];
    primary_role: string | null;
    primary_role_slug: string | null;
    primary_role_label: string | null;

    /** Present only when the show controller loads teaching data. */
    teaching?: StaffTeaching;

    /** Present only when the show controller `loadCount`s these. */
    invoices_count?: number;
    payments_count?: number;
    expenses_count?: number;
    attendance_logs_count?: number;
    notifications_count?: number;

    created_at: string | null;
    updated_at: string | null;
    deleted_at?: string | null;
}