// resources/js/hooks/use-live-theme.ts
import { useMemo } from "react";

import { foregroundFor } from "@/lib/color";
import type { SchoolThemeFormData } from "@/types/school-theme";
import type { HoverableField } from "@/hooks/use-color-hover-preview";

type ThemeData = Pick<
    SchoolThemeFormData,
    | "primary_color"
    | "secondary_color"
    | "accent_color"
    | "text_color"
    | "background_color"
    | "font_family"
>;

export function useLiveTheme(data: ThemeData, hoveredField: HoverableField | null) {
    return useMemo(
        () => ({
            hoveredField,
            colors: {
                primary: data.primary_color,
                secondary: data.secondary_color,
                accent: data.accent_color,
                background: data.background_color,
                text: data.text_color,
            },
            foregrounds: {
                primary: foregroundFor(data.primary_color),
                secondary: foregroundFor(data.secondary_color),
                accent: foregroundFor(data.accent_color),
            },
            wrapperStyle: {
                fontFamily: data.font_family || undefined,
                backgroundColor: data.background_color,
                color: data.text_color,
            } as const,
        }),
        [
            data.primary_color,
            data.secondary_color,
            data.accent_color,
            data.text_color,
            data.background_color,
            data.font_family,
            hoveredField,
        ],
    );
}