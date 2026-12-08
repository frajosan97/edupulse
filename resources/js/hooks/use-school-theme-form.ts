// resources/js/hooks/use-school-theme-form.ts
import { useForm } from "@inertiajs/react";
import { FormEvent } from "react";

import { normalizeHex } from "@/lib/color";
import { update as updateSchoolTheme } from "@/routes/school-themes";
import type { SchoolTheme, SchoolThemeFormData } from "@/types/school-theme";

const DEFAULTS = {
    primary: "#3b82f6",
    secondary: "#1e40af",
    accent: "#f59e0b",
    text: "#111827",
    background: "#ffffff",
    font: "Inter, sans-serif",
} as const;

export function useSchoolThemeForm(theme: SchoolTheme) {
    const form = useForm<SchoolThemeFormData>({
        name: theme.name ?? "",
        primary_color: normalizeHex(theme.primary_color, DEFAULTS.primary),
        secondary_color: normalizeHex(theme.secondary_color, DEFAULTS.secondary),
        accent_color: normalizeHex(theme.accent_color, DEFAULTS.accent),
        text_color: normalizeHex(theme.text_color, DEFAULTS.text),
        background_color: normalizeHex(theme.background_color, DEFAULTS.background),
        font_family: theme.font_family ?? DEFAULTS.font,
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({ ...data, _method: "PUT" }));
        form.post(updateSchoolTheme(theme.id).url, { preserveScroll: true });
    };

    return { ...form, submit };
}