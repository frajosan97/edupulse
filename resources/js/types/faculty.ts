export interface Faculty {
    id: number;
    name: string;
    code: string;
    description: string | null;
    email: string | null;
    phone: string | null;
    is_active: boolean;
    display_name: string;
    schools_count?: number;
    departments_count?: number;
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}