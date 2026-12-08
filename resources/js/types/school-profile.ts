export interface GeographicEntity {
    id: number;
    code: string;
    name: string;
}

export type DivisionLevel = "faculty" | "school" | "department" | "programme";

export interface DivisionLevelOption {
    value: DivisionLevel;
    label: string;
}

export interface SchoolProfile {
    id: number;

    // Institutional identity
    school_name: string | null;
    abbreviation: string | null;
    registration_number: string | null;

    // Institution classification
    institution_type: string | null;
    highest_division_level: DivisionLevel;
    ownership_type: string | null;
    education_level: string | null;

    // Institutional information
    motto: string | null;
    mission: string | null;
    vision: string | null;
    core_values: string[];

    // Geographic relationships
    county_id: number | null;
    constituency_id: number | null;
    ward_id: number | null;
    location_id: number | null;

    county: GeographicEntity | null;
    constituency: GeographicEntity | null;
    ward: GeographicEntity | null;
    location: GeographicEntity | null;

    // Physical and postal addresses
    physical_address: string | null;
    postal_address: string | null;
    postal_code: string | null;

    // Contact information
    website: string | null;
    email: string | null;
    phone: string | null;

    // Additional information
    extra?: Record<string, unknown>;
}

export interface SchoolProfileFormData {
    // Institutional identity
    school_name: string;
    abbreviation: string;
    registration_number: string;

    // Institution classification
    institution_type: string;
    highest_division_level: DivisionLevel;
    ownership_type: string;
    education_level: string;

    // Institutional information
    motto: string;
    mission: string;
    vision: string;
    core_values: string[];

    // Geographic relationships
    county_id: number | null;
    constituency_id: number | null;
    ward_id: number | null;
    location_id: number | null;

    // Physical and postal addresses
    physical_address: string;
    postal_address: string;
    postal_code: string;

    // Contact information
    website: string;
    email: string;
    phone: string;
}

export interface SchoolProfileEditProps {
    profile: SchoolProfile;
    divisionLevels: DivisionLevelOption[];
}