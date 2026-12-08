import { BookOpen, ClipboardList } from "lucide-react";
import type { SidebarMenuGroup } from "./types";

export const eLearningMenu: SidebarMenuGroup[] = [
    {
        label: "E-Learning",
        module: "e-learning",
        items: [
            {
                title: "Lessons",
                href: "/lessons",
                icon: BookOpen,
                permission: "lessons.view",
            },
            {
                title: "Assignments",
                href: "/assignments",
                icon: ClipboardList,
                permission: "assignments.view",
            },
        ],
    },
];