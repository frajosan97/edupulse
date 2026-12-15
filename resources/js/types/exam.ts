export type ExamType =
    | "opening"
    | "mid_term"
    | "end_term"
    | "cat"
    | "mock"
    | "national"
    | "final"
    | "supplementary"
    | "special"
    | "continuous";

export type ExamStatus =
    | "draft"
    | "scheduled"
    | "ongoing"
    | "completed"
    | "marked"
    | "moderated"
    | "published"
    | "cancelled";

export type ScopeType = "class" | "programme" | "course" | "department";

export interface ExamScope {
    id: number;
    exam_id: number;
    scope_type: ScopeType;
    scope_id: number;
    scope?: { id: number; name: string | null; code: string | null };
}

export interface Exam {
    id: number;
    academic_year_id: number;
    academic_period_id: number | null;
    grading_system_id: number | null;
    name: string;
    code: string;
    exam_type: ExamType;
    weight_percentage: number | null;
    paper_number: string | null;
    start_date: string | null;
    end_date: string | null;
    duration_minutes: number | null;
    status: ExamStatus;
    instructions: string | null;
    academic_year?: { id: number; name: string; code: string | null };
    academic_period?: { id: number; name: string } | null;
    grading_system?: { id: number; name: string; code: string; type: "844" | "cbc" | "gpa" } | null;
    scopes?: ExamScope[];
    marks_count?: number;
    is_general?: boolean | null;
    published_at: string | null;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface ExamMark {
    id: number;
    exam_id: number;
    student_id: number;
    total_score: number | null;
    maximum_score: number | null;
    percentage: number | null;
    grade: string | null;
    grade_label: string | null;
    grade_points: number | null;
    classification: string | null;
    position: number | null;
    class_size: number | null;
    status: "draft" | "entered" | "verified" | "published";
    remarks: string | null;
    student?: { id: number; name: string | null; admission_number: string | null };
    items?: ExamMarkItem[];
    created_at: string;
    updated_at: string;
}

export interface ExamMarkItem {
    id: number;
    exam_mark_id: number;
    markable_type: "subject" | "unit" | "course" | "paper";
    markable_id: number;
    score: number | null;
    maximum_score: number | null;
    percentage: number | null;
    grade: string | null;
    grade_label: string | null;
    grade_points: number | null;
    status: "pending" | "marked" | "absent" | "exempt" | "withheld" | "irregularity" | "cancelled";
    remarks: string | null;
    markable?: { id: number; name: string | null; code: string | null };
}