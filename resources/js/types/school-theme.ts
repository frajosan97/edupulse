export interface SchoolTheme {
    id: number;
    name: string;
    primary_color: string;
    secondary_color: string;
    accent_color: string | null;
    text_color: string | null;
    background_color: string | null;
    font_family: string | null;
    settings: Record<string, unknown>;
    css_variables: string;
    updated_at: string | null;
}

export interface SchoolThemeFormData {
    name: string;
    primary_color: string;
    secondary_color: string;
    accent_color: string;
    text_color: string;
    background_color: string;
    font_family: string;
}

export interface SchoolThemeEditProps {
    theme: SchoolTheme;
}