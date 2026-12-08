// resources/js/types/classes.ts
import type { IdNameRef } from "./common";
export type TeacherRef = IdNameRef;

export interface Classes {
    id: number;
    name: string;
    is_cbc: boolean;
    is_active: boolean;
    deleted_at?: string | null;
    class_streams_count?: number;
    students_count?: number;
    subjects_count?: number;
    teachers_count?: number;
    class_teacher?: TeacherRef | null;
    assistant_teachers?: TeacherRef[];
    teachers?: TeacherRef[];
    created_at?: string;
    updated_at?: string;
}