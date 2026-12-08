export interface School {
    id: number;
    faculty_id: number;
    name: string;
    code: string;
    description: string | null;
    is_active: boolean;
    display_name: string;
    full_label: string;
    faculty?: {
        id: number;
        name: string;
        code: string;
    };
    departments_count?: number;
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}