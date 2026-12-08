import { LibraryBig, BookMarked, Archive } from "lucide-react";
import type { SidebarMenuGroup } from "./types";

export const libraryMenu: SidebarMenuGroup[] = [
    {
        label: "Library",
        module: "library",
        items: [
            {
                title: "Library",
                href: "/library",
                icon: LibraryBig,
                permission: "library.view",
            },
            {
                title: "Books",
                href: "/books",
                icon: BookMarked,
                permission: "books.view",
            },
            {
                title: "Book Issues",
                href: "/book-issues",
                icon: Archive,
                permission: "book-issues.view",
            },
        ],
    },
];