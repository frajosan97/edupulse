// types/unit.ts

export interface Unit {
    id: number;
    programme_id: number;
    course_id: number | null;
    grading_system_id: number | null;
    name: string;
    code: string;
    credit_hours: number | null;
    contact_hours: number | null;
    description: string | null;
    is_active: boolean;
    display_name: string;
    full_label: string;
    is_programme_level: boolean;
    is_course_level: boolean;
    programme?: { id: number; name: string; code: string };
    course?: { id: number; name: string; code: string } | null;
    active_registrations_count?: number;
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}

export interface AvailableUnit {
    value: number;
    label: string;
    code: string | null;
    credits: number | null;
    credit_hours: number | null;
    type: string | null;
}

export interface EnrolledUnit {
    id: number;
    unit_id: number;

    unit_code: string | null;
    unit_name: string | null;
    display_label: string | null;

    academic_period_id: number | null;
    academic_period_name: string | null;

    status: string | null;

    credits: number | null;
    credit_hours?: number | null;

    attempt_number: number | null;
    is_repeat: boolean;

    registered_at: string | null;
    dropped_at: string | null;

    created_at: string | null;
    updated_at: string | null;
}