// resources/js/types/school-contact.ts
import type { PaginatedData } from "@/types";

/* -------------------------------------------------------------------------- */
/* Contact type                                                               */
/* -------------------------------------------------------------------------- */

export type ContactType =
    | "phone"
    | "email"
    | "address"
    | "website"
    | "facebook"
    | "twitter"
    | "instagram"
    | "linkedin"
    | "youtube"
    | "whatsapp"
    | "telegram"
    | "other";

/* -------------------------------------------------------------------------- */
/* Models                                                                     */
/* -------------------------------------------------------------------------- */

export interface SchoolContact {
    id: number;
    contact_type: ContactType;
    label: string | null;
    value: string;
    is_primary: boolean;
    is_public: boolean;
    display_order: number | null;
    is_active: boolean;
    created_at: string | null;
    updated_at: string | null;
}

export interface SchoolContactFormData {
    contact_type: ContactType;
    label: string;
    value: string;
    is_primary: boolean;
    is_public: boolean;
    display_order: number;
    is_active: boolean;
}

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

export interface SchoolContactFilters {
    search: string;
    per_page: number;
}

/* -------------------------------------------------------------------------- */
/* Page props                                                                 */
/* -------------------------------------------------------------------------- */

export interface SchoolContactIndexProps {
    contacts: PaginatedData<SchoolContact>;
    filters: SchoolContactFilters;
    nextOrder: number;
}

/**
 * @deprecated The create flow now lives in `SchoolContactDialog`.
 * Kept temporarily for backwards compatibility.
 */
export interface SchoolContactCreateProps {
    nextOrder: number;
}

/**
 * @deprecated The edit flow now lives in `SchoolContactDialog`.
 * Kept temporarily for backwards compatibility.
 */
export interface SchoolContactEditProps {
    contact: SchoolContact;
}

/* -------------------------------------------------------------------------- */
/* Options                                                                    */
/* -------------------------------------------------------------------------- */

export const CONTACT_TYPE_OPTIONS: { value: ContactType; label: string }[] = [
    { value: "phone", label: "Phone" },
    { value: "email", label: "Email" },
    { value: "address", label: "Address" },
    { value: "website", label: "Website" },
    { value: "facebook", label: "Facebook" },
    { value: "twitter", label: "Twitter / X" },
    { value: "instagram", label: "Instagram" },
    { value: "linkedin", label: "LinkedIn" },
    { value: "youtube", label: "YouTube" },
    { value: "whatsapp", label: "WhatsApp" },
    { value: "telegram", label: "Telegram" },
    { value: "other", label: "Other" },
];