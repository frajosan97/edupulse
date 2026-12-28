// resources/js/components/navbar.tsx
import { Link } from "@inertiajs/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
    ArrowUpRight,
    ChevronDown,
    ChevronRight,
    Mail,
    Menu,
    Phone,
    X,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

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
    variant?: "marketing" | "primary";
    items?: MarketingNavItem[];
}

const MAX_DEPTH = 2;
const HOVER_CLOSE_DELAY = 140;

function sanitizePhoneHref(raw: string): string {
    return raw.replace(/[^+\d]/g, "");
}

export default function Navbar({
    active,
    variant = "marketing",
    items,
}: NavbarProps) {
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [mounted, setMounted] = useState(false);

    const mobileNavId = useId();
    const hoverTimer = useRef<number | null>(null);
    const reduceMotion = useReducedMotion();

    const { isLandlord, tenant, platformName, contacts, systemPortals } =
        useAppData();

    const navItems = useMemo(
        () =>
            items ??
            getNavItems(isLandlord, tenant?.institution_type ?? undefined),
        [items, isLandlord, tenant?.institution_type],
    );

    const isPrimary = variant === "primary";

    /* ── Theme token helpers ── */
    const surface = isPrimary
        ? "bg-primary text-primary-foreground"
        : "bg-background text-foreground";
    const headerBorder = isPrimary
        ? "border-b-2 border-accent"
        : "border-b border-border";
    const scrolledClass = isPrimary
        ? "shadow-md"
        : "border-border bg-background/95 shadow-sm backdrop-blur-md";
    const unscrolledClass = isPrimary
        ? ""
        : "border-border/80 bg-background/95 backdrop-blur-sm";
    const mobileToggleSurface = isPrimary
        ? "border-primary-foreground/25 bg-primary-foreground/5 text-primary-foreground hover:bg-primary-foreground/15"
        : "border-border bg-background text-foreground hover:bg-muted";
    const focusRing = isPrimary
        ? "focus-visible:ring-accent"
        : "focus-visible:ring-ring";

    const topLevelBase = (itemActive: boolean) =>
        `relative flex h-full items-center gap-1 rounded-none px-3.5 text-[15px] font-semibold tracking-[-0.015em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${focusRing} ${
            itemActive
                ? isPrimary
                    ? "text-primary-foreground"
                    : "text-primary"
                : isPrimary
                  ? "text-primary-foreground/80 hover:text-primary-foreground"
                  : "text-foreground/80 hover:text-foreground"
        }`;

    const nestedBase = (itemActive: boolean) =>
        `flex w-full items-center justify-between gap-2 rounded-none px-4 py-2.5 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${focusRing} ${
            itemActive
                ? isPrimary
                    ? "bg-primary-foreground/10 font-semibold text-primary-foreground"
                    : "bg-muted font-semibold text-primary"
                : isPrimary
                  ? "text-primary-foreground/90 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  : "text-popover-foreground/90 hover:bg-muted hover:text-foreground"
        }`;

    const indicatorClass = isPrimary ? "bg-accent" : "bg-primary";
    const chevronMuted = isPrimary
        ? "text-primary-foreground/60 hover:text-primary-foreground"
        : "text-muted-foreground hover:text-foreground";
    const chevronActive = isPrimary ? "text-accent" : "text-primary";
    const submenuSurface = isPrimary
        ? "border-primary-foreground/20 bg-primary py-1.5 text-primary-foreground shadow-xl border-t-2 border-t-accent"
        : "border-border bg-popover py-1.5 text-popover-foreground shadow-xl border-t-2 border-t-primary";

    const isActive = (item: MarketingNavItem) =>
        Boolean(active && isSectionItem(item) && active === item.id);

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
        setMounted(true);
    }, []);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 24);

        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        if (!hoveredId) return;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setHoveredId(null);
            }
        };

        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [hoveredId]);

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
        const itemActive = isActive(item);
        const current = itemActive ? "page" : undefined;

        const baseClass = topLevel
            ? topLevelBase(itemActive)
            : nestedBase(itemActive);

        const renderLink = (className: string) =>
            isSectionItem(item) ? (
                <a href={href} className={className} aria-current={current}>
                    <span>{label}</span>
                </a>
            ) : (
                <Link href={href} className={className} aria-current={current}>
                    <span>{label}</span>
                </Link>
            );

        if (!hasChildren) {
            return (
                <div
                    key={id}
                    className={`relative flex ${topLevel ? "h-full" : "w-full"}`}
                >
                    {renderLink(baseClass)}
                    {topLevel && itemActive && (
                        <motion.span
                            layoutId="navbar-active-indicator"
                            transition={{
                                duration: reduceMotion ? 0 : 0.22,
                                ease: "easeOut",
                            }}
                            className={`pointer-events-none absolute bottom-0 left-3.5 right-3.5 h-[2px] rounded-none ${indicatorClass}`}
                            aria-hidden="true"
                        />
                    )}
                </div>
            );
        }

        return (
            <div
                key={id}
                className={`relative flex ${topLevel ? "h-full items-stretch" : "w-full items-center"}`}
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
                <div
                    className={`flex ${topLevel ? "h-full items-center" : "w-full items-center rounded-none hover:bg-muted"}`}
                >
                    {renderLink(
                        topLevel
                            ? `${baseClass} pr-1`
                            : `${baseClass} flex-1 hover:bg-transparent`,
                    )}
                    <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-haspopup="menu"
                        aria-label={`Toggle ${label} submenu`}
                        onClick={() => setDesktopHover(id, !isOpen)}
                        className={`flex items-center rounded-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${focusRing} ${
                            topLevel
                                ? `h-full pl-0.5 pr-3 ${
                                      itemActive || isOpen
                                          ? chevronActive
                                          : chevronMuted
                                  }`
                                : `p-2.5 ${chevronMuted}`
                        }`}
                    >
                        {topLevel ? (
                            <ChevronDown
                                className={`h-4 w-4 transition-transform duration-150 ${
                                    isOpen ? "rotate-180" : ""
                                }`}
                                aria-hidden="true"
                            />
                        ) : (
                            <ChevronRight
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                        )}
                    </button>
                </div>

                {topLevel && itemActive && (
                    <motion.span
                        layoutId="navbar-active-indicator"
                        transition={{
                            duration: reduceMotion ? 0 : 0.22,
                            ease: "easeOut",
                        }}
                        className={`pointer-events-none absolute bottom-0 left-3.5 right-3.5 h-[2px] rounded-none ${indicatorClass}`}
                        aria-hidden="true"
                    />
                )}

                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            role="menu"
                            aria-label={`${label} submenu`}
                            initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: reduceMotion ? 0 : 4 }}
                            transition={{ duration: reduceMotion ? 0 : 0.14 }}
                            className={`absolute z-50 min-w-[248px] rounded-none ${submenuSurface} ${
                                topLevel
                                    ? "left-0 top-full mt-0"
                                    : "left-full top-0 ml-0"
                            }`}
                        >
                            <div className="flex flex-col">
                                {children!.map((child) =>
                                    renderDesktopItem(child, depth + 1),
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        );
    }

    function renderMobileItem(item: MarketingNavItem, depth = 0) {
        const { id, label, href, children } = item;
        const hasChildren = Boolean(children?.length);
        const expanded = Boolean(openGroups[id]);
        const itemActive = isActive(item);
        const current = itemActive ? "page" : undefined;

        const padding =
            depth === 0
                ? "px-4 py-3 text-base"
                : depth === 1
                  ? "px-4 py-2.5 text-[15px]"
                  : "px-4 py-2 text-sm";

        const className = `flex items-center justify-between gap-2 rounded-none ${padding} font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${focusRing} ${
            itemActive
                ? isPrimary
                    ? "border-l-2 border-accent bg-primary-foreground/10 font-semibold text-primary-foreground"
                    : "border-l-2 border-primary bg-muted font-semibold text-primary"
                : isPrimary
                  ? "text-primary-foreground/85 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  : "text-foreground/85 hover:bg-muted hover:text-foreground"
        }`;

        const renderLink = (extraClass: string) =>
            isSectionItem(item) ? (
                <a
                    href={href}
                    onClick={closeMobileMenu}
                    className={extraClass}
                    aria-current={current}
                >
                    <span>{label}</span>
                </a>
            ) : (
                <Link
                    href={href}
                    onClick={closeMobileMenu}
                    className={extraClass}
                    aria-current={current}
                >
                    <span>{label}</span>
                </Link>
            );

        if (!hasChildren) {
            return <div key={id}>{renderLink(className)}</div>;
        }

        return (
            <div key={id}>
                <div className="flex items-center">
                    {renderLink(`${className} flex-1`)}

                    <button
                        type="button"
                        onClick={() => toggleGroup(id)}
                        aria-expanded={expanded}
                        aria-label={`Toggle ${label} submenu`}
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${focusRing} ${chevronMuted} ${
                            isPrimary
                                ? "hover:bg-primary-foreground/10"
                                : "hover:bg-muted"
                        }`}
                    >
                        <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                                expanded ? "rotate-180" : ""
                            }`}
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
                            transition={{ duration: reduceMotion ? 0 : 0.18 }}
                            className={`ml-4 flex flex-col overflow-hidden border-l pl-2 ${
                                isPrimary
                                    ? "border-primary-foreground/20"
                                    : "border-border"
                            }`}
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
                className={`sticky top-0 z-50 transition-all duration-200 ${headerBorder} ${surface} ${
                    scrolled ? scrolledClass : unscrolledClass
                }`}
            >
                <div
                    className={`${shell} flex items-stretch justify-between gap-4 transition-[height] duration-200 ${
                        scrolled ? "h-[68px]" : "h-[78px]"
                    }`}
                >
                    <Link
                        href={isPrimary ? "/applicant" : "/"}
                        aria-label={
                            isPrimary
                                ? `${platformName} applications portal`
                                : `${platformName} home`
                        }
                        className={`flex shrink-0 items-center rounded-none py-1.5 focus-visible:outline-none focus-visible:ring-2 ${focusRing}`}
                    >
                        <AppLogoIcon
                            className={`w-auto transition-all duration-200 ${
                                scrolled ? "h-11" : "h-14"
                            }`}
                        />
                    </Link>

                    <nav
                        className="hidden h-full items-stretch lg:flex"
                        aria-label={
                            isPrimary
                                ? "Applicant navigation"
                                : "Main navigation"
                        }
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
                            className={`inline-flex h-11 w-11 items-center justify-center rounded-none border transition-colors focus-visible:outline-none focus-visible:ring-2 ${focusRing} ${mobileToggleSurface}`}
                        >
                            <Menu className="h-5 w-5" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </header>

            {mounted &&
                createPortal(
                    <AnimatePresence initial={false}>
                        {mobileOpen && (
                            <>
                                <motion.div
                                    key="mobile-backdrop"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{
                                        duration: reduceMotion ? 0 : 0.2,
                                    }}
                                    onClick={closeMobileMenu}
                                    className="fixed inset-0 z-[9998] bg-foreground/45 backdrop-blur-sm lg:hidden"
                                    aria-hidden="true"
                                />

                                <motion.nav
                                    key="mobile-panel"
                                    id={mobileNavId}
                                    initial={{ x: "-100%" }}
                                    animate={{ x: 0 }}
                                    exit={{ x: "-100%" }}
                                    transition={
                                        reduceMotion
                                            ? { duration: 0 }
                                            : {
                                                  type: "spring",
                                                  damping: 30,
                                                  stiffness: 280,
                                              }
                                    }
                                    className={`fixed inset-y-0 left-0 z-[9999] flex h-[100dvh] w-[88%] max-w-sm flex-col rounded-none shadow-2xl lg:hidden ${surface} ${
                                        isPrimary
                                            ? "border-r-2 border-accent"
                                            : "border-r border-border"
                                    }`}
                                    aria-label="Mobile navigation"
                                >
                                    <div
                                        className={`flex h-[76px] shrink-0 items-center justify-between px-5 ${
                                            isPrimary
                                                ? "border-b border-primary-foreground/20"
                                                : "border-b border-border"
                                        }`}
                                    >
                                        <Link
                                            href={
                                                isPrimary ? "/applicant" : "/"
                                            }
                                            onClick={closeMobileMenu}
                                            aria-label={
                                                isPrimary
                                                    ? `${platformName} applications portal`
                                                    : `${platformName} home`
                                            }
                                            className={`flex items-center rounded-none focus-visible:outline-none focus-visible:ring-2 ${focusRing}`}
                                        >
                                            <AppLogoIcon className="h-12 w-auto" />
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={closeMobileMenu}
                                            aria-label="Close navigation menu"
                                            className={`inline-flex h-10 w-10 items-center justify-center rounded-none border transition-colors focus-visible:outline-none focus-visible:ring-2 ${focusRing} ${mobileToggleSurface}`}
                                        >
                                            <X
                                                className="h-5 w-5"
                                                aria-hidden="true"
                                            />
                                        </button>
                                    </div>

                                    <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
                                        <div className="space-y-0.5">
                                            <p
                                                className={`px-4 pb-2 text-xs font-bold uppercase tracking-[0.14em] ${
                                                    isPrimary
                                                        ? "text-primary-foreground/60"
                                                        : "text-muted-foreground"
                                                }`}
                                            >
                                                {isPrimary
                                                    ? "Applications"
                                                    : "Navigation"}
                                            </p>
                                            {navItems.map((item) =>
                                                renderMobileItem(item),
                                            )}
                                        </div>

                                        {(contacts.phone || contacts.email) && (
                                            <div
                                                className={`space-y-1 border-t pt-5 ${
                                                    isPrimary
                                                        ? "border-primary-foreground/20"
                                                        : "border-border"
                                                }`}
                                            >
                                                <p
                                                    className={`px-4 pb-2 text-xs font-bold uppercase tracking-[0.14em] ${
                                                        isPrimary
                                                            ? "text-primary-foreground/60"
                                                            : "text-muted-foreground"
                                                    }`}
                                                >
                                                    Contact
                                                </p>
                                                {contacts.phone && (
                                                    <a
                                                        href={`tel:${sanitizePhoneHref(contacts.phone)}`}
                                                        onClick={
                                                            closeMobileMenu
                                                        }
                                                        className={`flex items-center gap-3 rounded-none px-4 py-2.5 text-[15px] font-medium transition-colors ${
                                                            isPrimary
                                                                ? "text-primary-foreground/85 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                                                                : "text-foreground/85 hover:bg-muted hover:text-foreground"
                                                        }`}
                                                    >
                                                        <Phone
                                                            className={`h-4 w-4 shrink-0 ${
                                                                isPrimary
                                                                    ? "text-accent"
                                                                    : "text-primary"
                                                            }`}
                                                            aria-hidden="true"
                                                        />
                                                        <span className="tabular-nums">
                                                            {contacts.phone}
                                                        </span>
                                                    </a>
                                                )}
                                                {contacts.email && (
                                                    <a
                                                        href={`mailto:${contacts.email}`}
                                                        onClick={
                                                            closeMobileMenu
                                                        }
                                                        className={`flex items-center gap-3 rounded-none px-4 py-2.5 text-[15px] font-medium transition-colors ${
                                                            isPrimary
                                                                ? "text-primary-foreground/85 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                                                                : "text-foreground/85 hover:bg-muted hover:text-foreground"
                                                        }`}
                                                    >
                                                        <Mail
                                                            className={`h-4 w-4 shrink-0 ${
                                                                isPrimary
                                                                    ? "text-accent"
                                                                    : "text-primary"
                                                            }`}
                                                            aria-hidden="true"
                                                        />
                                                        <span className="truncate">
                                                            {contacts.email}
                                                        </span>
                                                    </a>
                                                )}
                                            </div>
                                        )}

                                        {!isPrimary &&
                                            systemPortals.length > 0 && (
                                                <div className="space-y-2.5 border-t border-border pt-5">
                                                    <p className="px-4 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
                                                        System Portals
                                                    </p>
                                                    <div className="flex flex-col gap-2 px-2">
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
                                                                        className={
                                                                            disabled
                                                                                ? "flex cursor-not-allowed items-center justify-center gap-2 rounded-none border border-border bg-muted px-4 py-3 text-sm font-semibold text-muted-foreground opacity-60"
                                                                                : "flex items-center justify-between gap-2 rounded-none bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                                        }
                                                                    >
                                                                        <span className="flex items-center gap-2">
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
                                                                        </span>
                                                                        {!disabled && (
                                                                            <ArrowUpRight
                                                                                className="h-4 w-4 shrink-0 opacity-85"
                                                                                aria-hidden="true"
                                                                            />
                                                                        )}
                                                                    </a>
                                                                );
                                                            },
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                    </div>
                                </motion.nav>
                            </>
                        )}
                    </AnimatePresence>,
                    document.body,
                )}
        </>
    );
}
