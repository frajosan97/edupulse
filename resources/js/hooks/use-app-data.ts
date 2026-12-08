import { useEffect } from "react";
import { usePage } from "@inertiajs/react";
import type { EducationLevel } from "@/lib/nav-items";
import type { DivisionLevel } from "@/types/school-profile";

/* -------------------------------------------------------------------------- */
/* Application context                                                        */
/* -------------------------------------------------------------------------- */

export interface AppContact {
    name: string;
    abbreviation: string;
    phone: string;
    email: string;
    address: string;
    motto: string;
    mission: string;
    vision: string;
    core_values: string[];
    description: string;
}

export interface AppOtherImages {
    avatar: string;
    analytics: string;
    finance: string;
    sms: string;
    elearning: string;
    contact: string;
}

export interface AppImages {
    logo: string;
    welcome: string;
    background: string;
    stamp: string;
    signature: string;
    empty_state_img: string;
    others: AppOtherImages;
}

/* -------------------------------------------------------------------------- */
/* Application theme                                                          */
/* -------------------------------------------------------------------------- */

export interface AppTheme {
    primary_color: string;
    secondary_color: string;
    accent_color: string;
    text_color: string;
    background_color: string;
    font_family: string;
    css_variables: string;
}

export interface SystemPortal {
    name: string;
    url: string;
    icon: string;
}

export interface Tenant {
    id: string | number;
    name: string;
    institution_type?: EducationLevel | null;
    [key: string]: unknown;
}

/* -------------------------------------------------------------------------- */
/* Tenant modules                                                             */
/* -------------------------------------------------------------------------- */

export type ModuleStatus =
    | "active"
    | "inactive"
    | "suspended"
    | "cancelled"
    | string;

export interface TenantModule {
    id: number | string;
    name: string;
    slug: string;
    description?: string | null;

    status: ModuleStatus;
    student_count: number | null;
    billing_cycle: string | null;

    activated_at: string | null;
    expires_at: string | null;
    billing_start_date: string | null;
    billing_end_date: string | null;
}

/* -------------------------------------------------------------------------- */
/* Dashboard statistics and slides                                            */
/* -------------------------------------------------------------------------- */

export interface AppStat {
    title: string;
    to: number | string;
    suffix: string;
    icon: string;
}

export interface AppSlideStat {
    icon: string;
    label: string;
    value: string;
}

export interface AppSlide {
    id?: number | string;
    title: string;
    text: string;
    cta: string;
    href: string;
    image: string;
    open_in_new_tab?: boolean;
    background_overlay?: string | null;
    stat?: AppSlideStat;
}

/* -------------------------------------------------------------------------- */
/* Application data                                                           */
/* -------------------------------------------------------------------------- */

export interface AppContextData {
    platform_name?: string;

    highest_division_level: DivisionLevel;
    institution_type?: string | null;

    contacts: AppContact;
    images: AppImages;
    themes: AppTheme;
    system_portals: SystemPortal[];
    modules: TenantModule[];
    stats_data?: AppStat[];
    slides?: AppSlide[];
}

export interface AppContext {
    is_landlord: boolean;
    tenant: Tenant | null;
    current_module: string | null;
    primary_domain: string | null;
    data: AppContextData;
}

/* -------------------------------------------------------------------------- */
/* Authentication and Inertia props                                           */
/* -------------------------------------------------------------------------- */

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    [key: string]: unknown;
}

export interface FlashMessages {
    success: string | null;
    error: string | null;
}

export interface PageProps {
    name: string;
    auth: {
        user: AuthUser | null;
    };
    sidebarOpen: boolean;
    context: AppContext;
    flash: FlashMessages;
    [key: string]: unknown;
}

/* -------------------------------------------------------------------------- */
/* Computed theme snapshot                                                    */
/* -------------------------------------------------------------------------- */

interface ThemeSnapshot {
    primary: string;
    primaryForeground: string;
    secondary: string;
    secondaryForeground: string;
    accent: string;
    accentForeground: string;
    fontFamily: string;
}

declare global {
    interface Window {
        __THEME__?: ThemeSnapshot;
    }
}

/* -------------------------------------------------------------------------- */
/* Apply tenant theme                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Apply CSS variables generated by SchoolTheme.
 *
 * The server-rendered style element is reused so the theme is not
 * duplicated and its position in the stylesheet cascade is preserved.
 */
function applyTheme(cssVariables: string): void {
    let style = document.getElementById(
        "tenant-theme-variables",
    ) as HTMLStyleElement | null;

    if (cssVariables) {
        if (!style) {
            style = document.createElement("style");
            style.id = "tenant-theme-variables";
            document.head.appendChild(style);
        }

        if (style.textContent !== cssVariables) {
            style.textContent = cssVariables;
        }
    } else {
        style?.remove();
    }

    const computed = window.getComputedStyle(
        document.documentElement,
    );

    window.__THEME__ = {
        primary: computed.getPropertyValue("--primary").trim(),
        primaryForeground: computed
            .getPropertyValue("--primary-foreground")
            .trim(),

        secondary: computed.getPropertyValue("--secondary").trim(),
        secondaryForeground: computed
            .getPropertyValue("--secondary-foreground")
            .trim(),

        accent: computed.getPropertyValue("--accent").trim(),
        accentForeground: computed
            .getPropertyValue("--accent-foreground")
            .trim(),

        fontFamily: computed
            .getPropertyValue("--tenant-font-family")
            .trim(),
    };
}

/* -------------------------------------------------------------------------- */
/* Application hook                                                           */
/* -------------------------------------------------------------------------- */

export function useAppData() {
    const { props } = usePage<PageProps>();

    const { context } = props;
    const { data } = context;

    const platformName = data.platform_name ?? props.name ?? "";

    const highestDivisionLevel: DivisionLevel =
        data.highest_division_level ?? "faculty";

    const themes = data.themes;
    const cssVariables = themes?.css_variables ?? "";

    /* Apply tenant branding */

    useEffect(() => {
        applyTheme(cssVariables);
    }, [cssVariables]);

    /* Modules */

    const modules = data.modules ?? [];

    const moduleSlugs = modules.map((module) => module.slug);

    const hasModule = (slug: string): boolean =>
        moduleSlugs.includes(slug);

    const getModule = (slug: string): TenantModule | undefined =>
        modules.find((module) => module.slug === slug);

    return {
        context,

        isLandlord: context.is_landlord,
        tenant: context.tenant,
        currentModule: context.current_module,
        primaryDomain: context.primary_domain ?? null,

        platformName,

        highestDivisionLevel,
        institutionType: data.institution_type ?? null,

        contacts: data.contacts,
        images: data.images,
        themes,

        systemPortals: data.system_portals ?? [],
        statsData: data.stats_data ?? [],
        slides: data.slides ?? [],

        modules,
        moduleSlugs,
        hasModule,
        getModule,

        user: props.auth.user,
        flash: props.flash,
        sidebarOpen: props.sidebarOpen,

        props,
    };
}

export default useAppData;