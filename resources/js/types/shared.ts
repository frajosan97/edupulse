// @/types/shared.ts
import type { SelectOption } from "@/types/school-image";
import type { User } from "@/types/auth";

export interface SharedProps {
    [key: string]: unknown;
    name: string;
    auth: {
        user: User | null;
        roles: string[];
        permissions: string[];
    };
    sidebarOpen: boolean;
    context: unknown;
    flash: {
        success: string | null;
        error: string | null;
    };
    schoolImageOptions: {
        typeOptions: SelectOption[];
        diskOptions: SelectOption[];
        providerOptions: SelectOption[];
    };
}