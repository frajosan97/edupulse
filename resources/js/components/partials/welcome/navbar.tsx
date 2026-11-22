import { Link } from "@inertiajs/react";
import { AnimatePresence, motion } from "framer-motion";
import { Mail, Menu, Phone, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { shell } from "../../shared/tokens";
import { useAppData } from "@/hooks/use-app-data";

import AppLogoIcon from "../../app-logo-icon";
import { getNavItems } from "../../shared/nav-items";

interface NavbarProps {
    active: string;
}

export default function Navbar({ active }: NavbarProps) {
    const [scrolled, setScrolled] = useState(false);
    const [open, setOpen] = useState(false);

    const mobileNavId = useId();
    const scrolledRef = useRef(false);

    const { isLandlord, platformName, contacts, systemPortals } = useAppData();

    const navItems = useMemo(() => getNavItems(isLandlord), [isLandlord]);

    useEffect(() => {
        const onScroll = () => {
            const next = window.scrollY > 40;

            if (next !== scrolledRef.current) {
                scrolledRef.current = next;
                setScrolled(next);
            }
        };

        onScroll();

        window.addEventListener("scroll", onScroll, {
            passive: true,
        });

        return () => {
            window.removeEventListener("scroll", onScroll);
        };
    }, []);

    useEffect(() => {
        if (!open) return;

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpen(false);
            }
        };

        document.addEventListener("keydown", onKey);

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = previousOverflow;
        };
    }, [open]);

    const closeMenu = () => setOpen(false);

    return (
        <header
            className={`sticky top-0 z-50 border-b border-border/70 bg-background/95 backdrop-blur-md transition-shadow ${
                scrolled ? "shadow-md" : "shadow-none"
            }`}
        >
            <div
                className={`${shell} flex h-[80px] items-center justify-between gap-3`}
            >
                {/* Logo */}
                <Link
                    href="/"
                    aria-label={`${platformName} home`}
                    className="inline-flex shrink-0 items-center gap-2 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                    <AppLogoIcon className="h-10 w-auto" />
                </Link>

                {/* Desktop Navigation */}
                <nav
                    className="hidden items-center gap-1 lg:flex"
                    aria-label="Main"
                >
                    {navItems.map(({ id, label, href, icon: Icon }) => {
                        const isActive = active === id;

                        return (
                            <a
                                key={id}
                                href={href}
                                aria-current={isActive ? "page" : undefined}
                                className={`relative flex items-center gap-2 rounded-lg px-3.5 py-2 text-[15px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                    isActive
                                        ? "bg-accent text-accent-foreground"
                                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                }`}
                            >
                                {isActive && (
                                    <motion.span
                                        layoutId="nav-pill"
                                        className="absolute inset-0 -z-10 rounded-lg bg-accent"
                                        transition={{
                                            type: "spring",
                                            stiffness: 400,
                                            damping: 32,
                                        }}
                                    />
                                )}

                                <Icon
                                    size={18}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                />

                                {label}
                            </a>
                        );
                    })}
                </nav>

                {/* Mobile Menu Toggle */}
                <button
                    type="button"
                    className="inline-flex size-10 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
                    onClick={() => setOpen((previous) => !previous)}
                    aria-expanded={open}
                    aria-controls={mobileNavId}
                    aria-label={
                        open ? "Close navigation menu" : "Open navigation menu"
                    }
                >
                    {open ? (
                        <X size={24} aria-hidden="true" />
                    ) : (
                        <Menu size={24} aria-hidden="true" />
                    )}
                </button>
            </div>

            {/* Mobile Navigation */}
            <AnimatePresence>
                {open && (
                    <motion.nav
                        id={mobileNavId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden border-t border-border bg-background lg:hidden"
                        aria-label="Mobile"
                    >
                        <div className={`${shell} flex flex-col gap-1 py-3`}>
                            {navItems.map(({ id, label, href, icon: Icon }) => {
                                const isActive = active === id;

                                return (
                                    <a
                                        key={id}
                                        href={href}
                                        onClick={closeMenu}
                                        aria-current={
                                            isActive ? "page" : undefined
                                        }
                                        className={`flex items-center gap-3 rounded-lg px-3 py-3 text-base font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                            isActive
                                                ? "bg-accent text-accent-foreground"
                                                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                        }`}
                                    >
                                        <Icon size={20} aria-hidden="true" />
                                        {label}
                                    </a>
                                );
                            })}

                            {/* Contact Details */}
                            {contacts.phone && (
                                <a
                                    href={`tel:${contacts.phone}`}
                                    onClick={closeMenu}
                                    className="flex items-center gap-3 rounded-lg px-3 py-3 text-base font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                                >
                                    <Phone size={20} aria-hidden="true" />
                                    {contacts.phone}
                                </a>
                            )}

                            {contacts.email && (
                                <a
                                    href={`mailto:${contacts.email}`}
                                    onClick={closeMenu}
                                    className="flex items-center gap-3 rounded-lg px-3 py-3 text-base font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                                >
                                    <Mail size={20} aria-hidden="true" />
                                    {contacts.email}
                                </a>
                            )}

                            {/* System Portals */}
                            {systemPortals.length > 0 && (
                                <div className="mt-2 flex flex-col gap-2 border-t border-border pt-3">
                                    {systemPortals.map((portal) => (
                                        <a
                                            key={portal.url}
                                            href={portal.url}
                                            onClick={closeMenu}
                                            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-center font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                                        >
                                            <i
                                                className={portal.icon}
                                                aria-hidden="true"
                                            />
                                            {portal.name}
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    </motion.nav>
                )}
            </AnimatePresence>
        </header>
    );
}
