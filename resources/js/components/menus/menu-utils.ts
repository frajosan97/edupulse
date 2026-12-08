import type { SidebarMenuGroup } from "./types";

export function mergeMenuGroups(
    groups: SidebarMenuGroup[]
): SidebarMenuGroup[] {
    const merged: SidebarMenuGroup[] = [];
    const indexByLabel = new Map<string, number>();

    for (const group of groups) {
        const existingIndex = indexByLabel.get(group.label);

        if (existingIndex === undefined) {
            indexByLabel.set(group.label, merged.length);
            merged.push({ ...group, items: [...group.items] });
            continue;
        }

        merged[existingIndex].items.push(...group.items);
    }

    return merged;
}