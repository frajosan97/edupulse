// resources/js/lib/color.ts

/** Normalizes any input into a 6-digit #RRGGBB string. */
export function normalizeHex(
    input: string | null | undefined,
    fallback: string,
): string {
    let value = (input ?? "").trim().replace(/^#/, "");
    const base = fallback.replace("#", "").toUpperCase();

    if (/^[0-9a-f]{3}$/i.test(value)) {
        value = value[0] + value[0] + value[1] + value[1] + value[2] + value[2];
    }

    if (/^[0-9a-f]{6}$/i.test(value)) {
        return `#${value.toUpperCase()}`;
    }

    // Trim any trailing alpha from legacy 8-digit values.
    if (/^[0-9a-f]{8}$/i.test(value)) {
        return `#${value.slice(0, 6).toUpperCase()}`;
    }

    return `#${base}`;
}

/**
 * Port of App\Support\Theme::foregroundFor().
 * Returns #172033 or #ffffff for best contrast against `color`.
 */
export function foregroundFor(color?: string | null): string {
    let hex = (color ?? "").trim().replace(/^#/, "");

    if (!/^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex)) return "#ffffff";

    if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }

    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;

    const linearize = (v: number): number =>
        v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

    const luminance =
        0.2126 * linearize(r) +
        0.7152 * linearize(g) +
        0.0722 * linearize(b);

    return luminance > 0.179 ? "#172033" : "#ffffff";
}

/**
 * Client-side hint that mirrors a typical Laravel `hex_color` validator rule.
 * Returns `null` when valid.
 */
export function validateHexColor(value: string): string | null {
    if (!/^#[0-9a-fA-F]{6}$/.test(value)) {
        return "Must be a valid hex color (e.g. #3b82f6).";
    }
    return null;
}