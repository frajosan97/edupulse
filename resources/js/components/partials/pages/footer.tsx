import { Link } from "@inertiajs/react";
import { motion } from "framer-motion";
import {
    Copyright,
    Facebook,
    FileText,
    Instagram,
    Mail,
    MapPin,
    Network,
    Phone,
    ShieldCheck,
    Twitter,
    Youtube,
} from "lucide-react";
import { shell } from "@/lib/tokens";
import { useAppData } from "@/hooks/use-app-data";

import { getFooterLinks } from "@/lib/footer-links";

const SOCIALS = [
    { icon: Facebook, label: "Facebook", href: "https://facebook.com" },
    { icon: Twitter, label: "Twitter", href: "https://twitter.com" },
    { icon: Instagram, label: "Instagram", href: "https://instagram.com" },
    { icon: Youtube, label: "YouTube", href: "https://youtube.com" },
] as const;

const LEGAL_LINKS = [
    { icon: FileText, label: "Terms of Service", href: "/terms" },
    { icon: ShieldCheck, label: "Privacy Policy", href: "/privacy" },
    { icon: Network, label: "Sitemap", href: "/sitemap" },
] as const;

function FooterHeading({ children }: { children: React.ReactNode }) {
    return (
        <div>
            <h3 className="text-[14px] font-bold uppercase tracking-[0.1em] text-primary-foreground">
                {children}
            </h3>
            <span className="mt-3 block h-[2px] w-full max-w-[200px] bg-accent" />
        </div>
    );
}

export default function Footer() {
    const { isLandlord, platformName, contacts, tenant } = useAppData();

    const { quickLinks, resources } = getFooterLinks(
        isLandlord,
        tenant?.institution_type,
        contacts?.abbreviation,
    );

    // Text + icon both shift to the accent color on hover.
    const linkCls =
        "group flex items-start gap-3 rounded text-[14.5px] leading-snug text-primary-foreground/80 transition-colors hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";

    // Icon inherits the link's hover color so they stay in sync.
    const iconCls =
        "mt-0.5 h-[14px] w-[14px] shrink-0 text-primary-foreground/60 transition-colors group-hover:text-accent";

    return (
        <footer
            id="site-footer"
            aria-label="Site footer"
            className="bg-primary text-primary-foreground"
        >
            <div
                className={`${shell} grid grid-cols-1 gap-x-10 gap-y-12 py-16 sm:grid-cols-2 lg:grid-cols-5`}
            >
                {/* ── Brand ── */}
                <div className="sm:col-span-2 lg:col-span-2 lg:pr-8">
                    <p className="mt-5 max-w-md text-[14.5px] leading-relaxed text-primary-foreground/75">
                        {contacts.description ||
                            `${platformName} is Kenya's leading school management platform, designed by educators for educators.`}
                    </p>

                    <div className="mt-6 flex gap-2.5">
                        {SOCIALS.map(({ icon: Icon, label, href }) => (
                            <motion.a
                                key={label}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={label}
                                whileHover={{ y: -2 }}
                                whileTap={{ scale: 0.94 }}
                                className="flex h-9 w-9 items-center justify-center rounded-full border border-primary-foreground/20 text-primary-foreground/90 transition-colors hover:border-accent hover:bg-primary-foreground/10 hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                            >
                                <Icon size={16} aria-hidden="true" />
                            </motion.a>
                        ))}
                    </div>
                </div>

                {/* ── Quick Links ── */}
                <nav aria-label="Quick links">
                    <FooterHeading>Quick Links</FooterHeading>

                    <ul className="mt-6 space-y-3.5">
                        {quickLinks.map(({ label, icon: Icon, href }) => (
                            <li key={label}>
                                <a href={href} className={linkCls}>
                                    <Icon
                                        className={iconCls}
                                        aria-hidden="true"
                                    />
                                    <span>{label}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>

                {/* ── Online Portals ── */}
                <nav aria-label="Online Portals">
                    <FooterHeading>Online Portals</FooterHeading>

                    <ul className="mt-6 space-y-3.5">
                        {resources.map(({ label, icon: Icon, href }) => (
                            <li key={label}>
                                <a
                                    href={href}
                                    target={
                                        href.startsWith("http")
                                            ? "_blank"
                                            : undefined
                                    }
                                    rel={
                                        href.startsWith("http")
                                            ? "noopener noreferrer"
                                            : undefined
                                    }
                                    className={linkCls}
                                >
                                    <Icon
                                        className={iconCls}
                                        aria-hidden="true"
                                    />
                                    <span>{label}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>

                {/* ── Contact ── */}
                <nav aria-label="Contact information">
                    <FooterHeading>Contact</FooterHeading>

                    <address className="mt-6 not-italic">
                        <ul className="space-y-3.5">
                            {contacts.phone && (
                                <li>
                                    <a
                                        href={`tel:${contacts.phone.replace(/\s+/g, "")}`}
                                        className={linkCls}
                                    >
                                        <Phone
                                            className={iconCls}
                                            aria-hidden="true"
                                        />
                                        <span>{contacts.phone}</span>
                                    </a>
                                </li>
                            )}

                            {contacts.email && (
                                <li>
                                    <a
                                        href={`mailto:${contacts.email}`}
                                        className={linkCls}
                                    >
                                        <Mail
                                            className={iconCls}
                                            aria-hidden="true"
                                        />
                                        <span className="break-all">
                                            {contacts.email}
                                        </span>
                                    </a>
                                </li>
                            )}

                            {/* Static address row — same visual rhythm, no hover */}
                            {contacts.address && (
                                <li className="flex items-start gap-3 text-[14.5px] leading-snug text-primary-foreground/80">
                                    <MapPin
                                        className="mt-0.5 h-[14px] w-[14px] shrink-0 text-primary-foreground/60"
                                        aria-hidden="true"
                                    />
                                    <span>{contacts.address}</span>
                                </li>
                            )}
                        </ul>
                    </address>
                </nav>
            </div>

            {/* ── Bottom bar ── */}
            <div className="border-t border-primary-foreground/20 bg-primary-foreground/5">
                <div
                    className={`${shell} flex flex-col items-center justify-between gap-4 py-5 text-[13px] text-primary-foreground/70 sm:flex-row`}
                >
                    <div className="flex items-center gap-2">
                        <Copyright size={14} aria-hidden="true" />
                        <span>
                            {new Date().getFullYear()} {platformName}. All
                            rights reserved.
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                        {LEGAL_LINKS.map(({ icon: Icon, label, href }) => (
                            <Link
                                key={label}
                                href={href}
                                className="flex items-center gap-1.5 rounded text-primary-foreground/70 transition-colors hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                            >
                                <Icon size={14} aria-hidden="true" />
                                {label}
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </footer>
    );
}
