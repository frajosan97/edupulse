import { Link } from "@inertiajs/react";
import AppLogoIcon from "@/components/app-logo-icon";
import type { AuthLayoutProps } from "@/types";
import { useAppData } from "@/hooks/use-app-data";

export default function AuthSimpleLayout({ children }: AuthLayoutProps) {
    const { platformName } = useAppData();

    return (
        <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background p-6 text-foreground md:p-10">
            {/* Background pattern */}
            <div
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{
                    backgroundImage:
                        "radial-gradient(circle, color-mix(in srgb, var(--primary) 8%, transparent) 1.5px, transparent 2px)",
                    backgroundSize: "22px 22px",
                }}
                aria-hidden="true"
            />

            {/* Ambient brand glow */}
            <div
                className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full opacity-10 blur-3xl"
                style={{ backgroundColor: "var(--primary)" }}
                aria-hidden="true"
            />

            <div
                className="pointer-events-none absolute -bottom-32 left-1/4 h-80 w-80 rounded-full opacity-10 blur-3xl"
                style={{ backgroundColor: "var(--secondary)" }}
                aria-hidden="true"
            />

            {/* Authentication content */}
            <div className="relative w-full max-w-sm">
                <div className="flex flex-col gap-8">
                    {/* Application logo */}
                    <div className="flex flex-col items-center gap-4">
                        <Link
                            href="/"
                            aria-label={platformName}
                            className="group flex flex-col items-center font-semibold"
                        >
                            <AppLogoIcon className="mb-1 size-20 shrink-0 object-contain bg-transparent shadow-none transition-transform duration-200 group-hover:-translate-y-0.5" />

                            <span className="sr-only">{platformName}</span>
                        </Link>
                    </div>

                    {/* Authentication form */}
                    {children}
                </div>
            </div>
        </div>
    );
}
