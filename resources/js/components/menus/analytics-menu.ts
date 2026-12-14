import {
    ChartNoAxesCombined,
    ClipboardList,
    FilePenLine,
    GraduationCap,
    FileBadge2,
    FileSpreadsheet,
    Award,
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
        ],
    },

    // ----------------------------------------------
    // Primary & Secondary
    // ----------------------------------------------
    {
        label: "Examination Management",
        module: "analytics",
        institutionTypes: ["primary", "secondary"],
        items: [
            {
                title: "Exams / Assessments",
                href: "/assessments",
                icon: ClipboardList,
                permission: "assessments.view",
            },
            {
                title: "Marks Entry",
                href: "/marks-entry",
                icon: FilePenLine,
                permission: "marks-entry.view",
            },
            {
                title: "Assessment Results",
                href: "/results",
                icon: GraduationCap,
                permission: "results.view",
            },
            {
                title: "Report Cards",
                href: "/report-cards",
                icon: FileSpreadsheet,
                permission: "report-cards.view",
            },
        ],
    },

    // ----------------------------------------------
    // College & University
    // ----------------------------------------------
    {
        label: "Examination Management",
        module: "analytics",
        institutionTypes: ["college", "university"],
        items: [
            {
                title: "Course Assessments",
                href: "/assessments",
                icon: ClipboardList,
                permission: "assessments.view",
            },
            {
                title: "Marks Entry",
                href: "/marks-entry",
                icon: FilePenLine,
                permission: "marks-entry.view",
            },
            {
                title: "Assessment Results",
                href: "/results",
                icon: GraduationCap,
                permission: "results.view",
            },
            {
                title: "Transcripts & Certificates",
                href: "/certificates",
                icon: Award,
                permission: "certificates.view",
            },
        ],
    },
];