import {
    ChartNoAxesCombined,
    ClipboardList,
    FilePenLine,
    GraduationCap,
    FileBadge2,
    BookOpenCheck,
    Percent,
    FileSpreadsheet,
    ScrollText,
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
                title: "Examinations",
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
    // Secondary only (national exams)
    // ----------------------------------------------
    {
        label: "Examination Management",
        module: "analytics",
        institutionTypes: ["secondary"],
        items: [
            {
                title: "National Exam Registration",
                href: "/national-exams",
                icon: FileBadge2,
                permission: "national-exams.view",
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
                title: "CATs & Coursework",
                href: "/coursework",
                icon: BookOpenCheck,
                permission: "coursework.view",
            },
            {
                title: "GPA / CGPA Computation",
                href: "/gpa",
                icon: Percent,
                permission: "gpa.view",
            },
            {
                title: "Assessment Results",
                href: "/results",
                icon: GraduationCap,
                permission: "results.view",
            },
            {
                title: "Transcripts",
                href: "/transcripts",
                icon: ScrollText,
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