import { useCallback } from "react";

export function useDashboardNav(
    institutionFolder: string,
    onNavigate?: (href: string) => void,
) {
    return useCallback(
        (path: string) => {
            const folder = (institutionFolder ?? "").replace(/^\/+|\/+$/g, "");
            const normalized = path.startsWith("/") ? path : `/${path}`;
            const href = folder ? `/${folder}${normalized}` : normalized;
            if (onNavigate) onNavigate(href);
        },
        [institutionFolder, onNavigate],
    );
}
