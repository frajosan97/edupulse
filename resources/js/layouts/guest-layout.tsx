import GuestLayoutTemplate from "@/layouts/guest/guest-full-width-layout";
import type { BreadcrumbItem } from "@/types";
import BackToTop from "@/components/back-to-top";

export default function GuestLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: React.ReactNode;
}) {
    return (
        <GuestLayoutTemplate breadcrumbs={breadcrumbs}>
            {children}
            <BackToTop />
        </GuestLayoutTemplate>
    );
}
