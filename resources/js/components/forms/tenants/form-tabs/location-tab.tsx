import { useMemo } from "react";
import { MapPin } from "lucide-react";

import { Field } from "@/components/input-form-field";
import {
    findOption,
    FormSelect,
    selectValue,
    toOptions,
    type RSOption,
} from "@/components/ui/form-select";

import type { LocationRef, TenantFormPayload } from "@/types/tenant";

interface LocationOption extends LocationRef {
    county_id?: number;
    constituency_id?: number;
}

interface Props {
    data: TenantFormPayload;
    errors: Record<string, string | undefined>;
    setData: {
        <K extends keyof TenantFormPayload>(
            key: K,
            value: TenantFormPayload[K],
        ): void;
        (updater: (data: TenantFormPayload) => TenantFormPayload): void;
    };
    counties: LocationOption[];
    constituencies: LocationOption[];
    wards: LocationOption[];
}

export function LocationTab({
    data,
    errors,
    setData,
    counties,
    constituencies,
    wards,
}: Props) {
    const countyOptions = useMemo(
        () => toOptions(counties, "id", "name"),
        [counties],
    );

    const constituencyOptions = useMemo(
        () =>
            toOptions(
                constituencies.filter(
                    (item) => item.county_id === data.county_id,
                ),
                "id",
                "name",
            ),
        [constituencies, data.county_id],
    );

    const wardOptions = useMemo(
        () =>
            toOptions(
                wards.filter(
                    (item) => item.constituency_id === data.constituency_id,
                ),
                "id",
                "name",
            ),
        [wards, data.constituency_id],
    );

    return (
        <section className="rounded-xl border bg-card p-4">
            <div className="mb-4 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                <h2 className="font-semibold">Location</h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="County" error={errors.county_id}>
                    <FormSelect<RSOption<number>>
                        usePortal
                        isSearchable
                        isClearable
                        placeholder="Select county..."
                        options={countyOptions}
                        value={findOption(data.county_id, countyOptions)}
                        onChange={(option) => {
                            const countyId = selectValue(option);

                            setData((current) => ({
                                ...current,
                                county_id: countyId,
                                constituency_id: null,
                                ward_id: null,
                            }));
                        }}
                    />
                </Field>

                <Field label="Constituency" error={errors.constituency_id}>
                    <FormSelect<RSOption<number>>
                        usePortal
                        isSearchable
                        isClearable
                        isDisabled={data.county_id == null}
                        placeholder="Select constituency..."
                        options={constituencyOptions}
                        value={findOption(
                            data.constituency_id,
                            constituencyOptions,
                        )}
                        onChange={(option) => {
                            const constituencyId = selectValue(option);

                            setData((current) => ({
                                ...current,
                                constituency_id: constituencyId,
                                ward_id: null,
                            }));
                        }}
                    />
                </Field>

                <Field label="Ward" error={errors.ward_id}>
                    <FormSelect<RSOption<number>>
                        usePortal
                        isSearchable
                        isClearable
                        isDisabled={data.constituency_id == null}
                        placeholder="Select ward..."
                        options={wardOptions}
                        value={findOption(data.ward_id, wardOptions)}
                        onChange={(option) =>
                            setData("ward_id", selectValue(option))
                        }
                    />
                </Field>
            </div>
        </section>
    );
}
