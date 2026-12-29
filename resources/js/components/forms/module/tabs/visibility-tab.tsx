// resources/js/components/modules/form-tabs/visibility-tab.tsx
import { BookOpen, Star } from "lucide-react";

import { FormSection } from "@/components/forms/components";

import { ToggleRow } from "./toggle-row";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

interface Props {
    featured: boolean;
    is_active: boolean;
    onFeaturedChange: (value: boolean) => void;
    onActiveChange: (value: boolean) => void;
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function VisibilityTab({
    featured,
    is_active,
    onFeaturedChange,
    onActiveChange,
}: Props) {
    return (
        <FormSection
            icon={Star}
            title="Visibility"
            description="Control how the module appears and who can subscribe."
        >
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
        </FormSection>
    );
}
