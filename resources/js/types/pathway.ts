export interface Pathway {
    id: number;
    curriculum_id: number;
    name: string;
    code: string;
    description: string | null;
    is_active: boolean;
    display_name: string;
    curriculum?: { id: number; name: string; code: string };
    subjects_count?: number;
    created_at: string;
    updated_at: string;
}