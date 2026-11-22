import { GraduationCap, Mail, Phone, Sun, Moon } from "lucide-react";
import { shell } from "../../shared/tokens";
import { useAppData } from "@/hooks/use-app-data";
import { useAppearance } from "@/hooks/use-appearance";

export default function TopBar() {
    const { contacts, systemPortals } = useAppData();
    const { resolvedAppearance, updateAppearance } = useAppearance();

    const isDark = resolvedAppearance === "dark";

    return (
        <div className="relative z-[60] bg-primary text-primary-foreground">
            <div
                className={`${shell} flex min-h-11 items-center justify-between gap-3 py-1.5 text-sm`}
            >
                {/* Motto */}
                <div className="flex min-w-0 items-center gap-2 font-semibold">
                    <GraduationCap
                        size={18}
                        className="shrink-0"
                        aria-hidden="true"
                    />

                    <span className="hidden truncate sm:inline">
                        {contacts.motto || "Trusted By 500+ Schools Nationwide"}
                    </span>

                    <span className="sm:hidden">
                        {contacts.motto ? "EduPulse" : "500+ Schools"}
                    </span>
                </div>

                {/* Contact details, portals and theme toggle */}
                <div className="flex shrink-0 items-center gap-3 sm:gap-5">
                    {contacts.phone && (
                        <a
                            href={`tel:${contacts.phone}`}
                            className="hidden items-center gap-1.5 hover:underline md:inline-flex"
                        >
                            <Phone size={14} aria-hidden="true" />
                            <span>{contacts.phone}</span>
                        </a>
                    )}

                    {contacts.email && (
                        <a
                            href={`mailto:${contacts.email}`}
                            className="hidden items-center gap-1.5 hover:underline lg:inline-flex"
                        >
                            <Mail size={14} aria-hidden="true" />
                            <span>{contacts.email}</span>
                        </a>
                    )}

                    {systemPortals.map((portal) => (
                        <a
                            key={portal.url}
                            href={portal.url}
                            className="hidden items-center gap-1.5 hover:underline sm:inline-flex"
                        >
                            <i className={portal.icon} aria-hidden="true" />
                            <span>{portal.name}</span>
                        </a>
                    ))}

                    {/* Light / Dark toggle */}
                    <button
                        type="button"
                        onClick={() =>
                            updateAppearance(isDark ? "light" : "dark")
                        }
                        aria-label={
                            isDark
                                ? "Switch to light mode"
                                : "Switch to dark mode"
                        }
                        title={
                            isDark
                                ? "Switch to light mode"
                                : "Switch to dark mode"
                        }
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-primary-foreground/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
                    >
                        {isDark ? (
                            <Sun size={18} strokeWidth={2} aria-hidden="true" />
                        ) : (
                            <Moon
                                size={18}
                                strokeWidth={2}
                                aria-hidden="true"
                            />
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
