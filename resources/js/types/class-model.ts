export interface ClassModelRef {
    id: number;
    name: string;
    code: string;
}

export interface CurriculumRef {
    id: number;
    name: string;
    code?: string | null;
}

export interface GradingSystemRef {
    id: number;
    name: string;
    code: string;
    type: "844" | "cbc" | "gpa";
}

export interface ClassModel {
    id: number;
    curriculum_id: number;
    grading_system_id: number | null;
    name: string;
    code: string;
    level_order: number;
    is_active: boolean;
    display_name: string;
    full_label: string;
    curriculum?: CurriculumRef;
    grading_system?: GradingSystemRef | null;
    streams_count?: number;
    class_streams_count?: number;
    enrolments_count?: number;
    created_at: string;
    updated_at: string;
}