export interface ClassStream {
    id: number;
    class_id: number;
    stream_id: number;
    capacity: number | null;
    is_active: boolean;
    enrolled_count: number;
    is_full: boolean;
    available_slots: number | null;
    class?: { id: number; name: string; code: string };
    stream?: { id: number; name: string; code: string };
    created_at: string;
    updated_at: string;
}