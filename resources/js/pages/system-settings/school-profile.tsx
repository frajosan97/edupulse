import { Head, useForm } from "@inertiajs/react";
import { FormEvent } from "react";
import { Plus, Save, Trash2 } from "lucide-react";

import { Field } from "@/components/input-form-field";
import Section from "@/components/section";
import { PageHeader } from "@/components/page-header";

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

const inputClass =
    "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60";

const HIGHER_ED_TYPES = ["college", "university"];

export default function SchoolProfileEdit({
    profile,
    divisionLevels,
}: SchoolProfileEditProps) {
    const { data, setData, put, processing, errors } =
        useForm<SchoolProfileFormData>({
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
        });

    const {
        counties,
        constituencies,
        wards,
        locations,
        loading: geographyLoading,
        errors: geographyErrors,
    } = useGeography(data.county_id, data.constituency_id, data.ward_id);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        put(updateSchoolProfile(profile.id).url, {
            preserveScroll: true,
        });
    };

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

    const updateCounty = (value: string) => {
        setData((current) => ({
            ...current,
            county_id: value ? Number(value) : null,
            constituency_id: null,
            ward_id: null,
            location_id: null,
        }));
    };

    const updateConstituency = (value: string) => {
        setData((current) => ({
            ...current,
            constituency_id: value ? Number(value) : null,
            ward_id: null,
            location_id: null,
        }));
    };

    const updateWard = (value: string) => {
        setData((current) => ({
            ...current,
            ward_id: value ? Number(value) : null,
            location_id: null,
        }));
    };

    const updateLocation = (value: string) => {
        setData("location_id", value ? Number(value) : null);
    };

    return (
        <>
            <Head title="School Profile" />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
                <form onSubmit={submit} className="space-y-6">
                    <PageHeader
                        title="School Profile"
                        description="Manage your institution's identity, educational purpose, and contact information."
                        actions={
                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Save className="size-4" />
                                {processing ? "Saving..." : "Save changes"}
                            </button>
                        }
                    />

                    {/* Institution Information */}
                    <Section
                        title="Institution Information"
                        description="Basic identification and classification details."
                        size="xs"
                        className="p-5 sm:p-6"
                    >
                        <Field label="School name" error={errors.school_name}>
                            <input
                                required
                                className={inputClass}
                                value={data.school_name}
                                onChange={(e) =>
                                    setData("school_name", e.target.value)
                                }
                                placeholder="Enter institution name"
                            />
                        </Field>

                        <Field label="Abbreviation" error={errors.abbreviation}>
                            <input
                                className={inputClass}
                                value={data.abbreviation}
                                onChange={(e) =>
                                    setData("abbreviation", e.target.value)
                                }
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
                                    setData(
                                        "registration_number",
                                        e.target.value,
                                    )
                                }
                                placeholder="Registration number"
                            />
                        </Field>

                        <Field
                            label="Institution type"
                            error={errors.institution_type}
                        >
                            <select
                                required
                                className={inputClass}
                                value={data.institution_type}
                                onChange={(e) =>
                                    setData("institution_type", e.target.value)
                                }
                            >
                                <option value="">
                                    Select institution type
                                </option>
                                <option value="primary">Primary</option>
                                <option value="secondary">Secondary</option>
                                <option value="college">College</option>
                                <option value="university">University</option>
                            </select>
                        </Field>

                        {HIGHER_ED_TYPES.includes(
                            profile.institution_type as string,
                        ) && (
                            <Field
                                label="Highest division level"
                                error={errors.highest_division_level}
                                className="md:col-span-2"
                            >
                                <div className="space-y-2">
                                    <p className="text-xs text-muted-foreground">
                                        Choose the highest administrative
                                        division your institution uses. Levels
                                        below it will still appear in menus.
                                    </p>

                                    <div className="grid gap-2 sm:grid-cols-2">
                                        {divisionLevels.map((level) => {
                                            const checked =
                                                data.highest_division_level ===
                                                level.value;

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
                                                            {level.value ===
                                                                "faculty" &&
                                                                "Faculties → Schools → Departments → Programmes."}
                                                            {level.value ===
                                                                "school" &&
                                                                "Schools → Departments → Programmes."}
                                                            {level.value ===
                                                                "department" &&
                                                                "Departments → Programmes."}
                                                            {level.value ===
                                                                "programme" &&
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

                        <Field
                            label="Ownership type"
                            error={errors.ownership_type}
                        >
                            <select
                                className={inputClass}
                                value={data.ownership_type}
                                onChange={(e) =>
                                    setData("ownership_type", e.target.value)
                                }
                            >
                                <option value="">Select ownership type</option>
                                <option value="public">Public</option>
                                <option value="private">Private</option>
                                <option value="faith_based">Faith-based</option>
                                <option value="community">Community</option>
                            </select>
                        </Field>

                        <Field
                            label="Education level"
                            error={errors.education_level}
                        >
                            <input
                                className={inputClass}
                                value={data.education_level}
                                onChange={(e) =>
                                    setData("education_level", e.target.value)
                                }
                                placeholder="e.g. Basic Education, Higher Education"
                            />
                        </Field>
                    </Section>

                    {/* Mission, Vision and Core Values */}
                    <Section
                        title="Motto, Mission, Vision & Core Values"
                        description="Define the institution's purpose, long-term aspirations, and guiding principles."
                        size="xs"
                        className="p-5 sm:p-6"
                    >
                        <Field
                            label="Motto"
                            error={errors.motto}
                            className="md:col-span-2"
                        >
                            <input
                                className={inputClass}
                                value={data.motto}
                                onChange={(e) =>
                                    setData("motto", e.target.value)
                                }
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
                                onChange={(e) =>
                                    setData("mission", e.target.value)
                                }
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
                                onChange={(e) =>
                                    setData("vision", e.target.value)
                                }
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
                                    <div
                                        key={index}
                                        className="flex items-center gap-2"
                                    >
                                        <input
                                            className={inputClass}
                                            value={value}
                                            onChange={(e) =>
                                                updateCoreValue(
                                                    index,
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={`Core value ${index + 1}`}
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeCoreValue(index)
                                            }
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
                    </Section>

                    {/* Contact Information */}
                    <Section
                        title="Contact Information"
                        description="Official communication details for your institution."
                        size="xs"
                        className="p-5 sm:p-6"
                    >
                        <Field label="Email address" error={errors.email}>
                            <input
                                type="email"
                                className={inputClass}
                                value={data.email}
                                onChange={(e) =>
                                    setData("email", e.target.value)
                                }
                                placeholder="info@school.ac.ke"
                            />
                        </Field>

                        <Field label="Phone number" error={errors.phone}>
                            <input
                                type="tel"
                                className={inputClass}
                                value={data.phone}
                                onChange={(e) =>
                                    setData("phone", e.target.value)
                                }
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
                                onChange={(e) =>
                                    setData("website", e.target.value)
                                }
                                placeholder="https://www.school.ac.ke"
                            />
                        </Field>
                    </Section>

                    {/* Location */}
                    <Section
                        title="Location & Address"
                        description="Select your institution's administrative location and provide its physical and postal address."
                        size="xs"
                        className="p-5 sm:p-6"
                    >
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

                        <Field
                            label="Constituency"
                            error={errors.constituency_id}
                        >
                            <select
                                className={inputClass}
                                value={data.constituency_id ?? ""}
                                onChange={(e) =>
                                    updateConstituency(e.target.value)
                                }
                                disabled={
                                    !data.county_id ||
                                    geographyLoading.constituencies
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
                                    <option
                                        key={constituency.id}
                                        value={constituency.id}
                                    >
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
                                disabled={
                                    !data.constituency_id ||
                                    geographyLoading.wards
                                }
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
                                onChange={(e) => updateLocation(e.target.value)}
                                disabled={
                                    !data.ward_id || geographyLoading.locations
                                }
                            >
                                <option value="">
                                    {!data.ward_id
                                        ? "Select a ward first"
                                        : geographyLoading.locations
                                          ? "Loading locations..."
                                          : "Select location"}
                                </option>

                                {locations.map((location) => (
                                    <option
                                        key={location.id}
                                        value={location.id}
                                    >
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

                        <Field
                            label="Physical address"
                            error={errors.physical_address}
                        >
                            <input
                                className={inputClass}
                                value={data.physical_address}
                                onChange={(e) =>
                                    setData("physical_address", e.target.value)
                                }
                                placeholder="Street, road or building"
                            />
                        </Field>

                        <Field
                            label="Postal address"
                            error={errors.postal_address}
                        >
                            <input
                                className={inputClass}
                                value={data.postal_address}
                                onChange={(e) =>
                                    setData("postal_address", e.target.value)
                                }
                                placeholder="P.O. Box"
                            />
                        </Field>

                        <Field label="Postal code" error={errors.postal_code}>
                            <input
                                className={inputClass}
                                value={data.postal_code}
                                onChange={(e) =>
                                    setData("postal_code", e.target.value)
                                }
                                placeholder="Postal code"
                            />
                        </Field>
                    </Section>
                </form>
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
