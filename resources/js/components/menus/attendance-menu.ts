import { CalendarCheck, CalendarDays } from "lucide-react";
import type { SidebarMenuGroup } from "./types";

export const attendanceMenu: SidebarMenuGroup[] = [
    {
        label: "Attendance & Timetable",
        module: "attendance",
        items: [
            {
                title: "Attendance Records",
                href: "/attendance",
                icon: CalendarCheck,
                permission: "attendance.view",
            },
            {
                title: "Timetables",
                href: "/timetable",
                icon: CalendarDays,
                permission: "timetable.view",
            },
        ],
    },
];