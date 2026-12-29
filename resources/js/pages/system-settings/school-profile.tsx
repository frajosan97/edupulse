import { Head, useForm } from "@inertiajs/react";
import {
    BadgeCheck,
    Building2,
    Contact,
    MapPin,
    Plus,
    Target,
    Trash2,
} from "lucide-react";
import { useCallback, useMemo, useRef, type FormEvent } from "react";

import { PageHeader } from "@/components/page-header";
import {
    FormFooter,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms/components";
import { Field } from "@/components/input-form-field";

import { useGeography } from "@/hooks/use-geography";

import {
    index as schoolProfileIndex,
    update as updateSchoolProfile,
} from "@/routes/school-profile";

import type {
    DivisionLevel,
    SchoolProfileEditProps,
    SchoolProfileFormData,
} from "@/types/school-profile";

/* -------------------------------------------------------------------------- */
/* Constants & helpers                                                        */
/* -------------------------------------------------------------------------- */

const inputClass =
    "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60";

const HIGHER_ED_TYPES = ["college", "university"];

type TabKey = "identity" | "purpose" | "contact" | "location" | "review";

type SchoolProfileFormValues = SchoolProfileFormData;

function defaultsFrom(
    profile: SchoolProfileEditProps["profile"],
): SchoolProfileFormValues {
    return {
        school_name: profile.school_name ?? "",
        abbreviation: profile.abbreviation ?? "",
        motto: profile.motto ?? "",
        registration_number: profile.registration_number ?? "",
        institution_type: profile.institution_type ?? "",
        highest_division_level: profile.highest_division_level,
        ownership_type: profile.ownership_type ?? "",
        education_level: profile.education_level ?? "",

        mission: profile.mission ?? "",
        vision: profile.vision ?? "",
        core_values: profile.core_values ?? [],

        county_id: profile.county_id ?? null,
        constituency_id: profile.constituency_id ?? null,
        ward_id: profile.ward_id ?? null,
        location_id: profile.location_id ?? null,

        physical_address: profile.physical_address ?? "",
        postal_address: profile.postal_address ?? "",
        postal_code: profile.postal_code ?? "",

        website: profile.website ?? "",
        email: profile.email ?? "",
        phone: profile.phone ?? "",
    };
}

/* -------------------------------------------------------------------------- */
/* Shared tab props                                                           */
/* -------------------------------------------------------------------------- */

interface TabProps {
    data: SchoolProfileFormValues;
    errors: Record<string, string | undefined>;
    divisionLevels: SchoolProfileEditProps["divisionLevels"];
    setData: <K extends keyof SchoolProfileFormValues>(
        field: K,
        value: SchoolProfileFormValues[K],
    ) => void;
    patch: (
        patch:
            | Partial<SchoolProfileFormValues>
            | ((
                  prev: SchoolProfileFormValues,
              ) => Partial<SchoolProfileFormValues>),
    ) => void;
}

/* -------------------------------------------------------------------------- */
/* Identity tab                                                               */
/* -------------------------------------------------------------------------- */

function IdentityTab({ data, errors, divisionLevels, setData }: TabProps) {
    return (
        <div className="grid gap-4 md:grid-cols-2">
            <Field label="School name" error={errors.school_name}>
                <input
                    required
                    className={inputClass}
                    value={data.school_name}
                    onChange={(e) => setData("school_name", e.target.value)}
                    placeholder="Enter institution name"
                />
            </Field>

            <Field label="Abbreviation" error={errors.abbreviation}>
                <input
                    className={inputClass}
                    value={data.abbreviation}
                    onChange={(e) => setData("abbreviation", e.target.value)}
                    placeholder="e.g. ABC"
                />
            </Field>

            <Field
                label="Registration number"
                error={errors.registration_number}
            >
                <input
                    className={inputClass}
                    value={data.registration_number}
                    onChange={(e) =>
                        setData("registration_number", e.target.value)
                    }
                    placeholder="Registration number"
                />
            </Field>

            <Field label="Institution type" error={errors.institution_type}>
                <select
                    required
                    className={inputClass}
                    value={data.institution_type}
                    onChange={(e) =>
                        setData("institution_type", e.target.value)
                    }
                >
                    <option value="">Select institution type</option>
                    <option value="primary">Primary</option>
                    <option value="secondary">Secondary</option>
                    <option value="college">College</option>
                    <option value="university">University</option>
                </select>
            </Field>

            {HIGHER_ED_TYPES.includes(data.institution_type as string) && (
                <Field
                    label="Highest division level"
                    error={errors.highest_division_level}
                    className="md:col-span-2"
                >
                    <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">
                            Choose the highest administrative division your
                            institution uses. Levels below it will still appear
                            in menus.
                        </p>

                        <div className="grid gap-2 sm:grid-cols-2">
                            {divisionLevels.map((level) => {
                                const checked =
                                    data.highest_division_level === level.value;

                                return (
                                    <label
                                        key={level.value}
                                        className={
                                            "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition " +
                                            (checked
                                                ? "border-primary bg-primary/5"
                                                : "border-input hover:border-primary/50")
                                        }
                                    >
                                        <input
                                            type="radio"
                                            name="highest_division_level"
                                            value={level.value}
                                            checked={checked}
                                            onChange={() =>
                                                setData(
                                                    "highest_division_level",
                                                    level.value as DivisionLevel,
                                                )
                                            }
                                            className="mt-0.5 size-4 accent-primary"
                                        />

                                        <div className="flex-1">
                                            <p className="font-medium">
                                                {level.label}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {level.value === "faculty" &&
                                                    "Faculties → Schools → Departments → Programmes."}
                                                {level.value === "school" &&
                                                    "Schools → Departments → Programmes."}
                                                {level.value === "department" &&
                                                    "Departments → Programmes."}
                                                {level.value === "programme" &&
                                                    "Programmes, Courses & Units only."}
                                            </p>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                </Field>
            )}

            <Field label="Ownership type" error={errors.ownership_type}>
                <select
                    className={inputClass}
                    value={data.ownership_type}
                    onChange={(e) => setData("ownership_type", e.target.value)}
                >
                    <option value="">Select ownership type</option>
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                    <option value="faith_based">Faith-based</option>
                    <option value="community">Community</option>
                </select>
            </Field>

            <Field label="Education level" error={errors.education_level}>
                <input
                    className={inputClass}
                    value={data.education_level}
                    onChange={(e) => setData("education_level", e.target.value)}
                    placeholder="e.g. Basic Education, Higher Education"
                />
            </Field>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Purpose tab (motto, mission, vision, core values)                          */
/* -------------------------------------------------------------------------- */

function PurposeTab({ data, errors, setData }: TabProps) {
    const addCoreValue = () => {
        setData("core_values", [...data.core_values, ""]);
    };

    const updateCoreValue = (index: number, value: string) => {
        setData(
            "core_values",
            data.core_values.map((item, i) => (i === index ? value : item)),
        );
    };

    const removeCoreValue = (index: number) => {
        setData(
            "core_values",
            data.core_values.filter((_, i) => i !== index),
        );
    };

    return (
        <div className="grid gap-4 md:grid-cols-2">
            <Field label="Motto" error={errors.motto} className="md:col-span-2">
                <input
                    className={inputClass}
                    value={data.motto}
                    onChange={(e) => setData("motto", e.target.value)}
                    placeholder="Institution motto"
                />
            </Field>

            <Field
                label="Mission"
                error={errors.mission}
                className="md:col-span-2"
            >
                <textarea
                    rows={3}
                    className={inputClass}
                    value={data.mission}
                    onChange={(e) => setData("mission", e.target.value)}
                    placeholder="Describe the institution's mission..."
                />
            </Field>

            <Field
                label="Vision"
                error={errors.vision}
                className="md:col-span-2"
            >
                <textarea
                    rows={3}
                    className={inputClass}
                    value={data.vision}
                    onChange={(e) => setData("vision", e.target.value)}
                    placeholder="Describe the institution's vision..."
                />
            </Field>

            <Field
                label="Core values"
                error={errors.core_values}
                className="md:col-span-2"
            >
                <div className="space-y-3">
                    {data.core_values.map((value, index) => (
                        <div key={index} className="flex items-center gap-2">
                            <input
                                className={inputClass}
                                value={value}
                                onChange={(e) =>
                                    updateCoreValue(index, e.target.value)
                                }
                                placeholder={`Core value ${index + 1}`}
                            />

                            <button
                                type="button"
                                onClick={() => removeCoreValue(index)}
                                className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-input text-muted-foreground transition hover:border-destructive hover:text-destructive"
                                aria-label={`Remove core value ${index + 1}`}
                            >
                                <Trash2 className="size-4" />
                            </button>

                            {errors[
                                `core_values.${index}` as keyof typeof errors
                            ] && (
                                <span className="text-xs text-destructive">
                                    {
                                        errors[
                                            `core_values.${index}` as keyof typeof errors
                                        ]
                                    }
                                </span>
                            )}
                        </div>
                    ))}

                    <button
                        type="button"
                        onClick={addCoreValue}
                        className="inline-flex items-center gap-2 rounded-lg border border-dashed border-input px-3 py-2 text-sm font-medium text-muted-foreground transition hover:border-primary hover:text-primary"
                    >
                        <Plus className="size-4" />
                        Add core value
                    </button>
                </div>
            </Field>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Contact tab                                                                */
/* -------------------------------------------------------------------------- */

function ContactTab({ data, errors, setData }: TabProps) {
    return (
        <div className="grid gap-4 md:grid-cols-2">
            <Field label="Email address" error={errors.email}>
                <input
                    type="email"
                    className={inputClass}
                    value={data.email}
                    onChange={(e) => setData("email", e.target.value)}
                    placeholder="info@school.ac.ke"
                />
            </Field>

            <Field label="Phone number" error={errors.phone}>
                <input
                    type="tel"
                    className={inputClass}
                    value={data.phone}
                    onChange={(e) => setData("phone", e.target.value)}
                    placeholder="+254..."
                />
            </Field>

            <Field
                label="Website"
                error={errors.website}
                className="md:col-span-2"
            >
                <input
                    type="url"
                    className={inputClass}
                    value={data.website}
                    onChange={(e) => setData("website", e.target.value)}
                    placeholder="https://www.school.ac.ke"
                />
            </Field>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Location tab                                                               */
/* -------------------------------------------------------------------------- */

function LocationTab({ data, errors, setData, patch }: TabProps) {
    const {
        counties,
        constituencies,
        wards,
        locations,
        loading: geographyLoading,
        errors: geographyErrors,
    } = useGeography(data.county_id, data.constituency_id, data.ward_id);

    const updateCounty = (value: string) => {
        patch({
            county_id: value ? Number(value) : null,
            constituency_id: null,
            ward_id: null,
            location_id: null,
        });
    };

    const updateConstituency = (value: string) => {
        patch({
            constituency_id: value ? Number(value) : null,
            ward_id: null,
            location_id: null,
        });
    };

    const updateWard = (value: string) => {
        patch({
            ward_id: value ? Number(value) : null,
            location_id: null,
        });
    };

    return (
        <div className="grid gap-4 md:grid-cols-2">
            <Field label="County" error={errors.county_id}>
                <select
                    className={inputClass}
                    value={data.county_id ?? ""}
                    onChange={(e) => updateCounty(e.target.value)}
                    disabled={geographyLoading.counties}
                >
                    <option value="">
                        {geographyLoading.counties
                            ? "Loading counties..."
                            : "Select county"}
                    </option>

                    {counties.map((county) => (
                        <option key={county.id} value={county.id}>
                            {county.name}
                        </option>
                    ))}
                </select>

                {geographyErrors.counties && (
                    <p className="mt-1 text-xs text-destructive">
                        {geographyErrors.counties}
                    </p>
                )}
            </Field>

            <Field label="Constituency" error={errors.constituency_id}>
                <select
                    className={inputClass}
                    value={data.constituency_id ?? ""}
                    onChange={(e) => updateConstituency(e.target.value)}
                    disabled={
                        !data.county_id || geographyLoading.constituencies
                    }
                >
                    <option value="">
                        {!data.county_id
                            ? "Select a county first"
                            : geographyLoading.constituencies
                              ? "Loading constituencies..."
                              : "Select constituency"}
                    </option>

                    {constituencies.map((constituency) => (
                        <option key={constituency.id} value={constituency.id}>
                            {constituency.name}
                        </option>
                    ))}
                </select>

                {geographyErrors.constituencies && (
                    <p className="mt-1 text-xs text-destructive">
                        {geographyErrors.constituencies}
                    </p>
                )}
            </Field>

            <Field label="Ward" error={errors.ward_id}>
                <select
                    className={inputClass}
                    value={data.ward_id ?? ""}
                    onChange={(e) => updateWard(e.target.value)}
                    disabled={!data.constituency_id || geographyLoading.wards}
                >
                    <option value="">
                        {!data.constituency_id
                            ? "Select a constituency first"
                            : geographyLoading.wards
                              ? "Loading wards..."
                              : "Select ward"}
                    </option>

                    {wards.map((ward) => (
                        <option key={ward.id} value={ward.id}>
                            {ward.name}
                        </option>
                    ))}
                </select>

                {geographyErrors.wards && (
                    <p className="mt-1 text-xs text-destructive">
                        {geographyErrors.wards}
                    </p>
                )}
            </Field>

            <Field label="Location" error={errors.location_id}>
                <select
                    className={inputClass}
                    value={data.location_id ?? ""}
                    onChange={(e) =>
                        setData(
                            "location_id",
                            e.target.value ? Number(e.target.value) : null,
                        )
                    }
                    disabled={!data.ward_id || geographyLoading.locations}
                >
                    <option value="">
                        {!data.ward_id
                            ? "Select a ward first"
                            : geographyLoading.locations
                              ? "Loading locations..."
                              : "Select location"}
                    </option>

                    {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                            {location.name}
                        </option>
                    ))}
                </select>

                {geographyErrors.locations && (
                    <p className="mt-1 text-xs text-destructive">
                        {geographyErrors.locations}
                    </p>
                )}
            </Field>

            <Field label="Physical address" error={errors.physical_address}>
                <input
                    className={inputClass}
                    value={data.physical_address}
                    onChange={(e) =>
                        setData("physical_address", e.target.value)
                    }
                    placeholder="Street, road or building"
                />
            </Field>

            <Field label="Postal address" error={errors.postal_address}>
                <input
                    className={inputClass}
                    value={data.postal_address}
                    onChange={(e) => setData("postal_address", e.target.value)}
                    placeholder="P.O. Box"
                />
            </Field>

            <Field label="Postal code" error={errors.postal_code}>
                <input
                    className={inputClass}
                    value={data.postal_code}
                    onChange={(e) => setData("postal_code", e.target.value)}
                    placeholder="Postal code"
                />
            </Field>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Review tab                                                                 */
/* -------------------------------------------------------------------------- */

function ReviewTab({ data }: TabProps) {
    const rows: Array<[string, string]> = [
        ["School name", data.school_name || "—"],
        ["Abbreviation", data.abbreviation || "—"],
        ["Registration number", data.registration_number || "—"],
        ["Institution type", data.institution_type || "—"],
        ["Highest division level", data.highest_division_level],
        ["Ownership type", data.ownership_type || "—"],
        ["Education level", data.education_level || "—"],
        ["Motto", data.motto || "—"],
        ["Mission", data.mission || "—"],
        ["Vision", data.vision || "—"],
        ["Core values", data.core_values.filter(Boolean).join(", ") || "—"],
        ["Email", data.email || "—"],
        ["Phone", data.phone || "—"],
        ["Website", data.website || "—"],
        ["Physical address", data.physical_address || "—"],
        ["Postal address", data.postal_address || "—"],
        ["Postal code", data.postal_code || "—"],
    ];

    return (
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
                Review the details below before saving your school profile.
            </p>

            <dl className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
                {rows.map(([label, value]) => (
                    <div key={label} className="space-y-1">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            {label}
                        </dt>
                        <dd className="text-sm text-foreground break-words">
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Main component                                                             */
/* -------------------------------------------------------------------------- */

export default function SchoolProfileEdit({
    profile,
    divisionLevels,
}: SchoolProfileEditProps) {
    const { data, setData, put, processing, errors } =
        useForm<SchoolProfileFormValues>(defaultsFrom(profile));

    const submittedOnce = useRef(false);

    const setField = useCallback(
        <K extends keyof SchoolProfileFormValues>(
            field: K,
            value: SchoolProfileFormValues[K],
        ) => {
            setData(field, value as Parameters<typeof setData<K>>[1]);
        },
        [setData],
    );

    const patchFields = useCallback(
        (
            patch:
                | Partial<SchoolProfileFormValues>
                | ((
                      prev: SchoolProfileFormValues,
                  ) => Partial<SchoolProfileFormValues>),
        ) => {
            setData((prev) => {
                const delta = typeof patch === "function" ? patch(prev) : patch;
                return { ...prev, ...delta };
            });
        },
        [setData],
    );

    /* ---------------------------------------------------------------------- */
    /* Tabs                                                                   */
    /* ---------------------------------------------------------------------- */

    const tabs = useMemo<FormTab<TabKey>[]>(
        () => [
            {
                key: "identity",
                label: "Identity",
                description: "Name, type & classification",
                icon: Building2,
            },
            {
                key: "purpose",
                label: "Purpose",
                description: "Motto, mission, vision & values",
                icon: Target,
            },
            {
                key: "contact",
                label: "Contact",
                description: "Email, phone & website",
                icon: Contact,
            },
            {
                key: "location",
                label: "Location",
                description: "County, constituency, ward & address",
                icon: MapPin,
            },
            {
                key: "review",
                label: "Review",
                description: "Confirm before saving",
                icon: BadgeCheck,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Validation errors → per-tab flags                                      */
    /* ---------------------------------------------------------------------- */

    const errorMap = useMemo<Partial<Record<TabKey, boolean>>>(() => {
        const keys = Object.keys(errors as Record<string, unknown>);

        const has = (fields: string[]) =>
            fields.some((field) => keys.includes(field));

        return {
            identity: has([
                "school_name",
                "abbreviation",
                "registration_number",
                "institution_type",
                "highest_division_level",
                "ownership_type",
                "education_level",
            ]),

            purpose: keys.some(
                (key) =>
                    key === "core_values" ||
                    key.startsWith("core_values.") ||
                    ["motto", "mission", "vision"].includes(key),
            ),

            contact: has(["email", "phone", "website"]),

            location: has([
                "county_id",
                "constituency_id",
                "ward_id",
                "location_id",
                "physical_address",
                "postal_address",
                "postal_code",
            ]),

            review: false,
        };
    }, [errors]);

    const [tab, setTab] = useTabbedForm(
        tabs,
        "identity",
        errorMap,
        processing,
        submittedOnce,
    );

    /* ---------------------------------------------------------------------- */
    /* Tab index + navigation                                                 */
    /* ---------------------------------------------------------------------- */

    const currentIndex = useMemo(
        () => tabs.findIndex((t) => t.key === tab),
        [tabs, tab],
    );
    const isFirst = currentIndex === 0;
    const isLast = currentIndex === tabs.length - 1;

    const goPrevious = useCallback(() => {
        if (!isFirst) setTab(tabs[currentIndex - 1].key);
    }, [isFirst, currentIndex, tabs, setTab]);

    const goNext = useCallback(() => {
        if (!isLast) setTab(tabs[currentIndex + 1].key);
    }, [isLast, currentIndex, tabs, setTab]);

    /* ---------------------------------------------------------------------- */
    /* Submit                                                                 */
    /* ---------------------------------------------------------------------- */

    const handleSubmit = useCallback(
        (event?: FormEvent<HTMLFormElement>) => {
            event?.preventDefault();
            submittedOnce.current = true;

            put(updateSchoolProfile(profile.id).url, {
                preserveScroll: true,
            });
        },
        [put, profile.id],
    );

    /* ---------------------------------------------------------------------- */
    /* Shared tab props                                                       */
    /* ---------------------------------------------------------------------- */

    const shared: TabProps = {
        data,
        errors: errors as Record<string, string | undefined>,
        divisionLevels,
        setData: setField,
        patch: patchFields,
    };

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="School Profile" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="School Profile"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Building2 className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage your institution's identity, purpose, contact
                            details, and location.
                        </p>
                    }
                    backHref={schoolProfileIndex().url}
                />

                <TabbedForm
                    tabs={tabs}
                    active={tab}
                    onSelect={setTab}
                    errorMap={errorMap}
                    onSubmit={handleSubmit}
                    footer={
                        <FormFooter
                            currentIndex={currentIndex}
                            totalTabs={tabs.length}
                            isFirst={isFirst}
                            isLast={isLast}
                            processing={processing}
                            submitLabel="Save changes"
                            processingLabel="Saving…"
                            onPrevious={goPrevious}
                            onNext={goNext}
                            onSubmit={() => handleSubmit()}
                        />
                    }
                >
                    {tab === "identity" && <IdentityTab {...shared} />}

                    {tab === "purpose" && <PurposeTab {...shared} />}

                    {tab === "contact" && <ContactTab {...shared} />}

                    {tab === "location" && <LocationTab {...shared} />}

                    {tab === "review" && <ReviewTab {...shared} />}
                </TabbedForm>
            </div>
        </>
    );
}

SchoolProfileEdit.layout = {
    breadcrumbs: [
        {
            title: "School Profile",
            href: schoolProfileIndex().url,
        },
    ],
};
