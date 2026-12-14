export interface CurriculumRef {
    id: number;
    name: string;
    code: string;
}

export interface Curriculum {
    id: number;
    grading_system_id: number | null;
    name: string;
    code: string;
    description: string | null;
    is_default: boolean;
    is_active: boolean;
    grading_system?: {
        id: number;
        name: string;
        code: string;
        type: "844" | "cbc" | "gpa";
    } | null;
    classes_count?: number;
    pathways_count?: number;
    subjects_count?: number;
    created_at: string;
    updated_at: string;
}