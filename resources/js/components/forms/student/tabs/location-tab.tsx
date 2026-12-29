import { MapPin } from "lucide-react";
import { useCallback, useMemo } from "react";

import { FormSelect, selectValue } from "@/components/ui/form-select";
import type { RSOption } from "@/components/ui/form-select";
import { Field } from "@/components/input-form-field";
import { FormSection } from "@/components/forms/components";

import { useGeography } from "@/hooks/use-geography";
import type { GeographicEntity } from "@/types/school-profile";

import type { TabSharedProps } from "@/types/student-form";

function toGeoOptions(entities: GeographicEntity[]): RSOption<number>[] {
    return entities.map((entity) => ({
        value: entity.id,
        label: entity.name,
    }));
}

export function LocationTab({ data, errors, setData, patch }: TabSharedProps) {
    const geography = useGeography(
        data.county_id,
        data.constituency_id,
        data.ward_id,
    );

    const countyOptions = useMemo(
        () => toGeoOptions(geography.counties),
        [geography.counties],
    );
    const constituencyOptions = useMemo(
        () => toGeoOptions(geography.constituencies),
        [geography.constituencies],
    );
    const wardOptions = useMemo(
        () => toGeoOptions(geography.wards),
        [geography.wards],
    );
    const locationOptions = useMemo(
        () => toGeoOptions(geography.locations),
        [geography.locations],
    );

    const countyOption =
        countyOptions.find((o) => o.value === data.county_id) ?? null;
    const constituencyOption =
        constituencyOptions.find((o) => o.value === data.constituency_id) ??
        null;
    const wardOption =
        wardOptions.find((o) => o.value === data.ward_id) ?? null;
    const locationOption =
        locationOptions.find((o) => o.value === data.location_id) ?? null;

    const geographyError =
        geography.errors.counties ??
        geography.errors.constituencies ??
        geography.errors.wards ??
        geography.errors.locations;

    const handleCountyChange = useCallback(
        (value: number | null) => {
            patch({
                county_id: value,
                constituency_id: null,
                ward_id: null,
                location_id: null,
            });
        },
        [patch],
    );

    const handleConstituencyChange = useCallback(
        (value: number | null) => {
            patch({
                constituency_id: value,
                ward_id: null,
                location_id: null,
            });
        },
        [patch],
    );

    const handleWardChange = useCallback(
        (value: number | null) => {
            patch({ ward_id: value, location_id: null });
        },
        [patch],
    );

    return (
        <FormSection
            icon={MapPin}
            title="Location"
            description="Optional — used for zoning, transport & reporting"
        >
            <Field label="County" error={errors.county_id} hint="Optional.">
                <FormSelect<RSOption<number>>
                    id="county_id"
                    usePortal
                    isClearable
                    isSearchable
                    isLoading={geography.loading.counties}
                    options={countyOptions}
                    value={countyOption}
                    onChange={(option) =>
                        handleCountyChange(selectValue(option) ?? null)
                    }
                />
            </Field>

            <Field
                label="Constituency"
                error={errors.constituency_id}
                hint={data.county_id ? "Optional." : "Select a county first."}
            >
                <FormSelect<RSOption<number>>
                    id="constituency_id"
                    usePortal
                    isClearable
                    isSearchable
                    isDisabled={!data.county_id}
                    isLoading={geography.loading.constituencies}
                    options={constituencyOptions}
                    value={constituencyOption}
                    onChange={(option) =>
                        handleConstituencyChange(selectValue(option) ?? null)
                    }
                />
            </Field>

            <Field
                label="Ward"
                error={errors.ward_id}
                hint={
                    data.constituency_id
                        ? "Optional."
                        : "Select a constituency first."
                }
            >
                <FormSelect<RSOption<number>>
                    id="ward_id"
                    usePortal
                    isClearable
                    isSearchable
                    isDisabled={!data.constituency_id}
                    isLoading={geography.loading.wards}
                    options={wardOptions}
                    value={wardOption}
                    onChange={(option) =>
                        handleWardChange(selectValue(option) ?? null)
                    }
                />
            </Field>

            <Field
                label="Location"
                error={errors.location_id}
                hint={data.ward_id ? "Optional." : "Select a ward first."}
            >
                <FormSelect<RSOption<number>>
                    id="location_id"
                    usePortal
                    isClearable
                    isSearchable
                    isDisabled={!data.ward_id}
                    isLoading={geography.loading.locations}
                    options={locationOptions}
                    value={locationOption}
                    onChange={(option) =>
                        setData("location_id", selectValue(option) ?? null)
                    }
                />
            </Field>

            {geographyError && (
                <p className="col-span-full text-xs text-destructive">
                    {geographyError}
                </p>
            )}
        </FormSection>
    );
}
