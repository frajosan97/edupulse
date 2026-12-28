import {
    CalendarDays,
    CalendarRange,
    School as SchoolIcon,
    Layers,
    Route,
    BookOpen,
    Building2,
    Network,
    GraduationCap,
    BookMarked,
} from "lucide-react";

import type { SidebarMenuGroup } from "./types";

export const academicsMenu: SidebarMenuGroup[] = [
    // ----------------------------------------------
    // Shared across all institution types
    // ----------------------------------------------
    {
        label: "Academic Management",
        items: [
            {
                title: "Academic Years",
                href: "/academic-years",
                icon: CalendarDays,
                permission: "academic-years.view",
            },
            {
                title: "Academic Periods",
                href: "/academic-periods",
                icon: CalendarRange,
                permission: "academic-periods.view",
            },
        ],
    },

    // ----------------------------------------------
    // Primary only
    // ----------------------------------------------
    {
        label: "Academic Management",
        institutionTypes: ["primary"],
        items: [
            {
                title: "Classes & Streams",
                href: "/classes",
                icon: SchoolIcon,
                roles: ['admin'],
                permission: "classes.view",
            },
            {
                title: "Curricula",
                href: "/curricula",
                icon: BookOpen,
                roles: ['admin'],
                permission: "curricula.view",
            },
            {
                title: "Departments",
                href: "/departments",
                icon: Layers,
                roles: ['admin'],
                permission: "departments.view",
                level: "department",
            },
            {
                title: "Subjects",
                href: "/subjects",
                icon: Layers,
                roles: ['admin'],
                permission: "subjects.view",
            },
        ],
    },

    // ----------------------------------------------
    // Secondary only
    // ----------------------------------------------
    {
        label: "Academic Management",
        institutionTypes: ["secondary"],
        items: [
            {
                title: "Classes & Streams",
                href: "/classes",
                icon: SchoolIcon,
                roles: ['admin'],
                permission: "classes.view",
            },
            {
                title: "Curricula",
                href: "/curricula",
                icon: BookOpen,
                roles: ['admin'],
                permission: "curricula.view",
            },
            {
                title: "Pathways",
                href: "/pathways",
                icon: Route,
                roles: ['admin'],
                permission: "pathways.view",
            },
            {
                title: "Departments",
                href: "/departments",
                icon: Layers,
                roles: ['admin'],
                permission: "departments.view",
                level: "department",
            },
            {
                title: "Subjects",
                href: "/subjects",
                icon: Layers,
                roles: ['admin'],
                permission: "subjects.view",
            },
        ],
    },

    // ----------------------------------------------
    // College & University
    // ----------------------------------------------
    {
        label: "Academic Management",
        institutionTypes: ["college", "university"],
        items: [
            {
                title: "Faculties",
                href: "/faculties",
                icon: Building2,
                permission: "faculties.view",
                level: "faculty",
            },
            {
                title: "Schools",
                href: "/schools",
                icon: Network,
                permission: "schools.view",
                level: "school",
            },
            {
                title: "Departments",
                href: "/departments",
                icon: Layers,
                permission: "departments.view",
                level: "department",
            },
            {
                title: "Programmes",
                href: "/programmes",
                icon: GraduationCap,
                permission: "programmes.view",
                level: "programme",
            },
            {
                title: "Courses & Units",
                href: "/courses",
                icon: BookMarked,
                permission: "courses.view",
                level: "programme",
            },
        ],
    },
];