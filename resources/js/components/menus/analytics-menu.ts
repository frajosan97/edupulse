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
    // Primary & Secondary
    // ----------------------------------------------
    {
        label: "Examination Management",
        module: "analytics",
        institutionTypes: ["primary", "secondary"],
        items: [
            {
                title: "Grading Systems",
                href: "/grading-systems",
                icon: ChartNoAxesCombined,
                roles: ['admin'],
                permission: "grading-systems.view",
            },
            {
                title: "Exams",
                href: "/exams",
                icon: ClipboardList,
                roles: ['admin'],
                permission: "examinations.view",
            },
            {
                title: "Marks Entry",
                href: "/marks-entry",
                icon: FilePenLine,
            },
            {
                title: "Report Cards",
                href: "/report-cards",
                icon: FileSpreadsheet,
                permission: "report-cards.view",
            },
            {
                title: "Results & Merit Lists",
                href: "/merit-lists",
                icon: GraduationCap,
                permission: "results.view",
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
                title: "Grading Systems",
                href: "/grading-systems",
                icon: ChartNoAxesCombined,
                roles: ['admin'],
                permission: "grading-systems.view",
            },
            {
                title: "Exams",
                href: "/exams",
                icon: ClipboardList,
                roles: ['admin'],
                permission: "examinations.view",
            },
            {
                title: "Marks Entry",
                href: "/marks-entry",
                icon: FilePenLine,
                permission: "results.update",
            },
            {
                title: "Transcripts",
                href: "/transcripts",
                icon: FileBadge2,
                permission: "transcripts.view",
            },
            {
                title: "Certificates",
                href: "/certificates",
                icon: Award,
                permission: "certificates.view",
            },
        ],
    },
];