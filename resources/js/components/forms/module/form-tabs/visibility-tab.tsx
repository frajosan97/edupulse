import { BookOpen, Star } from "lucide-react";

import SectionHeading from "@/components/section-heading";

import { ToggleRow } from "./toggle-row";

interface Props {
    featured: boolean;
    is_active: boolean;
    onFeaturedChange: (value: boolean) => void;
    onActiveChange: (value: boolean) => void;
}

export function VisibilityTab({
    featured,
    is_active,
    onFeaturedChange,
    onActiveChange,
}: Props) {
    return (
        <div className="rounded-xl border bg-card p-4 sm:p-5">
            <SectionHeading
                icon={Star}
                title="Visibility"
                description="Control how the module appears and who can subscribe."
            />

            <div className="grid gap-3 sm:grid-cols-2">
                <ToggleRow
                    icon={Star}
                    title="Featured"
                    description="Highlight on the catalogue."
                    checked={featured}
                    onChange={onFeaturedChange}
                />
                <ToggleRow
                    icon={BookOpen}
                    title="Active"
                    description="Available for tenants to subscribe."
                    checked={is_active}
                    onChange={onActiveChange}
                />
            </div>
        </div>
    );
}
