import { usePage } from "@inertiajs/react";

import Navbar from "@/components/partials/pages/navbar";
import FooterBottomBar from "@/components/partials/pages/footer-bottom-bar";
import useAppData from "@/hooks/use-app-data";
import {
    getApplicantNavItems,
    resolveApplicantActiveId,
} from "@/lib/applicant-nav-items";
import type { BreadcrumbItem } from "@/types";

export default function ApplicationLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: React.ReactNode;
}) {
    const { platformName } = useAppData();
    const { url } = usePage();

    return (
        <div className="relative flex min-h-screen flex-col bg-background font-sans text-foreground antialiased">
            <Navbar
                variant="primary"
                active={resolveApplicantActiveId(url)}
                items={getApplicantNavItems()}
            />

            <main className="flex-1">{children}</main>

            <footer
                id="site-footer"
                aria-label="Site footer"
                className="relative overflow-hidden border-t-2 border-accent bg-primary text-primary-foreground"
            >
                <FooterBottomBar platformName={platformName} />
            </footer>
        </div>
    );
}
