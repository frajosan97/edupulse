export interface Department {
    id: number;
    faculty_id: number | null;
    school_id: number | null;
    head_of_department_id: number | null;
    name: string;
    code: string;
    description: string | null;
    email: string | null;
    phone: string | null;
    is_active: boolean;
    display_name: string;
    full_label: string;
    faculty?: { id: number; name: string; code: string };
    school?: { id: number; faculty_id: number | null; name: string; code: string };
    head_of_department?: {
        id: number;
        name: string;
        email: string | null;
    };
    programmes_count?: number;
    subjects_count?: number;
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}