// resources/js/hooks/use-color-hover-preview.ts
import { useCallback, useState } from "react";

export type HoverableField =
    | "primary_color"
    | "secondary_color"
    | "accent_color";

export function useColorHoverPreview() {
    const [hoveredField, setHoveredField] = useState<HoverableField | null>(null);

    const bind = useCallback(
        (field: HoverableField) => ({
            onMouseEnter: () => setHoveredField(field),
            onMouseLeave: () => setHoveredField(null),
        }),
        [],
    );

    return { hoveredField, bind };
}