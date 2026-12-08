// resources/js/hooks/use-color-field.ts
import { foregroundFor, normalizeHex, validateHexColor } from "@/lib/color";

type ColorFieldName = "primary_color" | "secondary_color" | "accent_color";
type Setter = (field: ColorFieldName, value: string) => void;

export function useColorField(
    field: ColorFieldName,
    value: string,
    fallback: string,
    setData: Setter,
) {
    return {
        cssColor: value,
        foreground: foregroundFor(value),
        clientError: validateHexColor(value),
        setRaw: (next: string) => setData(field, next.toUpperCase()),
        normalize: (next: string) => setData(field, normalizeHex(next, fallback)),
        reset: () => setData(field, normalizeHex(fallback, fallback)),
    };
}