export interface Subject {
    id: number;
    name: string;
    code: string;
    short_name: string | null;
    description: string | null;
    curriculum_id: number;
    pathway_id: number | null;
    grading_system_id: number | null;
    type: "core" | "elective";
    has_theory: boolean;
    has_practical: boolean;
    theory_hours: number | null;
    practical_hours: number | null;
    total_hours: number;
    passing_score: number | null;
    max_score: number | null;
    theory_weightage: number | null;
    practical_weightage: number | null;
    is_active: boolean;
    display_name: string;
    curriculum?: { id: number; name: string; code: string };
    pathway?: { id: number; name: string; code: string } | null;
    grading_system?: {
        id: number;
        name: string;
        code: string;
        type: "844" | "cbc" | "gpa";
    } | null;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
}