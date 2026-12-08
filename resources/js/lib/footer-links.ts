
import {
    BookMarked,
    BookOpen,
    Building2,
    CalendarDays,
    ChevronRight,
    GraduationCap,
    HelpCircle,
    Image as ImageIcon,
    Landmark,
    Users,
    Award,
    type LucideIcon,
} from "lucide-react";

export interface FooterLink {
    label: string;
    icon: LucideIcon;
    href: string;
}

export interface FooterLinks {
    quickLinks: FooterLink[];
    resources: FooterLink[];
}

type InstitutionKind = "higher" | "basic" | "other";

function resolveKind(type?: string | null): InstitutionKind {
    if (!type) return "other";

    const value = type.toLowerCase();

    if (
        ["university", "college", "polytechnic", "institute"].some(
            (item) => value.includes(item),
        )
    ) {
        return "higher";
    }

    if (
        ["primary", "secondary", "high school", "school", "k-12", "k12"].some(
            (item) => value.includes(item),
        )
    ) {
        return "basic";
    }

    return "other";
}

/* ------------------------------------------------------------------ */
/* Landlord / public marketing footer                                  */
/* ------------------------------------------------------------------ */

const LANDLORD_LINKS: FooterLinks = {
    quickLinks: [
        { label: "School Calendar", icon: CalendarDays, href: "#" },
        { label: "E-Learning", icon: BookOpen, href: "#" },
        { label: "Photo Gallery", icon: ImageIcon, href: "#" },
        { label: "Alumni", icon: Users, href: "#" },
        { label: "FAQs", icon: HelpCircle, href: "#" },
    ],
    resources: [
        { label: "Teachers Service Commission (TSC)", icon: Building2, href: "https://www.tsc.go.ke" },
        { label: "KUCCPS", icon: GraduationCap, href: "https://www.kuccps.net" },
        { label: "Kenya Institute of Curriculum Development (KICD)", icon: BookMarked, href: "https://kicd.ac.ke" },
        { label: "Higher Education Loans Board (HELB)", icon: Landmark, href: "https://www.helb.co.ke" },
        { label: "Ministry of Education", icon: Building2, href: "https://www.education.go.ke" },
    ],
};

/* ------------------------------------------------------------------ */
/* Higher education                                                    */
/* ------------------------------------------------------------------ */

function getHigherLinks(abbreviation?: string | null): FooterLinks {
    const name = abbreviation?.trim() || "Institution";

    return {
        quickLinks: [
            { label: `About ${name}`, icon: ChevronRight, href: "#about" },
            { label: "Admissions", icon: ChevronRight, href: "#admissions" },
            { label: "Academics", icon: ChevronRight, href: "#academics" },
            { label: "Research", icon: ChevronRight, href: "#research" },
            { label: "Library", icon: ChevronRight, href: "#library" },
            { label: "Media Centre", icon: ChevronRight, href: "#media" },
            { label: "Students", icon: ChevronRight, href: "#students" },
        ],
        resources: [
            { label: "Student Portal", icon: ChevronRight, href: "#student-portal" },
            { label: "MyApps", icon: ChevronRight, href: "#myapps" },
            { label: "Apply Online", icon: ChevronRight, href: "#apply" },
            { label: "E-Learning (Kusoma)", icon: ChevronRight, href: "#elearning" },
            { label: "Library Catalogue", icon: ChevronRight, href: "#catalogue" },
            { label: "HELB Portal", icon: ChevronRight, href: "https://www.helb.co.ke" },
        ],
    };
}

/* ------------------------------------------------------------------ */
/* Basic education                                                     */
/* ------------------------------------------------------------------ */

const BASIC_LINKS: FooterLinks = {
    quickLinks: [
        { label: "School Calendar", icon: CalendarDays, href: "#calendar" },
        { label: "Admissions", icon: Users, href: "#admissions" },
        { label: "Photo Gallery", icon: ImageIcon, href: "#gallery" },
        { label: "Co-Curricular", icon: BookOpen, href: "#co-curricular" },
        { label: "Alumni", icon: GraduationCap, href: "#alumni" },
        { label: "FAQs", icon: HelpCircle, href: "#faqs" },
    ],
    resources: [
        { label: "Teachers Service Commission (TSC)", icon: Building2, href: "https://www.tsc.go.ke" },
        { label: "Kenya National Examinations Council (KNEC)", icon: Award, href: "https://www.knec.ac.ke" },
        { label: "Kenya Institute of Curriculum Development (KICD)", icon: BookMarked, href: "https://kicd.ac.ke" },
        { label: "Ministry of Education", icon: Building2, href: "https://www.education.go.ke" },
    ],
};

/* ------------------------------------------------------------------ */
/* Generic institution                                                 */
/* ------------------------------------------------------------------ */

const GENERIC_LINKS: FooterLinks = {
    quickLinks: [
        { label: "Academic Calendar", icon: CalendarDays, href: "#calendar" },
        { label: "Admissions", icon: Users, href: "#admissions" },
        { label: "Photo Gallery", icon: ImageIcon, href: "#gallery" },
        { label: "Alumni", icon: GraduationCap, href: "#alumni" },
        { label: "FAQs", icon: HelpCircle, href: "#faqs" },
    ],
    resources: [
        { label: "Ministry of Education", icon: Building2, href: "https://www.education.go.ke" },
        { label: "Kenya Institute of Curriculum Development (KICD)", icon: BookMarked, href: "https://kicd.ac.ke" },
        { label: "KUCCPS", icon: GraduationCap, href: "https://www.kuccps.net" },
    ],
};

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export function getFooterLinks(
    isLandlord: boolean,
    institutionType?: string | null,
    abbreviation?: string | null,
): FooterLinks {
    if (isLandlord) return LANDLORD_LINKS;

    switch (resolveKind(institutionType)) {
        case "higher":
            return getHigherLinks(abbreviation);

        case "basic":
            return BASIC_LINKS;

        default:
            return GENERIC_LINKS;
    }
}
