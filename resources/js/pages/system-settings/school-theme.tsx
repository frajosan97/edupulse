import { Head } from "@inertiajs/react";
import { Save, Eye, RotateCcw } from "lucide-react";

import { Field } from "@/components/input-form-field";
import Section from "@/components/section";
import { PageHeader } from "@/components/page-header";

import { index as schoolThemeIndex } from "@/routes/school-themes";
import type { SchoolThemeEditProps } from "@/types/school-theme";

import { useSchoolThemeForm } from "@/hooks/use-school-theme-form";
import {
    useColorHoverPreview,
    type HoverableField,
} from "@/hooks/use-color-hover-preview";
import { useLiveTheme } from "@/hooks/use-live-theme";
import { useColorField } from "@/hooks/use-color-field";

const inputClass =
    "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60";

const COLOR_FIELDS: {
    field: HoverableField;
    label: string;
    description: string;
    fallback: string;
}[] = [
    {
        field: "primary_color",
        label: "Primary",
        description: "Buttons, links, and primary actions.",
        fallback: "#3b82f6",
    },
    {
        field: "secondary_color",
        label: "Secondary",
        description: "Supporting surfaces and secondary actions.",
        fallback: "#1e40af",
    },
    {
        field: "accent_color",
        label: "Accent",
        description: "Highlights, badges, and emphasis.",
        fallback: "#f59e0b",
    },
];

const FONT_OPTIONS = [
    { value: "Inter, sans-serif", label: "Inter (default)" },
    { value: "system-ui, sans-serif", label: "System UI" },
    { value: "Roboto, sans-serif", label: "Roboto" },
    { value: "Open Sans, sans-serif", label: "Open Sans" },
    { value: "Lato, sans-serif", label: "Lato" },
    { value: "Poppins, sans-serif", label: "Poppins" },
    { value: "Montserrat, sans-serif", label: "Montserrat" },
    { value: "Nunito, sans-serif", label: "Nunito" },
    { value: "Source Sans 3, sans-serif", label: "Source Sans" },
    { value: "Merriweather, serif", label: "Merriweather (serif)" },
    { value: "Georgia, serif", label: "Georgia (serif)" },
    { value: "ui-monospace, monospace", label: "Monospace" },
];

