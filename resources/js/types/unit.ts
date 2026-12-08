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