import {
    Award,
    ChartNoAxesCombined,
    ClipboardList,
    FileBadge2,
    FilePenLine,
    FileSpreadsheet,
    GraduationCap,
} from "lucide-react";

import type { SidebarMenuGroup } from "./types";

export const analyticsMenu: SidebarMenuGroup[] = [
    // ----------------------------------------------
    // Shared across all institution types
    // ----------------------------------------------
    {
        label: "Examination Management",
        module: "analytics",
        items: [
            {
                title: "Grading Systems",
                href: "/grading-systems",
                icon: ChartNoAxesCombined,
                permission: "grading-systems.view",
            },
            {
                title: "Exams",
                href: "/exams",
                icon: ClipboardList,
                permission: "examinations.view",
            },
        ],
    },

    // ----------------------------------------------
    // Primary & Secondary
    // ----------------------------------------------
    {
        label: "Assessment",
        module: "analytics",
        institutionTypes: ["primary", "secondary"],
        items: [
            {
                title: "Marks Entry",
                href: "/marks-entry",
                icon: FilePenLine,
                permission: "examinations.update",
            },
            {
                title: "Report Cards",
                href: "/report-cards",
                icon: FileSpreadsheet,
                permission: "report-cards.view",
            },
            {
                title: "Results & Merit Lists",
                href: "/results",
                icon: GraduationCap,
                permission: "results.view",
            },
        ],
    },

    // ----------------------------------------------
    // College & University
    // ----------------------------------------------
    {
        label: "Assessment",
        module: "analytics",
        institutionTypes: ["college", "university"],
        items: [
            {
                title: "Marks Entry",
                href: "/exams",
                icon: FilePenLine,
                permission: "examinations.update",
            },
            {
                title: "Transcripts",
                href: "/transcripts",
                icon: FileBadge2,
                permission: "results.view",
            },
            {
                title: "Graduation & Certificates",
                href: "/certificates",
                icon: Award,
                permission: "results.view",
            },
        ],
    },
];