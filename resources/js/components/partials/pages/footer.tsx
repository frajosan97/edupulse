// resources/js/components/footer.tsx
import { Link } from "@inertiajs/react";
import { motion, useReducedMotion } from "framer-motion";
import {
    ArrowUp,
    ArrowUpRight,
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

function sanitizePhoneHref(raw: string): string {
    return raw.replace(/[^+\d]/g, "");
}

function FooterHeading({ children }: { children: React.ReactNode }) {
    return (
        <div className="mb-6">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.16em] text-primary-foreground">
                {children}
            </h3>
            <span
                className="mt-3 block h-[2px] w-10 rounded-none bg-accent"
                aria-hidden="true"
            />
        </div>
    );
}

export default function Footer() {
    const { isLandlord, platformName, contacts, tenant } = useAppData();
    const reduceMotion = useReducedMotion();

    const { quickLinks, resources } = getFooterLinks(
        isLandlord,
        tenant?.institution_type,
        contacts?.abbreviation,
    );

    const linkClass =
        "group inline-flex items-start gap-2.5 rounded-none text-[15px] leading-snug text-primary-foreground/80 transition-colors duration-150 hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary";

    const iconClass =
        "mt-1 h-4 w-4 shrink-0 text-primary-foreground/60 transition-colors duration-150 group-hover:text-accent";

    return (
        <footer
            id="site-footer"
            aria-label="Site footer"
            className="relative overflow-hidden border-t-2 border-accent bg-primary text-primary-foreground"
        >
            {/* ── Main Grid ── */}
            <div
                className={`${shell} grid grid-cols-1 gap-x-10 gap-y-12 py-16 sm:grid-cols-2 lg:grid-cols-12 lg:py-20`}
            >
                {/* Brand */}
                <div className="sm:col-span-2 lg:col-span-4 lg:pr-8">
                    <Link
                        href="/"
                        className="inline-flex flex-col rounded-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                    >
                        <span className="text-2xl font-extrabold tracking-[-0.025em] text-primary-foreground sm:text-[28px]">
                            {platformName}
                        </span>
                        {contacts?.abbreviation && (
                            <span className="mt-1 font-mono text-xs font-bold uppercase tracking-[0.18em] text-accent">
                                {contacts.abbreviation}
                            </span>
                        )}
                    </Link>

                    <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-primary-foreground/80">
                        {contacts.description ||
                            `${platformName} — supporting modern institutional learning, communication, and administration.`}
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-2.5">
                        {SOCIALS.map(({ icon: Icon, label, href }) => (
                            <motion.a
                                key={label}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={label}
                                whileHover={
                                    reduceMotion ? undefined : { y: -2 }
                                }
                                whileTap={
                                    reduceMotion ? undefined : { scale: 0.96 }
                                }
                                className="inline-flex h-10 w-10 items-center justify-center rounded-none border border-primary-foreground/25 bg-primary-foreground/5 text-primary-foreground/90 transition-colors duration-150 hover:border-accent hover:bg-primary-foreground/15 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                            >
                                <Icon className="h-4 w-4" aria-hidden="true" />
                            </motion.a>
                        ))}
                    </div>
                </div>

                {/* Quick Links */}
                {quickLinks.length > 0 && (
                    <nav aria-label="Quick links" className="lg:col-span-2">
                        <FooterHeading>Quick Links</FooterHeading>

                        <ul className="space-y-3.5">
                            {quickLinks.map(({ label, icon: Icon, href }) => (
                                <li key={label}>
                                    <a href={href} className={linkClass}>
                                        <Icon
                                            className={iconClass}
                                            aria-hidden="true"
                                        />
                                        <span>{label}</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}

                {/* Online Portals */}
                {resources.length > 0 && (
                    <nav aria-label="Online Portals" className="lg:col-span-3">
                        <FooterHeading>Online Portals</FooterHeading>

                        <ul className="space-y-3.5">
                            {resources.map(({ label, icon: Icon, href }) => {
                                const isExternal = href.startsWith("http");
                                return (
                                    <li key={label}>
                                        <a
                                            href={href}
                                            target={
                                                isExternal
                                                    ? "_blank"
                                                    : undefined
                                            }
                                            rel={
                                                isExternal
                                                    ? "noopener noreferrer"
                                                    : undefined
                                            }
                                            className={linkClass}
                                        >
                                            <Icon
                                                className={iconClass}
                                                aria-hidden="true"
                                            />
                                            <span className="inline-flex items-center gap-1.5">
                                                <span>{label}</span>
                                                {isExternal && (
                                                    <ArrowUpRight
                                                        className="h-3.5 w-3.5 shrink-0 opacity-60 transition-all duration-150 group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-accent group-hover:opacity-100"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                            </span>
                                        </a>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>
                )}

                {/* Contact */}
                <div className="lg:col-span-3">
                    <FooterHeading>Contact</FooterHeading>

                    <address className="not-italic">
                        <ul className="space-y-3.5">
                            {contacts.phone && (
                                <li>
                                    <a
                                        href={`tel:${sanitizePhoneHref(contacts.phone)}`}
                                        className={linkClass}
                                    >
                                        <Phone
                                            className={iconClass}
                                            aria-hidden="true"
                                        />
                                        <span className="tabular-nums">
                                            {contacts.phone}
                                        </span>
                                    </a>
                                </li>
                            )}

                            {contacts.email && (
                                <li>
                                    <a
                                        href={`mailto:${contacts.email}`}
                                        className={linkClass}
                                    >
                                        <Mail
                                            className={iconClass}
                                            aria-hidden="true"
                                        />
                                        <span className="break-all">
                                            {contacts.email}
                                        </span>
                                    </a>
                                </li>
                            )}

                            {contacts.address && (
                                <li className="flex items-start gap-2.5 text-[15px] leading-snug text-primary-foreground/80">
                                    <MapPin
                                        className="mt-1 h-4 w-4 shrink-0 text-primary-foreground/60"
                                        aria-hidden="true"
                                    />
                                    <span>{contacts.address}</span>
                                </li>
                            )}
                        </ul>
                    </address>
                </div>
            </div>

            {/* ── Bottom Bar ── */}
            <div className="border-t border-primary-foreground/20 bg-primary-foreground/5">
                <div
                    className={`${shell} flex flex-col items-center justify-between gap-4 py-6 text-sm text-primary-foreground/80 md:flex-row`}
                >
                    <p className="flex items-center gap-2 text-center md:text-left">
                        <Copyright
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>
                            {new Date().getFullYear()} {platformName}. All
                            rights reserved.
                        </span>
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5">
                        {LEGAL_LINKS.map(({ icon: Icon, label, href }) => (
                            <Link
                                key={label}
                                href={href}
                                className="inline-flex items-center gap-1.5 rounded-none text-primary-foreground/80 transition-colors duration-150 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                            >
                                <Icon
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                <span>{label}</span>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </footer>
    );
}
