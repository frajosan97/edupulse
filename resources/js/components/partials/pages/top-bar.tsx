// resources/js/components/top-bar.tsx
import { useEffect, useRef, useState } from "react";
import {
    ArrowUpRight,
    Check,
    ChevronDown,
    Copy,
    Globe,
    Mail,
    Phone,
} from "lucide-react";

import { shell } from "@/lib/tokens";
import { useAppData } from "@/hooks/use-app-data";

type CopiedField = "phone" | "email" | null;

function sanitizePhoneHref(raw: string): string {
    return raw.replace(/[^+\d]/g, "");
}

export default function TopBar() {
    const { contacts, systemPortals } = useAppData();
    const [copied, setCopied] = useState<CopiedField>(null);
    const [portalsOpen, setPortalsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const copyTimerRef = useRef<number | null>(null);

    const hasPhone = Boolean(contacts.phone?.trim());
    const hasEmail = Boolean(contacts.email?.trim());
    const hasPortals = systemPortals.length > 0;

    useEffect(() => {
        if (!portalsOpen) return;

        const onPointerDown = (event: MouseEvent) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(event.target as Node)
            ) {
                setPortalsOpen(false);
            }
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setPortalsOpen(false);
            }
        };

        document.addEventListener("mousedown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("mousedown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [portalsOpen]);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
        };
    }, []);

    if (!hasPhone && !hasEmail && !hasPortals) {
        return null;
    }

    const handleCopy = async (field: "phone" | "email", value: string) => {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(field);
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
            copyTimerRef.current = window.setTimeout(() => {
                setCopied(null);
            }, 1600);
        } catch {
            // Clipboard API may be unavailable in restricted contexts
        }
    };

    const contactLinkClass =
        "group inline-flex min-w-0 items-center gap-2 rounded-none py-1.5 text-[13px] font-medium text-primary-foreground/90 transition-colors duration-150 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground sm:text-sm";

    const portalLinkClass =
        "group relative inline-flex shrink-0 items-center gap-1.5 rounded-none px-3 py-2 text-[13px] font-semibold tracking-[0.01em] text-primary-foreground/90 transition-colors duration-150 hover:bg-primary-foreground/10 hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";

    const activePortalCount = systemPortals.filter(
        (link) => Boolean(link.url) && link.url !== "#",
    ).length;

    return (
        <div className="relative z-[60] border-b border-primary-foreground/20 bg-primary text-primary-foreground">
            <div
                className={`${shell} flex min-h-11 items-center justify-between gap-4`}
            >
                {/* Left: Contact details with sharp copy buttons */}
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                    {hasPhone && (
                        <div className="group/item flex min-w-0 items-center gap-1">
                            <a
                                href={`tel:${sanitizePhoneHref(contacts.phone!)}`}
                                className={contactLinkClass}
                            >
                                <Phone
                                    className="h-3.5 w-3.5 shrink-0 opacity-85 transition-opacity group-hover:opacity-100"
                                    aria-hidden="true"
                                />
                                <span className="truncate tabular-nums tracking-[0.02em]">
                                    {contacts.phone}
                                </span>
                            </a>
                            <button
                                type="button"
                                onClick={() =>
                                    handleCopy("phone", contacts.phone!)
                                }
                                aria-label={
                                    copied === "phone"
                                        ? "Phone number copied"
                                        : "Copy phone number"
                                }
                                title={
                                    copied === "phone" ? "Copied" : "Copy phone"
                                }
                                className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-none text-primary-foreground/60 opacity-0 transition-all duration-150 hover:bg-primary-foreground/15 hover:text-primary-foreground focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-foreground group-hover/item:opacity-100 sm:inline-flex"
                            >
                                {copied === "phone" ? (
                                    <Check
                                        className="h-3.5 w-3.5 text-accent"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Copy
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        </div>
                    )}

                    {hasPhone && hasEmail && (
                        <span
                            className="hidden h-4 w-px shrink-0 bg-primary-foreground/25 sm:inline-block"
                            aria-hidden="true"
                        />
                    )}

                    {hasEmail && (
                        <div className="group/item hidden min-w-0 items-center gap-1 sm:flex">
                            <a
                                href={`mailto:${contacts.email}`}
                                className={contactLinkClass}
                            >
                                <Mail
                                    className="h-3.5 w-3.5 shrink-0 opacity-85 transition-opacity group-hover:opacity-100"
                                    aria-hidden="true"
                                />
                                <span className="truncate">
                                    {contacts.email}
                                </span>
                            </a>
                            <button
                                type="button"
                                onClick={() =>
                                    handleCopy("email", contacts.email!)
                                }
                                aria-label={
                                    copied === "email"
                                        ? "Email address copied"
                                        : "Copy email address"
                                }
                                title={
                                    copied === "email" ? "Copied" : "Copy email"
                                }
                                className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-none text-primary-foreground/60 opacity-0 transition-all duration-150 hover:bg-primary-foreground/15 hover:text-primary-foreground focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-foreground group-hover/item:opacity-100 md:inline-flex"
                            >
                                {copied === "email" ? (
                                    <Check
                                        className="h-3.5 w-3.5 text-accent"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Copy
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        </div>
                    )}
                </div>

                {/* Right: Desktop inline portal links */}
                {hasPortals && (
                    <nav
                        aria-label="System portals"
                        className="hidden shrink-0 items-center lg:flex"
                    >
                        {systemPortals.map((link, index) => {
                            const disabled = !link.url || link.url === "#";

                            return (
                                <div
                                    key={`${link.name}-${link.url}`}
                                    className="flex items-center"
                                >
                                    {index > 0 && (
                                        <span
                                            className="h-4 w-px bg-primary-foreground/20"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <a
                                        href={disabled ? undefined : link.url}
                                        target={disabled ? undefined : "_blank"}
                                        rel={
                                            disabled
                                                ? undefined
                                                : "noopener noreferrer"
                                        }
                                        aria-disabled={disabled || undefined}
                                        tabIndex={disabled ? -1 : undefined}
                                        onClick={
                                            disabled
                                                ? (event) =>
                                                      event.preventDefault()
                                                : undefined
                                        }
                                        className={
                                            disabled
                                                ? "inline-flex shrink-0 cursor-not-allowed items-center gap-1.5 rounded-none px-3 py-2 text-[13px] font-medium text-primary-foreground/45"
                                                : portalLinkClass
                                        }
                                    >
                                        {link.icon && (
                                            <i
                                                className={`${link.icon} text-xs opacity-85`}
                                                aria-hidden="true"
                                            />
                                        )}
                                        <span className="whitespace-nowrap">
                                            {link.name}
                                        </span>
                                        {!disabled && (
                                            <ArrowUpRight
                                                className="h-3.5 w-3.5 shrink-0 opacity-60 transition-all duration-150 group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-accent group-hover:opacity-100"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </a>
                                </div>
                            );
                        })}
                    </nav>
                )}

                {/* Right: Mobile & tablet sharp Portals dropdown */}
                {(hasPortals || hasEmail) && (
                    <div ref={menuRef} className="relative shrink-0 lg:hidden">
                        <button
                            type="button"
                            onClick={() => setPortalsOpen((prev) => !prev)}
                            aria-expanded={portalsOpen}
                            aria-haspopup="menu"
                            className="inline-flex items-center gap-2 rounded-none border-l border-primary-foreground/20 px-3 py-2 text-[13px] font-semibold tracking-[0.02em] text-primary-foreground transition-colors hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
                        >
                            <Globe
                                className="h-4 w-4 opacity-85"
                                aria-hidden="true"
                            />
                            <span>{hasPortals ? "Portals" : "Contact"}</span>
                            {hasPortals && activePortalCount > 0 && (
                                <span className="font-mono text-xs tabular-nums text-primary-foreground/75">
                                    ({activePortalCount})
                                </span>
                            )}
                            <ChevronDown
                                className={`h-3.5 w-3.5 opacity-80 transition-transform duration-150 ${
                                    portalsOpen ? "rotate-180" : ""
                                }`}
                                aria-hidden="true"
                            />
                        </button>

                        {portalsOpen && (
                            <div
                                role="menu"
                                aria-label="Quick links"
                                className="absolute right-0 top-full mt-0 w-64 rounded-none border border-border bg-popover text-popover-foreground shadow-xl"
                            >
                                {hasEmail && (
                                    <div className="border-b border-border sm:hidden">
                                        <a
                                            role="menuitem"
                                            href={`mailto:${contacts.email}`}
                                            onClick={() =>
                                                setPortalsOpen(false)
                                            }
                                            className="flex items-center gap-2.5 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                                        >
                                            <Mail
                                                className="h-4 w-4 shrink-0 text-primary"
                                                aria-hidden="true"
                                            />
                                            <span className="truncate">
                                                {contacts.email}
                                            </span>
                                        </a>
                                    </div>
                                )}

                                {hasPortals && (
                                    <div className="py-1">
                                        <p className="px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                                            System Portals
                                        </p>
                                        {systemPortals.map((link) => {
                                            const disabled =
                                                !link.url || link.url === "#";
                                            return (
                                                <a
                                                    key={`mobile-${link.name}-${link.url}`}
                                                    role="menuitem"
                                                    href={
                                                        disabled
                                                            ? undefined
                                                            : link.url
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
                                                        disabled || undefined
                                                    }
                                                    tabIndex={
                                                        disabled
                                                            ? -1
                                                            : undefined
                                                    }
                                                    onClick={(event) => {
                                                        if (disabled) {
                                                            event.preventDefault();
                                                            return;
                                                        }
                                                        setPortalsOpen(false);
                                                    }}
                                                    className={
                                                        disabled
                                                            ? "flex cursor-not-allowed items-center justify-between gap-2 px-4 py-2.5 text-sm text-muted-foreground/60"
                                                            : "flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                                                    }
                                                >
                                                    <span className="flex min-w-0 items-center gap-2.5">
                                                        {link.icon && (
                                                            <i
                                                                className={`${link.icon} w-4 text-center text-primary`}
                                                                aria-hidden="true"
                                                            />
                                                        )}
                                                        <span className="truncate">
                                                            {link.name}
                                                        </span>
                                                    </span>
                                                    {!disabled && (
                                                        <ArrowUpRight
                                                            className="h-4 w-4 shrink-0 text-muted-foreground"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                </a>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
