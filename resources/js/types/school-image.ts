/*
|--------------------------------------------------------------------------
| School Image Types
|--------------------------------------------------------------------------
*/

import type { PaginatedData } from "@/types";
import type { DataTableFilters } from "./data-table";

export type ImageType =
    | "logo"
    | "favicon"
    | "hero"
    | "banner"
    | "gallery"
    | "staff"
    | "student"
    | "event"
    | "news"
    | "background"
    | "other";

export type ImageDisk = "public" | "local";

export type ImageProvider = "local" | "cloudinary" | "s3" | "external";

export type ImageVisibility = "" | "public" | "private";

/** Morph alias of a SchoolImage owner. */
export type ImageOwnerType =
    | "school"
    | "faculty"
    | "department"
    | "programme"
    | "course";

export interface SelectOption<TValue extends string = string> {
    value: TValue;
    label: string;
}

/*
|--------------------------------------------------------------------------
| Options
|--------------------------------------------------------------------------
*/

export const IMAGE_TYPE_OPTIONS: SelectOption<ImageType>[] = [
    { value: "logo", label: "Logo" },
    { value: "favicon", label: "Favicon" },
    { value: "hero", label: "Hero Slide" },
    { value: "banner", label: "Banner" },
    { value: "gallery", label: "Gallery" },
    { value: "staff", label: "Staff" },
    { value: "student", label: "Student" },
    { value: "event", label: "Event" },
    { value: "news", label: "News" },
    { value: "background", label: "Background" },
    { value: "other", label: "Other" },
];

/**
 * Backward compatibility.
 * Prefer IMAGE_TYPE_OPTIONS in new code.
 */
export const CONTACT_TYPE_OPTIONS = IMAGE_TYPE_OPTIONS;

export const DISK_OPTIONS: SelectOption<ImageDisk>[] = [
    { value: "public", label: "Public Storage" },
    { value: "local", label: "Local Storage" },
];

export const PROVIDER_OPTIONS: SelectOption<ImageProvider>[] = [
    { value: "local", label: "Local" },
    { value: "cloudinary", label: "Cloudinary" },
    { value: "s3", label: "Amazon S3" },
    { value: "external", label: "External URL" },
];

export const VISIBILITY_OPTIONS: SelectOption<ImageVisibility>[] = [
    { value: "", label: "All Visibility" },
    { value: "public", label: "Public" },
    { value: "private", label: "Private" },
];

/*
|--------------------------------------------------------------------------
| School Image
|--------------------------------------------------------------------------
*/

export interface SchoolImage {
    id: number;

    /** Polymorphic owner — null for unattached (school-wide) images. */
    imageable_type: ImageOwnerType | null;
    imageable_id: number | null;

    image_type: ImageType;
    disk: ImageDisk;
    image_path: string | null;
    url: string | null;

    provider: ImageProvider | null;
    provider_asset_id: string | null;

    image_size: number | null;
    image_width: number | null;
    image_height: number | null;

    alt_text: string | null;
    caption: string | null;

    title: string | null;
    subtitle: string | null;
    description: string | null;

    button_text: string | null;
    button_url: string | null;
    open_in_new_tab: boolean;

    background_overlay: number | null;

    display_order: number;
    is_public: boolean;
    is_active: boolean;
    is_current: boolean;

    start_date: string | null;
    end_date: string | null;

    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}

/*
|--------------------------------------------------------------------------
| School Image Form
|--------------------------------------------------------------------------
*/

export interface SchoolImageFormData {
    image_type: ImageType;

    image: File | null;
    image_path: string | null;

    disk: ImageDisk;
    provider: ImageProvider;

    alt_text: string;
    caption: string;

    title: string;
    subtitle: string;
    description: string;

    button_text: string;
    button_url: string;
    open_in_new_tab: boolean;

    background_overlay: number;

    display_order: number;
    is_public: boolean;
    is_active: boolean;

    start_date: string;
    end_date: string;
}

/*
|--------------------------------------------------------------------------
| Filters
|--------------------------------------------------------------------------
*/

/**
 * Every key is required so the object can be intersected with
 * `DataTableFilters` (which requires `search`, `sort`, `dir`, `per_page`).
 * The backend normalizes missing values via `SchoolImageFilters::fromRequest()`.
 */
export interface SchoolImageFilters {
    search: string;
    image_type: ImageType | "";
    visibility: ImageVisibility;
    status: "active" | "inactive" | "";
}

export type SchoolImageTableFilters = SchoolImageFilters & DataTableFilters;

/*
|--------------------------------------------------------------------------
| Page Props
|--------------------------------------------------------------------------
*/

/**
 * Options are NOT declared here — they are shared globally through
 * `HandleInertiaRequests::share()` as `schoolImageOptions` and read
 * by `SchoolImageDialog` via `usePage()`.
 */
export interface SchoolImageIndexProps {
    images: PaginatedData<SchoolImage>;
    filters: SchoolImageTableFilters;
    nextOrder: number;
}