export default function SchoolThemeEdit({ theme }: SchoolThemeEditProps) {
    const { data, setData, processing, errors, isDirty, submit } =
        useSchoolThemeForm(theme);
    const { hoveredField, bind } = useColorHoverPreview();
    const live = useLiveTheme(data, hoveredField);

    return (
        <>
            <Head title="School Theme" />

            <form
                onSubmit={submit}
                className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6"
            >
                <PageHeader
                    title="School Theme"
                    description={
                        isDirty
                            ? "You have unsaved changes."
                            : "Customize your institution's colors and typography."
                    }
                    actions={
                        <button
                            type="submit"
                            disabled={processing || !isDirty}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Save className="size-4" />
                            {processing ? "Saving..." : "Save changes"}
                        </button>
                    }
                />

                <Section
                    title="Theme Details"
                    description="A name to identify this theme."
                    size="xs"
                    className="p-5 sm:p-6"
                >
                    <Field
                        label="Theme name"
                        error={errors.name}
                        className="md:col-span-2"
                    >
                        <input
                            required
                            className={inputClass}
                            value={data.name}
                            onChange={(e) => setData("name", e.target.value)}
                            placeholder="e.g. Ocean Blue"
                        />
                    </Field>
                </Section>

                <div className="grid gap-6 lg:grid-cols-5">
                    <div className="lg:col-span-3">
                        <Section
                            title="Color Palette"
                            description="Click a swatch to edit; hover to preview."
                            size="xs"
                            className="p-5 sm:p-6"
                        >
                            <div className="space-y-4 md:col-span-2">
                                {COLOR_FIELDS.map(
                                    ({
                                        field,
                                        label,
                                        description,
                                        fallback,
                                    }) => (
                                        <ColorCard
                                            key={field}
                                            field={field}
                                            label={label}
                                            description={description}
                                            fallback={fallback}
                                            value={data[field]}
                                            serverError={errors[field]}
                                            setData={setData}
                                            hoverBind={bind(field)}
                                        />
                                    ),
                                )}
                            </div>
                        </Section>
                    </div>

                    <div className="lg:col-span-2">
                        <Section
                            title="Live Preview"
                            description={
                                hoveredField
                                    ? "Previewing — move away to exit."
                                    : "Updates as you change colors."
                            }
                            size="xs"
                            className="p-5 sm:p-6"
                        >
                            <ThemePreview live={live} />
                            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground md:col-span-2">
                                <Eye className="size-3.5" />
                                Hover a color card to preview it live.
                            </p>
                        </Section>
                    </div>
                </div>

                <Section
                    title="Typography"
                    description="Typeface used across your school's portal."
                    size="xs"
                    className="p-5 sm:p-6"
                >
                    <Field
                        label="Font family"
                        error={errors.font_family}
                        className="md:col-span-2"
                    >
                        <div className="space-y-2">
                            <select
                                className={inputClass}
                                value={data.font_family}
                                onChange={(e) =>
                                    setData("font_family", e.target.value)
                                }
                                style={{
                                    fontFamily: data.font_family || undefined,
                                }}
                            >
                                {FONT_OPTIONS.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                        style={{ fontFamily: option.value }}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>

                            <div
                                className="rounded-lg border bg-muted/30 px-3 py-2 text-sm text-muted-foreground"
                                style={{
                                    fontFamily: data.font_family || undefined,
                                }}
                            >
                                The quick brown fox jumps over the lazy dog.
                            </div>
                        </div>
                    </Field>
                </Section>
            </form>
        </>
    );
}

/* -------------------- presentational subcomponents -------------------- */

function ColorCard({
    field,
    label,
    description,
    fallback,
    value,
    serverError,
    setData,
    hoverBind,
}: {
    field: HoverableField;
    label: string;
    description: string;
    fallback: string;
    value: string;
    serverError?: string;
    setData: (field: any, value: string) => void;
    hoverBind: { onMouseEnter: () => void; onMouseLeave: () => void };
}) {
    const c = useColorField(field, value, fallback, setData);
    const error = c.clientError ?? serverError;

    return (
        <Field label={label} error={error}>
            <div
                className="rounded-xl border bg-card p-3 transition hover:border-primary/40"
                {...hoverBind}
            >
                <div className="flex items-center gap-3">
                    {/* Swatch opens native picker (always 6-digit hex) */}
                    <label
                        className="group relative size-11 shrink-0 cursor-pointer overflow-hidden rounded-lg border shadow-sm ring-1 ring-black/5"
                        title={`Pick ${label.toLowerCase()} color`}
                    >
                        <span
                            className="absolute inset-0"
                            style={{ backgroundColor: c.cssColor }}
                        />
                        <input
                            type="color"
                            value={c.cssColor}
                            onChange={(e) =>
                                setData(field, e.target.value.toUpperCase())
                            }
                            className="absolute inset-0 cursor-pointer opacity-0"
                            aria-label={`${label} color picker`}
                        />
                    </label>

                    <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                            <input
                                className={`${inputClass} font-mono text-xs uppercase`}
                                value={value}
                                onChange={(e) => c.setRaw(e.target.value)}
                                onBlur={(e) => c.normalize(e.target.value)}
                                placeholder="#3b82f6"
                                maxLength={7}
                                spellCheck={false}
                                aria-label={`${label} hex value`}
                            />
                            {/* Auto-contrast chip */}
                            <span
                                className="shrink-0 rounded-md px-2 py-1 font-mono text-[11px] font-medium ring-1 ring-black/10"
                                style={{
                                    backgroundColor: c.cssColor,
                                    color: c.foreground,
                                }}
                                title="Auto-contrast foreground"
                            >
                                Aa
                            </span>
                            <button
                                type="button"
                                onClick={c.reset}
                                className="inline-flex size-7 items-center justify-center rounded text-muted-foreground transition hover:bg-muted hover:text-foreground"
                                title="Reset to default"
                            >
                                <RotateCcw className="size-3.5" />
                            </button>
                        </div>

                        <p className="text-[11px] leading-tight text-muted-foreground">
                            {description}
                        </p>
                    </div>
                </div>
            </div>
        </Field>
    );
}

function ThemePreview({ live }: { live: ReturnType<typeof useLiveTheme> }) {
    const { colors, foregrounds, wrapperStyle } = live;

    return (
        <div
            className="overflow-hidden rounded-xl border shadow-sm md:col-span-2"
            style={wrapperStyle}
        >
            <div
                className="flex items-center gap-2 border-b px-3 py-2"
                style={{
                    backgroundColor: colors.primary,
                    borderColor: colors.secondary,
                    color: foregrounds.primary,
                }}
            >
                <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: colors.accent }}
                />
                <span className="text-xs font-semibold">School Portal</span>
            </div>

            <div className="space-y-3 p-4">
                <p className="text-sm font-medium">Welcome back, Alex</p>
                <p className="text-xs opacity-70">
                    Here's what's happening in your institution today.
                </p>

                <div className="flex flex-wrap gap-2">
                    <span
                        className="inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium shadow-sm"
                        style={{
                            backgroundColor: colors.primary,
                            color: foregrounds.primary,
                        }}
                    >
                        Primary
                    </span>
                    <span
                        className="inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium shadow-sm"
                        style={{
                            backgroundColor: colors.secondary,
                            color: foregrounds.secondary,
                        }}
                    >
                        Secondary
                    </span>
                    <span
                        className="inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium shadow-sm"
                        style={{
                            backgroundColor: colors.accent,
                            color: foregrounds.accent,
                        }}
                    >
                        Accent
                    </span>
                </div>

                <div
                    className="rounded-lg border p-3"
                    style={{
                        borderColor: colors.secondary,
                        backgroundColor: colors.background,
                    }}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">
                            Attendance
                        </span>
                        <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                            style={{
                                backgroundColor: colors.accent,
                                color: foregrounds.accent,
                            }}
                        >
                            98%
                        </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                        <div
                            className="h-full rounded-full"
                            style={{
                                width: "98%",
                                backgroundColor: colors.primary,
                            }}
                        />
                    </div>
                </div>

                <button
                    type="button"
                    className="w-full rounded-md px-3 py-2 text-xs font-medium shadow-sm transition hover:opacity-90"
                    style={{
                        backgroundColor: colors.primary,
                        color: foregrounds.primary,
                    }}
                >
                    Primary action
                </button>
            </div>
        </div>
    );
}

SchoolThemeEdit.layout = {
    breadcrumbs: [{ title: "School Theme", href: schoolThemeIndex().url }],
};
