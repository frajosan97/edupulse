import { Link } from "@inertiajs/react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronRight, Menu, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom"; // 👈 Imported Portal

import { useAppData } from "@/hooks/use-app-data";
import { shell } from "@/lib/tokens";
import {
    getNavItems,
    isSectionItem,
    type MarketingNavItem,
} from "@/lib/nav-items";

import AppLogoIcon from "../../app-logo-icon";

interface NavbarProps {
    active?: string;
}

const MAX_DEPTH = 2;
const HOVER_CLOSE_DELAY = 120;

export default function Navbar({ active }: NavbarProps) {
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [mounted, setMounted] = useState(false); // 👈 Needed for Portal

    const mobileNavId = useId();
    const hoverTimer = useRef<number | null>(null);

    const { isLandlord, tenant, platformName, contacts, systemPortals } =
        useAppData();

    const navItems = useMemo(
        () => getNavItems(isLandlord, tenant?.institution_type ?? undefined),
        [isLandlord, tenant?.institution_type],
    );

    const isActive = (item: MarketingNavItem) =>
        Boolean(active && isSectionItem(item) && active === item.id);

    const linkTone = (item: MarketingNavItem) =>
        isActive(item)
            ? "text-primary"
            : "text-muted-foreground hover:text-accent";

    const closeMobileMenu = () => setMobileOpen(false);

    const toggleGroup = (id: string) => {
        setOpenGroups((previous) => ({
            ...previous,
            [id]: !previous[id],
        }));
    };

    const setDesktopHover = (id: string, isOpen: boolean) => {
        if (hoverTimer.current !== null) {
            window.clearTimeout(hoverTimer.current);
            hoverTimer.current = null;
        }

        if (isOpen) {
            setHoveredId(id);
        } else {
            hoverTimer.current = window.setTimeout(() => {
                setHoveredId((current) => (current === id ? null : current));
                hoverTimer.current = null;
            }, HOVER_CLOSE_DELAY);
        }
    };

    useEffect(() => {
        setMounted(true); // 👈 Enable portal after mount
    }, []);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 40);

        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });

        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        if (!mobileOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") closeMobileMenu();
        };

        const previousOverflow = document.body.style.overflow;

        document.addEventListener("keydown", handleKeyDown);
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [mobileOpen]);

    useEffect(
        () => () => {
            if (hoverTimer.current !== null) {
                window.clearTimeout(hoverTimer.current);
            }
        },
        [],
    );

    function renderDesktopItem(item: MarketingNavItem, depth = 0) {
        const { id, label, href, children } = item;
        const topLevel = depth === 0;
        const hasChildren = Boolean(children?.length && depth < MAX_DEPTH);
        const isOpen = hoveredId === id;

        const baseClass = topLevel
            ? "flex h-full items-center px-3 text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            : "flex w-full items-center px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

        const current = isActive(item) ? "page" : undefined;

        const renderLink = (className: string) =>
            isSectionItem(item) ? (
                <a href={href} className={className} aria-current={current}>
                    {label}
                </a>
            ) : (
                <Link href={href} className={className} aria-current={current}>
                    {label}
                </Link>
            );

        if (!hasChildren) {
            return (
                <div key={id} className={linkTone(item)}>
                    {renderLink(`${baseClass} ${linkTone(item)}`)}
                </div>
            );
        }

        return (
            <div
                key={id}
                className={`relative flex ${topLevel ? "h-full" : "w-full"} ${linkTone(item)}`}
                onMouseEnter={() => setDesktopHover(id, true)}
                onMouseLeave={() => setDesktopHover(id, false)}
                onFocus={() => setDesktopHover(id, true)}
                onBlur={(event) => {
                    if (
                        !event.currentTarget.contains(
                            event.relatedTarget as Node | null,
                        )
                    ) {
                        setDesktopHover(id, false);
                    }
                }}
            >
                {renderLink(`${baseClass} flex-1 text-inherit`)}

                <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-label={`Toggle ${label} submenu`}
                    onClick={() => setDesktopHover(id, !isOpen)}
                    className="flex items-center px-1 text-inherit transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    {topLevel ? (
                        <ChevronDown size={16} aria-hidden="true" />
                    ) : (
                        <ChevronRight size={14} aria-hidden="true" />
                    )}
                </button>

                {isOpen && (
                    <div
                        className={`absolute z-50 min-w-[220px] bg-background text-foreground shadow-lg ${
                            topLevel
                                ? "left-0 top-full border border-border border-t-[3px] border-t-accent"
                                : "left-full top-0 -ml-px border border-border"
                        }`}
                    >
                        <div className="flex flex-col py-1">
                            {children!.map((child) =>
                                renderDesktopItem(child, depth + 1),
                            )}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    function renderMobileItem(item: MarketingNavItem, depth = 0) {
        const { id, label, href, children } = item;
        const hasChildren = Boolean(children?.length);
        const expanded = Boolean(openGroups[id]);
        const current = isActive(item) ? "page" : undefined;

        const padding =
            depth === 0
                ? "px-3 py-3 text-base"
                : depth === 1
                  ? "px-3 py-2 text-[15px]"
                  : "px-3 py-2 text-sm";

        const className = `flex items-center gap-3 ${padding} font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${linkTone(item)}`;

        const renderLink = (className: string) =>
            isSectionItem(item) ? (
                <a
                    href={href}
                    onClick={closeMobileMenu}
                    className={className}
                    aria-current={current}
                >
                    {label}
                </a>
            ) : (
                <Link
                    href={href}
                    onClick={closeMobileMenu}
                    className={className}
                    aria-current={current}
                >
                    {label}
                </Link>
            );

        if (!hasChildren) {
            return <div key={id}>{renderLink(className)}</div>;
        }

        return (
            <div key={id}>
                <div className="flex items-stretch gap-1">
                    {renderLink(`${className} flex-1`)}

                    <button
                        type="button"
                        onClick={() => toggleGroup(id)}
                        aria-expanded={expanded}
                        aria-label={`Toggle ${label} submenu`}
                        className="flex items-center rounded-lg px-3 text-muted-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <ChevronDown
                            size={16}
                            className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                            aria-hidden="true"
                        />
                    </button>
                </div>

                <AnimatePresence initial={false}>
                    {expanded && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.18 }}
                            className="ml-4 flex flex-col overflow-hidden border-l border-border pl-2"
                        >
                            {children!.map((child) =>
                                renderMobileItem(child, depth + 1),
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        );
    }

    return (
        <>
            <header
                className={`sticky top-0 z-50 border-b border-border/70 bg-background/95 text-foreground backdrop-blur-md transition-shadow ${
                    scrolled ? "shadow-md" : ""
                }`}
            >
                <div
                    className={`${shell} flex h-[80px] items-stretch justify-between gap-3`}
                >
                    <Link
                        href="/"
                        aria-label={`${platformName} home`}
                        className="flex shrink-0 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <AppLogoIcon className="h-20 w-auto" />
                    </Link>

                    <nav
                        className="hidden h-full items-stretch lg:flex"
                        aria-label="Main navigation"
                    >
                        {navItems.map((item) => renderDesktopItem(item))}
                    </nav>

                    <div className="flex items-center lg:hidden">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-expanded={mobileOpen}
                            aria-controls={mobileNavId}
                            aria-label="Open navigation menu"
                            className="inline-flex size-10 items-center justify-center rounded-lg text-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <Menu size={24} aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </header>

            {/* 👈 RENDER OFF-CANVAS VIA PORTAL TO BYPASS STACKING CONTEXT */}
            {mounted &&
                createPortal(
                    <AnimatePresence initial={false}>
                        {mobileOpen && (
                            <>
                                {/* Backdrop */}
                                <motion.div
                                    key="mobile-backdrop"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    onClick={closeMobileMenu}
                                    className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm lg:hidden"
                                    aria-hidden="true"
                                />

                                {/* Sliding Panel */}
                                <motion.nav
                                    key="mobile-panel"
                                    id={mobileNavId}
                                    initial={{ x: "-100%" }}
                                    animate={{ x: 0 }}
                                    exit={{ x: "-100%" }}
                                    transition={{
                                        type: "spring",
                                        damping: 25,
                                        stiffness: 200,
                                    }}
                                    className="fixed top-0 left-0 z-[9999] flex h-screen h-[100dvh] w-[85%] max-w-sm flex-col bg-background shadow-2xl lg:hidden"
                                    aria-label="Mobile navigation"
                                >
                                    {/* Panel Header */}
                                    <div className="flex h-[80px] shrink-0 items-center justify-between border-b border-border px-4">
                                        <Link
                                            href="/"
                                            onClick={closeMobileMenu}
                                            className="flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        >
                                            <AppLogoIcon className="h-16 w-auto" />
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={closeMobileMenu}
                                            aria-label="Close navigation menu"
                                            className="inline-flex size-10 items-center justify-center rounded-lg text-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        >
                                            <X size={24} aria-hidden="true" />
                                        </button>
                                    </div>

                                    {/* Scrollable Content */}
                                    <div className="flex-1 overflow-y-auto px-4 py-4">
                                        <div className="flex flex-col gap-1">
                                            {navItems.map((item) =>
                                                renderMobileItem(item),
                                            )}

                                            {contacts.phone && (
                                                <a
                                                    href={`tel:${contacts.phone}`}
                                                    onClick={closeMobileMenu}
                                                    className="px-3 py-3 font-semibold text-muted-foreground transition-colors hover:text-accent"
                                                >
                                                    {contacts.phone}
                                                </a>
                                            )}

                                            {contacts.email && (
                                                <a
                                                    href={`mailto:${contacts.email}`}
                                                    onClick={closeMobileMenu}
                                                    className="px-3 py-3 font-semibold text-muted-foreground transition-colors hover:text-accent"
                                                >
                                                    {contacts.email}
                                                </a>
                                            )}

                                            {systemPortals.length > 0 && (
                                                <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                                                    {systemPortals.map(
                                                        (portal) => {
                                                            const disabled =
                                                                !portal.url ||
                                                                portal.url ===
                                                                    "#";

                                                            return (
                                                                <a
                                                                    key={`${portal.name}-${portal.url}`}
                                                                    href={
                                                                        disabled
                                                                            ? undefined
                                                                            : portal.url
                                                                    }
                                                                    target={
                                                                        disabled
                                                                            ? undefined
                                                                            : "_blank"
                                                                    }
                                                                    rel={
                                                                        disabled
                                                                            ? undefined
                                                                            : "noopener noreferrer"
                                                                    }
                                                                    aria-disabled={
                                                                        disabled ||
                                                                        undefined
                                                                    }
                                                                    tabIndex={
                                                                        disabled
                                                                            ? -1
                                                                            : undefined
                                                                    }
                                                                    onClick={(
                                                                        event,
                                                                    ) => {
                                                                        if (
                                                                            disabled
                                                                        ) {
                                                                            event.preventDefault();
                                                                        } else {
                                                                            closeMobileMenu();
                                                                        }
                                                                    }}
                                                                    className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-center font-semibold text-primary-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                                                                >
                                                                    {portal.icon && (
                                                                        <i
                                                                            className={
                                                                                portal.icon
                                                                            }
                                                                            aria-hidden="true"
                                                                        />
                                                                    )}
                                                                    {
                                                                        portal.name
                                                                    }
                                                                </a>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.nav>
                            </>
                        )}
                    </AnimatePresence>,
                    document.body, // 👈 Target the root body
                )}
        </>
    );
}
