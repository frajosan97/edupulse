export interface MarketingNavItem {
    id: string;
    label: string;
    href: string;
    kind?: "section" | "route";
    children?: MarketingNavItem[];
}

export type EducationLevel = "primary" | "secondary" | "college" | "university";

/* ------------------------------------------------------------------ */
/* Shared items (reused across every nav tree)                         */
/* ------------------------------------------------------------------ */

const HOME_ITEM: MarketingNavItem = {
    id: "home",
    label: "Home",
    href: "/",
    kind: "route",
};

const LIBRARY_ITEM: MarketingNavItem = {
    id: "library",
    label: "Library",
    href: "/library",
    kind: "route",
};

const CONTACT_ITEM: MarketingNavItem = {
    id: "contact",
    label: "Contact Us",
    href: "/contact-us",
    kind: "route",
};

/* ------------------------------------------------------------------ */
/* Landlord (platform) nav                                             */
/* ------------------------------------------------------------------ */

const LANDLORD_NAV: MarketingNavItem[] = [
    HOME_ITEM,
    { id: "about", label: "About Us", href: "#about", kind: "section" },
    { id: "sms", label: "SMS Center", href: "#sms", kind: "section" },
    { id: "pricing", label: "Pricing", href: "#pricing", kind: "section" },
    CONTACT_ITEM,
];

/* ------------------------------------------------------------------ */
/* Primary / Secondary (flat, no dropdowns)                            */
/* ------------------------------------------------------------------ */

const PRIMARY_NAV: MarketingNavItem[] = [
    HOME_ITEM,
    { id: "about", label: "About Us", href: "#about", kind: "section" },
    { id: "academics", label: "Academics", href: "#academics", kind: "section" },
    { id: "admissions", label: "Admissions", href: "#admissions", kind: "section" },
    CONTACT_ITEM,
];

const SECONDARY_NAV: MarketingNavItem[] = [
    HOME_ITEM,
    { id: "about", label: "About Us", href: "#about", kind: "section" },
    { id: "academics", label: "Academics", href: "#academics", kind: "section" },
    { id: "admissions", label: "Admissions", href: "#admissions", kind: "section" },
    CONTACT_ITEM,
];

/* ------------------------------------------------------------------ */
/* College                                                             */
/* ------------------------------------------------------------------ */

const COLLEGE_NAV: MarketingNavItem[] = [
    HOME_ITEM,
    {
        id: 'about-us',
        label: 'About Us',
        href: '/about-us',
        kind: 'route',
        children: [
            { id: "backgroun-history", label: "Background & History", href: "/backgroun-history", kind: "route" },
            { id: "governance-administration", label: "Governance & Administration", href: "/governance-administration", kind: "route" },
        ],
    },
    {
        id: 'admissions',
        label: 'Admission',
        href: '/admissions',
        kind: 'route',
        children: [
            { id: "how-to-apply", label: "How to apply", href: "/how-to-apply", kind: "route" },
            { id: "online-application", label: "Online Application", href: "/online-application", kind: "route" },
            { id: "fees-structure", label: "Fees Structure", href: "/fees-structure", kind: "route" },
        ],
    },
    {
        id: 'media-centre',
        label: 'Media Centre',
        href: '/media-centre',
        kind: 'route',
        children: [
            { id: "news", label: "News & Announcements", href: "/news", kind: "route" },
            { id: "events", label: "Events Calendar", href: "/events", kind: "route" },
            { id: "photo-gallery", label: "Photo Gallery", href: "/photo-gallery", kind: "route" },
            { id: "video-gallery", label: "Video Gallery", href: "/video-gallery", kind: "route" },
        ],
    },
    {
        id: 'academics',
        label: 'Academics',
        href: '/academics',
        kind: 'route',
        children: [
            { id: "departments", label: "Departments", href: "/departments", kind: "route" },
            { id: "courses-programmes", label: "Courses / Programmes", href: "/courses-programmes", kind: "route" },
            { id: "academic-calendar", label: "Academic Calendar", href: "/academic-calendar", kind: "route" },
            { id: "teching-timetable", label: "Teaching Timetable", href: "/teching-timetable", kind: "route" },
            { id: "examination-timetable", label: "Examination Timetable", href: "/examination-timetable", kind: "route" },
        ],
    },
    LIBRARY_ITEM,
    CONTACT_ITEM,
];

/* ------------------------------------------------------------------ */
/* University                                                          */
/* ------------------------------------------------------------------ */

const UNIVERSITY_NAV: MarketingNavItem[] = [
    HOME_ITEM,
    CONTACT_ITEM,
];

/* ------------------------------------------------------------------ */
/* Registry + lookup                                                   */
/* ------------------------------------------------------------------ */

const EDUCATION_NAV: Record<EducationLevel, MarketingNavItem[]> = {
    primary: PRIMARY_NAV,
    secondary: SECONDARY_NAV,
    college: COLLEGE_NAV,
    university: UNIVERSITY_NAV,
};

export function getNavItems(
    isLandlord: boolean,
    level?: EducationLevel
): MarketingNavItem[] {
    if (isLandlord) return LANDLORD_NAV;
    return level ? EDUCATION_NAV[level] : PRIMARY_NAV;
}

/** True when the item is a hash anchor (i.e. an in-page section). */
export function isSectionItem(item: MarketingNavItem): boolean {
    if (item.kind) return item.kind === "section";
    return item.href.startsWith("#");
}

export function assertUniqueNavIds(
    items: MarketingNavItem[],
    seen: Set<string> = new Set(),
): void {
    for (const item of items) {
        if (seen.has(item.id)) {
            throw new Error(
                `Duplicate nav id: "${item.id}". Nav ids must be globally unique across the tree.`,
            );
        }
        seen.add(item.id);
        if (item.children?.length) {
            assertUniqueNavIds(item.children, seen);
        }
    }
}

// Run the guard once in development.
if (import.meta.env?.DEV) {
    assertUniqueNavIds(LANDLORD_NAV);
    Object.values(EDUCATION_NAV).forEach((nav) => assertUniqueNavIds(nav));
}