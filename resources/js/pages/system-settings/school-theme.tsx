import { Head } from "@inertiajs/react";
import { BadgeCheck, Eye, Palette, RotateCcw, Type } from "lucide-react";
import { useCallback, useMemo, useRef } from "react";

import { Field } from "@/components/input-form-field";
import { PageHeader } from "@/components/page-header";

import {
    FormFooter,
    FormSection,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms/components";

import { index as schoolThemeIndex } from "@/routes/school-themes";
import type { SchoolThemeEditProps } from "@/types/school-theme";

import {
    SCHOOL_THEME_DEFAULTS,
    useSchoolThemeForm,
} from "@/hooks/use-school-theme-form";

import {
    useColorHoverPreview,
    type HoverableField,
} from "@/hooks/use-color-hover-preview";

import { useLiveTheme } from "@/hooks/use-live-theme";
import { useColorField } from "@/hooks/use-color-field";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type TabKey = "details" | "colors" | "typography" | "preview";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const inputClass =
    "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60";

const TABS: FormTab<TabKey>[] = [
    {
        key: "details",
        label: "Details",
        description: "Theme name",
        icon: BadgeCheck,
    },
    {
        key: "colors",
        label: "Colors",
        description: "Color palette",
        icon: Palette,
    },
    {
        key: "typography",
        label: "Typography",
        description: "Font family",
        icon: Type,
    },
    {
        key: "preview",
        label: "Preview",
        description: "Live preview",
        icon: Eye,
    },
];

const COLOR_FIELDS: {
    field: HoverableField;
    label: string;
    description: string;
}[] = [
    {
        field: "primary_color",
        label: "Primary color",
        description: "Buttons, links and primary actions.",
    },
    {
        field: "secondary_color",
        label: "Secondary color",
        description: "Supporting surfaces and secondary actions.",
    },
    {
        field: "accent_color",
        label: "Accent color",
        description: "Highlights, badges and emphasis.",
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
    { value: "Merriweather, serif", label: "Merriweather" },
    { value: "Georgia, serif", label: "Georgia" },
    { value: "ui-monospace, monospace", label: "Monospace" },
];

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function SchoolThemeEdit({ theme }: SchoolThemeEditProps) {
    const { data, setData, processing, errors, isDirty, submit } =
        useSchoolThemeForm(theme);

    const { hoveredField, bind } = useColorHoverPreview();

    const live = useLiveTheme(data, hoveredField);

    const submittedOnce = useRef(false);

    const err = errors as Record<string, string | undefined>;

    /* ---------------------------------------------------------------------- */
    /* Validation                                                             */
    /* ---------------------------------------------------------------------- */

    const errorMap = useMemo<Partial<Record<TabKey, boolean>>>(
        () => ({
            details: Boolean(err.name),

            colors: Boolean(
                err.primary_color || err.secondary_color || err.accent_color,
            ),

            typography: Boolean(err.font_family),

            preview: false,
        }),
        [err],
    );

    /* ---------------------------------------------------------------------- */
    /* Tabs                                                                   */
    /* ---------------------------------------------------------------------- */

    const [tab, setTab] = useTabbedForm(
        TABS,
        "details",
        errorMap,
        processing,
        submittedOnce,
    );

    const currentIndex = TABS.findIndex((item) => item.key === tab);

    const isFirst = currentIndex === 0;
    const isLast = currentIndex === TABS.length - 1;

    const goPrevious = useCallback(() => {
        if (processing || isFirst) return;

        setTab(TABS[currentIndex - 1].key);
    }, [processing, isFirst, currentIndex, setTab]);

    const goNext = useCallback(() => {
        if (processing || isLast) return;

        setTab(TABS[currentIndex + 1].key);
    }, [processing, isLast, currentIndex, setTab]);

    /* ---------------------------------------------------------------------- */
    /* Submission                                                             */
    /* ---------------------------------------------------------------------- */

    const handleSubmit = useCallback(() => {
        if (processing) return;

        submittedOnce.current = true;

        submit();
    }, [processing, submit]);

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="School Theme" />

            <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="School Theme"
                    icon={
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                            <Palette className="size-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            {isDirty
                                ? "You have unsaved changes."
                                : "Customize your institution's colors and typography."}
                        </p>
                    }
                    backHref={schoolThemeIndex().url}
                />

                <TabbedForm
                    tabs={TABS}
                    active={tab}
                    onSelect={setTab}
                    errorMap={errorMap}
                    onSubmit={handleSubmit}
                    footer={
                        <FormFooter
                            currentIndex={currentIndex}
                            totalTabs={TABS.length}
                            isFirst={isFirst}
                            isLast={isLast}
                            processing={processing}
                            submitLabel="Save changes"
                            processingLabel="Saving..."
                            onPrevious={goPrevious}
                            onNext={goNext}
                            onSubmit={handleSubmit}
                        />
                    }
                >
                    {/* DETAILS */}

                    {tab === "details" && (
                        <FormSection
                            icon={BadgeCheck}
                            title="Theme details"
                            description="Give your theme a recognizable name."
                        >
                            <div className="sm:col-span-2">
                                <Field label="Theme name" error={err.name}>
                                    <input
                                        type="text"
                                        name="name"
                                        required
                                        autoComplete="off"
                                        maxLength={100}
                                        className={inputClass}
                                        value={data.name}
                                        disabled={processing}
                                        onChange={(event) =>
                                            setData("name", event.target.value)
                                        }
                                        placeholder="e.g. Ocean Blue"
                                    />
                                </Field>
                            </div>
                        </FormSection>
                    )}

                    {/* COLORS */}

                    {tab === "colors" && (
                        <FormSection
                            icon={Palette}
                            title="Color palette"
                            description="Configure your institution's brand colors."
                        >
                            <div className="space-y-4 sm:col-span-2">
                                {COLOR_FIELDS.map((item) => (
                                    <ColorCard
                                        key={item.field}
                                        field={item.field}
                                        label={item.label}
                                        description={item.description}
                                        value={data[item.field]}
                                        serverError={err[item.field]}
                                        setData={(field, value) =>
                                            setData(field, value)
                                        }
                                        hoverBind={bind(item.field)}
                                        disabled={processing}
                                    />
                                ))}
                            </div>
                        </FormSection>
                    )}

                    {/* TYPOGRAPHY */}

                    {tab === "typography" && (
                        <FormSection
                            icon={Type}
                            title="Typography"
                            description="Choose the typeface used throughout your institution's portal."
                        >
                            <div className="sm:col-span-2">
                                <Field
                                    label="Font family"
                                    error={err.font_family}
                                >
                                    <div className="space-y-3">
                                        <select
                                            name="font_family"
                                            className={inputClass}
                                            value={data.font_family}
                                            disabled={processing}
                                            onChange={(event) =>
                                                setData(
                                                    "font_family",
                                                    event.target.value,
                                                )
                                            }
                                            style={{
                                                fontFamily:
                                                    data.font_family ||
                                                    undefined,
                                            }}
                                        >
                                            {FONT_OPTIONS.map((option) => (
                                                <option
                                                    key={option.value}
                                                    value={option.value}
                                                    style={{
                                                        fontFamily:
                                                            option.value,
                                                    }}
                                                >
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>

                                        <div
                                            className="rounded-xl border bg-muted/30 p-4"
                                            style={{
                                                fontFamily:
                                                    data.font_family ||
                                                    undefined,
                                            }}
                                        >
                                            <p className="mb-1 text-xs text-muted-foreground">
                                                Typography preview
                                            </p>

                                            <p className="text-lg font-semibold">
                                                The quick brown fox jumps over
                                                the lazy dog.
                                            </p>

                                            <p className="mt-2 text-sm text-muted-foreground">
                                                0123456789 —
                                                ABCDEFGHIJKLMNOPQRSTUVWXYZ
                                            </p>
                                        </div>
                                    </div>
                                </Field>
                            </div>
                        </FormSection>
                    )}

                    {/* PREVIEW */}

                    {tab === "preview" && (
                        <FormSection
                            icon={Eye}
                            title="Live theme preview"
                            description="See how your selected colors will look in your school portal."
                        >
                            <div className="sm:col-span-2">
                                <ThemePreview live={live} />

                                <p className="mt-3 text-xs text-muted-foreground">
                                    Changes are previewed automatically. Save
                                    changes to apply them permanently.
                                </p>
                            </div>
                        </FormSection>
                    )}
                </TabbedForm>
            </div>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/* Color Card                                                                 */
/* -------------------------------------------------------------------------- */

function ColorCard({
    field,
    label,
    description,
    value,
    serverError,
    setData,
    hoverBind,
    disabled,
}: {
    field: HoverableField;
    label: string;
    description: string;
    value: string;
    serverError?: string;
    setData: (field: HoverableField, value: string) => void;
    hoverBind: {
        onMouseEnter: () => void;
        onMouseLeave: () => void;
    };
    disabled: boolean;
}) {
    const color = useColorField(
        field,
        value,
        SCHOOL_THEME_DEFAULTS[field],
        setData,
    );

    const error = color.clientError ?? serverError;

    return (
        <Field label={label} error={error}>
            <div
                className="rounded-xl border bg-card p-4 transition-colors hover:border-primary/40"
                {...hoverBind}
            >
                <div className="flex items-start gap-3">
                    <label
                        className="relative mt-0.5 size-11 shrink-0 cursor-pointer overflow-hidden rounded-lg border shadow-sm ring-1 ring-black/5"
                        title={`Choose ${label.toLowerCase()}`}
                    >
                        <span
                            className="absolute inset-0"
                            style={{
                                backgroundColor: color.cssColor,
                            }}
                        />

                        <input
                            type="color"
                            value={color.cssColor}
                            disabled={disabled}
                            onChange={(event) =>
                                setData(field, event.target.value.toUpperCase())
                            }
                            className="absolute inset-0 size-full cursor-pointer opacity-0"
                            aria-label={`${label} color picker`}
                        />
                    </label>

                    <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                name={field}
                                className={`${inputClass} min-w-0 font-mono text-xs uppercase`}
                                value={value}
                                disabled={disabled}
                                onChange={(event) =>
                                    color.setRaw(event.target.value)
                                }
                                onBlur={(event) =>
                                    color.normalize(event.target.value)
                                }
                                placeholder={SCHOOL_THEME_DEFAULTS[field]}
                                maxLength={7}
                                spellCheck={false}
                                aria-label={`${label} hexadecimal value`}
                            />

                            <span
                                className="hidden shrink-0 rounded-md px-2 py-2 font-mono text-xs font-semibold ring-1 ring-black/10 sm:inline-flex"
                                style={{
                                    backgroundColor: color.cssColor,
                                    color: color.foreground,
                                }}
                                title="Automatic text contrast"
                            >
                                Aa
                            </span>

                            <button
                                type="button"
                                disabled={disabled}
                                onClick={color.reset}
                                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                                title="Reset to institutional default"
                                aria-label={`Reset ${label}`}
                            >
                                <RotateCcw className="size-4" />
                            </button>
                        </div>

                        <p className="text-xs leading-relaxed text-muted-foreground">
                            {description}
                        </p>
                    </div>
                </div>
            </div>
        </Field>
    );
}

/* -------------------------------------------------------------------------- */
/* Theme Preview                                                              */
/* -------------------------------------------------------------------------- */

function ThemePreview({ live }: { live: ReturnType<typeof useLiveTheme> }) {
    const { colors, foregrounds, wrapperStyle } = live;

    return (
        <div
            className="overflow-hidden rounded-xl border shadow-sm"
            style={wrapperStyle}
        >
            <div
                className="flex items-center gap-2 border-b px-4 py-3"
                style={{
                    backgroundColor: colors.primary,
                    borderColor: colors.secondary,
                    color: foregrounds.primary,
                }}
            >
                <span
                    className="size-2.5 rounded-full"
                    style={{
                        backgroundColor: colors.accent,
                    }}
                />

                <span className="text-sm font-semibold">School Portal</span>

                <span className="ml-auto text-xs opacity-80">Dashboard</span>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
                <div>
                    <p className="text-base font-semibold">
                        Welcome back, Alex
                    </p>

                    <p className="mt-1 text-xs opacity-70">
                        Here's what's happening in your institution today.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {[
                        {
                            label: "Primary",
                            background: colors.primary,
                            foreground: foregrounds.primary,
                        },
                        {
                            label: "Secondary",
                            background: colors.secondary,
                            foreground: foregrounds.secondary,
                        },
                        {
                            label: "Accent",
                            background: colors.accent,
                            foreground: foregrounds.accent,
                        },
                    ].map((item) => (
                        <span
                            key={item.label}
                            className="rounded-lg px-3 py-2 text-xs font-medium shadow-sm"
                            style={{
                                backgroundColor: item.background,
                                color: item.foreground,
                            }}
                        >
                            {item.label}
                        </span>
                    ))}
                </div>

                <div
                    className="rounded-xl border p-4"
                    style={{
                        borderColor: colors.secondary,
                        backgroundColor: colors.background,
                    }}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">
                            Attendance
                        </span>

                        <span
                            className="rounded-full px-2.5 py-1 text-xs font-semibold"
                            style={{
                                backgroundColor: colors.accent,
                                color: foregrounds.accent,
                            }}
                        >
                            98%
                        </span>
                    </div>

                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/10">
                        <div
                            className="h-full rounded-full transition-all"
                            style={{
                                width: "98%",
                                backgroundColor: colors.primary,
                            }}
                        />
                    </div>
                </div>

                <button
                    type="button"
                    className="w-full rounded-lg px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:opacity-90"
                    style={{
                        backgroundColor: colors.primary,
                        color: foregrounds.primary,
                    }}
                >
                    View dashboard
                </button>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Layout                                                                     */
/* -------------------------------------------------------------------------- */

SchoolThemeEdit.layout = {
    breadcrumbs: [
        {
            title: "School Theme",
            href: schoolThemeIndex().url,
        },
    ],
};
