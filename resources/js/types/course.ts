export interface Course {
    id: number;
    programme_id: number;
    name: string;
    code: string;
    description: string | null;
    is_active: boolean;
    display_name: string;
    full_label: string;
    programme?: { id: number; name: string; code: string };
    units_count?: number;
    enrolments_count?: number;
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}