
import { useForm } from "@inertiajs/react";
import type { FormEvent } from "react";

import { normalizeHex } from "@/lib/color";
import { update as updateSchoolTheme } from "@/routes/school-themes";

import type {
    SchoolTheme,
    SchoolThemeFormData,
} from "@/types/school-theme";

/**
 * Keep these values synchronized with:
 *
 * App\Models\SchoolTheme::DEFAULTS
 *
 * Laravel remains the backend source of truth.
 */
export const SCHOOL_THEME_DEFAULTS = {
    primary_color: "#0071BC",
    secondary_color: "#16a34a",
    accent_color: "#f59e0b",
    text_color: "#111827",
    background_color: "#ffffff",
    font_family: "Inter, sans-serif",
} as const;

export function useSchoolThemeForm(theme: SchoolTheme) {
    const form = useForm<SchoolThemeFormData>({
        name: theme.name ?? "",

        primary_color: normalizeHex(
            theme.primary_color,
            SCHOOL_THEME_DEFAULTS.primary_color,
        ),

        secondary_color: normalizeHex(
            theme.secondary_color,
            SCHOOL_THEME_DEFAULTS.secondary_color,
        ),

        accent_color: normalizeHex(
            theme.accent_color,
            SCHOOL_THEME_DEFAULTS.accent_color,
        ),

        text_color: normalizeHex(
            theme.text_color,
            SCHOOL_THEME_DEFAULTS.text_color,
        ),

        background_color: normalizeHex(
            theme.background_color,
            SCHOOL_THEME_DEFAULTS.background_color,
        ),

        font_family:
            theme.font_family ||
            SCHOOL_THEME_DEFAULTS.font_family,
    });

    const submit = (event?: FormEvent<HTMLFormElement>) => {
        event?.preventDefault();

        if (form.processing) {
            return;
        }

        form.transform((data) => ({
            ...data,
            _method: "PUT",
        }));

        form.post(updateSchoolTheme(theme.id).url, {
            preserveScroll: true,
        });
    };

    return {
        ...form,
        submit,
    };
}
