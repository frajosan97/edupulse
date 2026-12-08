// resources/js/types/common.ts

/* Generic option shape used by FormSelect, RSOption, etc. */
export interface Option<T = string | number> {
    value: T;
    label: string;
}

/* { id, name } references — used everywhere */
export interface IdNameRef {
    id: number;
    name: string;
}
export interface IdNameCodeRef extends IdNameRef {
    code: string;
}

/* Status color union used by status pill components */
export type StatusColor =
    | "green"
    | "blue"
    | "gray"
    | "red"
    | "yellow";

/* Gender */
export type Gender =
    | "male"
    | "female"
    | "other";

export type UserStatus =
    | "pending"
    | "active"
    | "inactive"
    | "suspended"
    | "banned";