import { Mail, Phone } from "lucide-react";

import { shell } from "@/lib/tokens";
import { useAppData } from "@/hooks/use-app-data";

export default function TopBar() {
    const { contacts, systemPortals } = useAppData();

    const linkClass =
        "inline-flex min-w-0 items-center gap-1.5 px-2 py-1 text-primary-foreground/90 transition-colors duration-200 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";

    return (
        <div className="relative z-[60] border-b border-primary-foreground/15 bg-primary text-primary-foreground">
            <div
                className={`${shell} flex min-h-11 items-center justify-between gap-3 py-2 text-xs sm:text-sm`}
            >
                {/* Contact details */}
                <div className="flex min-w-0 items-center gap-1 sm:gap-3">
                    {contacts.phone && (
                        <a href={`tel:${contacts.phone}`} className={linkClass}>
                            <Phone
                                size={14}
                                className="shrink-0"
                                aria-hidden="true"
                            />
                            <span className="truncate">{contacts.phone}</span>
                        </a>
                    )}

                    {contacts.email && (
                        <a
                            href={`mailto:${contacts.email}`}
                            className={`${linkClass} hidden md:inline-flex`}
                        >
                            <Mail
                                size={14}
                                className="shrink-0"
                                aria-hidden="true"
                            />
                            <span className="truncate">{contacts.email}</span>
                        </a>
                    )}
                </div>

                {/* Portal links - hidden on small and medium screens */}
                {systemPortals.length > 0 && (
                    <nav
                        aria-label="System portals"
                        className="hidden shrink-0 items-center gap-1 lg:flex"
                    >
                        {systemPortals.map((link) => {
                            const disabled = !link.url || link.url === "#";

                            return (
                                <a
                                    key={`${link.name}-${link.url}`}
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
                                            ? (event) => event.preventDefault()
                                            : undefined
                                    }
                                    className={linkClass}
                                >
                                    {link.icon && (
                                        <i
                                            className={link.icon}
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span>{link.name}</span>
                                </a>
                            );
                        })}
                    </nav>
                )}
            </div>
        </div>
    );
}
