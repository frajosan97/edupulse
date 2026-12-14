export interface Stream {
    id: number;
    name: string;
    code: string;
    is_active: boolean;
    classes_count?: number;
    class_streams_count?: number;
    created_at: string;
    updated_at: string;
}