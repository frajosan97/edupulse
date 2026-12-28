// resources/js/components/footer-bottom-bar.tsx
import { Link } from "@inertiajs/react";
import { Copyright, FileText, Network, ShieldCheck } from "lucide-react";

import { shell } from "@/lib/tokens";

const LEGAL_LINKS = [
    { icon: FileText, label: "Terms of Service", href: "/terms" },
    { icon: ShieldCheck, label: "Privacy Policy", href: "/privacy" },
    { icon: Network, label: "Sitemap", href: "/sitemap" },
] as const;

export interface FooterBottomBarProps {
    platformName: string;
    year?: number;
}

export default function FooterBottomBar({
    platformName,
    year = new Date().getFullYear(),
}: FooterBottomBarProps) {
    return (
        <div
            className={`${shell} flex flex-col items-center justify-between gap-4 py-6 text-sm text-primary-foreground/80 md:flex-row`}
        >
            <p className="flex items-center gap-2 text-center md:text-left">
                <Copyright className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                    {year} {platformName}. All rights reserved.
                </span>
            </p>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5">
                {LEGAL_LINKS.map(({ icon: Icon, label, href }) => (
                    <Link
                        key={label}
                        href={href}
                        className="inline-flex items-center gap-1.5 rounded-none text-primary-foreground/80 transition-colors duration-150 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                    >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                    </Link>
                ))}
            </div>
        </div>
    );
}
