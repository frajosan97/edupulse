
import { useEffect } from "react";
import { usePage } from "@inertiajs/react";

/* ------------------------------------------------------------------ */
/* Core context shapes                                                 */
/* ------------------------------------------------------------------ */

export interface AppContact {
    name: string;
    phone: string;
    email: string;
    address: string;
    motto: string;
    mission: string;
    vission: string;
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

export interface AppTheme {
    primary_color: string;
    secondary_color: string;
}

export interface SystemPortal {
    name: string;
    url: string;
    icon: string;
}

/* ------------------------------------------------------------------ */
/* Tenant                                                               */
/* ------------------------------------------------------------------ */

export interface Tenant {
    id: string;
    name: string;
    [key: string]: unknown;
}

/* ------------------------------------------------------------------ */
/* Tenant subscribed modules                                            */
/* ------------------------------------------------------------------ */

export type ModuleSubscriptionStatus =
    | "active"
    | "inactive"
    | "suspended"
    | "cancelled"
    | string;

export interface TenantModuleSubscription {
    status: ModuleSubscriptionStatus;
    student_count: number | null;
    billing_cycle: string | null;
    activated_at: string | null;
    expires_at: string | null;
    billing_start_date: string | null;
    billing_end_date: string | null;
}

export interface TenantModule {
    id: number | string;
    name: string;
    slug: string;
    description?: string | null;
    subscription: TenantModuleSubscription;
}

/* ------------------------------------------------------------------ */
/* Statistics and slides                                                */
/* ------------------------------------------------------------------ */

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
    id?: string;
    title: string;
    text: string;
    cta: string;
    href: string;
    image: string;
    stat?: AppSlideStat;
}

/* ------------------------------------------------------------------ */
/* Application context                                                  */
/* ------------------------------------------------------------------ */

export interface AppContextData {
    platform_name?: string;
    platoform_name?: string;

    contacts: AppContact;
    images: AppImages;
    themes: AppTheme;

    system_portals: SystemPortal[];

    // Active tenant subscribed modules.
    modules: TenantModule[];

    stats_data?: AppStat[];
    slides?: AppSlide[];
}

export interface AppContext {
    is_landlord: boolean;
    tenant: Tenant | null;
    data: AppContextData;
}

/* ------------------------------------------------------------------ */
/* Authentication                                                       */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/* Theme helpers                                                        */
/* ------------------------------------------------------------------ */

function getForegroundColor(color: string): string {
    const hex = color.replace("#", "").trim();

    if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(hex)) {
        return "#ffffff";
    }

    const normalized =
        hex.length === 3
            ? hex.split("").map((value) => value + value).join("")
            : hex;

    const red = parseInt(normalized.substring(0, 2), 16) / 255;
    const green = parseInt(normalized.substring(2, 4), 16) / 255;
    const blue = parseInt(normalized.substring(4, 6), 16) / 255;

    const linearize = (value: number) =>
        value <= 0.04045
            ? value / 12.92
            : Math.pow((value + 0.055) / 1.055, 2.4);

    const luminance =
        0.2126 * linearize(red) +
        0.7152 * linearize(green) +
        0.0722 * linearize(blue);

    return luminance > 0.42 ? "#172033" : "#ffffff";
}

function applyTheme(primary: string, secondary: string) {
    const root = document.documentElement;

    root.style.setProperty("--primary", primary);
    root.style.setProperty(
        "--primary-foreground",
        getForegroundColor(primary),
    );

    root.style.setProperty("--secondary", secondary);
    root.style.setProperty(
        "--secondary-foreground",
        getForegroundColor(secondary),
    );
}

/* ------------------------------------------------------------------ */
/* Hook                                                                 */
/* ------------------------------------------------------------------ */

export function useAppData() {
    const { props } = usePage<PageProps>();

    const context = props.context;
    const data = context.data;

    const platformName =
        data.platform_name ??
        data.platoform_name ??
        props.name ??
        "";

    const primaryColor = data.themes?.primary_color ?? "#0071BC";
    const secondaryColor = data.themes?.secondary_color ?? "#16a34a";

    // Apply shared landlord or tenant colors globally.
    useEffect(() => {
        applyTheme(primaryColor, secondaryColor);
    }, [primaryColor, secondaryColor]);

    /* -------------------------------------------------------------- */
    /* Tenant modules                                                  */
    /* -------------------------------------------------------------- */

    const modules: TenantModule[] = data.modules ?? [];

    // Check whether tenant subscribes to a particular module.
    const hasModule = (slug: string): boolean => {
        return modules.some((module) => module.slug === slug);
    };

    // Get a subscribed module by slug.
    const getModule = (slug: string): TenantModule | undefined => {
        return modules.find((module) => module.slug === slug);
    };

    // Get all subscribed module slugs.
    const moduleSlugs = modules.map((module) => module.slug);

    return {
        context,

        isLandlord: context.is_landlord,
        tenant: context.tenant,

        platformName,

        contacts: data.contacts,
        images: data.images,
        themes: data.themes,

        systemPortals: data.system_portals ?? [],
        statsData: data.stats_data ?? [],

        slides: data.slides ?? [],

        /* Tenant modules */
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
