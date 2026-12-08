import Footer from "@/components/partials/pages/footer";
import TopBar from "@/components/partials/pages/top-bar";
import { useScrollProgress } from "@/hooks/use-scroll-progress";

import type { AppLayoutProps } from "@/types";
import { ScrollProgressBar } from "@/components/scroll-progress-bar";
import Navbar from "@/components/partials/pages/navbar";

export default function GuestFullWidthLayout({
    children,
    breadcrumbs,
}: AppLayoutProps) {
    const progress = useScrollProgress();

    return (
        <div className="relative min-h-screen bg-background font-sans text-foreground antialiased">
            {/* Scroll progress */}
            <ScrollProgressBar />

            {/* Top bar */}
            <TopBar />

            {/* Navbar */}
            <Navbar />

            {/* Main content */}
            {children}

            {/* Page footer */}
            <Footer />
        </div>
    );
}
