import Footer from "@/components/partials/pages/footer";
import TopBar from "@/components/partials/pages/top-bar";
import Navbar from "@/components/partials/pages/navbar";
import { ScrollProgressBar } from "@/components/scroll-progress-bar";
import type { AppLayoutProps } from "@/types";

export default function GuestFullWidthLayout({
    children,
    breadcrumbs,
}: AppLayoutProps) {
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
