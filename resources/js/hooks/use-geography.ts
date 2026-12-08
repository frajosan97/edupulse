
import { useEffect, useState } from "react";
import axios from "axios";

import type { GeographicEntity } from "@/types/school-profile";

/*
|--------------------------------------------------------------------------
| Types
|--------------------------------------------------------------------------
*/

interface GeographyResponse {
    data: GeographicEntity[];
}

interface GeographyResource {
    data: GeographicEntity[];
    loading: boolean;
    error: string | null;
}

interface GeographyState {
    counties: GeographyResource;
    constituencies: GeographyResource;
    wards: GeographyResource;
    locations: GeographyResource;
}

/*
|--------------------------------------------------------------------------
| Initial State
|--------------------------------------------------------------------------
*/

const initialResource: GeographyResource = {
    data: [],
    loading: false,
    error: null,
};

/*
|--------------------------------------------------------------------------
| Reusable Geography Request
|--------------------------------------------------------------------------
*/

function useGeographyResource(
    url: string | null,
    errorMessage: string,
): GeographyResource {
    const [state, setState] = useState<GeographyResource>(initialResource);

    useEffect(() => {
        const controller = new AbortController();

        if (!url) {
            setState(initialResource);
            return () => controller.abort();
        }

        const load = async () => {
            setState({
                data: [],
                loading: true,
                error: null,
            });

            try {
                const response = await axios.get<GeographyResponse>(url, {
                    signal: controller.signal,
                });

                setState({
                    data: response.data.data,
                    loading: false,
                    error: null,
                });
            } catch (exception) {
                if (controller.signal.aborted) {
                    return;
                }

                console.error("Geography request failed:", exception);

                setState({
                    data: [],
                    loading: false,
                    error: errorMessage,
                });
            }
        };

        load();

        return () => controller.abort();
    }, [url, errorMessage]);

    return state;
}

/*
|--------------------------------------------------------------------------
| Geography Hook
|--------------------------------------------------------------------------
*/

export function useGeography(
    countyId: number | null,
    constituencyId: number | null,
    wardId: number | null,
) {
    /*
    |--------------------------------------------------------------------------
    | API Endpoints
    |--------------------------------------------------------------------------
    */

    const countiesUrl = "/api/geography/counties";

    const constituenciesUrl = countyId
        ? `/api/geography/counties/${countyId}/constituencies`
        : null;

    const wardsUrl = constituencyId
        ? `/api/geography/constituencies/${constituencyId}/wards`
        : null;

    const locationsUrl = wardId
        ? `/api/geography/wards/${wardId}/locations`
        : null;

    /*
    |--------------------------------------------------------------------------
    | Geography Resources
    |--------------------------------------------------------------------------
    */

    const counties = useGeographyResource(
        countiesUrl,
        "Failed to load counties.",
    );

    const constituencies = useGeographyResource(
        constituenciesUrl,
        "Failed to load constituencies.",
    );

    const wards = useGeographyResource(
        wardsUrl,
        "Failed to load wards.",
    );

    const locations = useGeographyResource(
        locationsUrl,
        "Failed to load locations.",
    );

    /*
    |--------------------------------------------------------------------------
    | Return
    |--------------------------------------------------------------------------
    */

    return {
        counties: counties.data,
        constituencies: constituencies.data,
        wards: wards.data,
        locations: locations.data,

        loading: {
            counties: counties.loading,
            constituencies: constituencies.loading,
            wards: wards.loading,
            locations: locations.loading,
        },

        errors: {
            counties: counties.error,
            constituencies: constituencies.error,
            wards: wards.error,
            locations: locations.error,
        },
    };
}
