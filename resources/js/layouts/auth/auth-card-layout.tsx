import { Link } from "@inertiajs/react";
import type { PropsWithChildren } from "react";
import AppLogoIcon from "@/components/app-logo-icon";
import { Card, CardContent } from "@/components/ui/card";
import { useAppData } from "@/hooks/use-app-data";

export default function AuthCardLayout({
    children,
}: PropsWithChildren<{
    name?: string;
    title?: string;
    description?: string;
}>) {
    const { platformName, themes } = useAppData();

    const primary = themes.primary_color;
    const secondary = themes.secondary_color;

    return (
        <div className="relative flex min-h-svh flex-col items-center justify-center gap-6 overflow-hidden bg-background p-6 text-foreground md:p-10">
            <div
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{
                    backgroundImage: `radial-gradient(circle, color-mix(in srgb, ${primary} 8%, transparent) 1.5px, transparent 2px)`,
                    backgroundSize: "22px 22px",
                }}
                aria-hidden="true"
            />
            <div
                className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full opacity-10 blur-3xl"
                style={{ backgroundColor: primary }}
                aria-hidden="true"
            />
            <div
                className="pointer-events-none absolute -bottom-32 left-1/4 h-80 w-80 rounded-full opacity-10 blur-3xl"
                style={{ backgroundColor: secondary }}
                aria-hidden="true"
            />

            <div className="relative flex w-full max-w-md flex-col gap-6">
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

                <div className="flex flex-col gap-4">
                    <Card className="border-0 shadow-lg rounded-2xl">
                        <CardContent className="px-10 py-8">
                            {children}
                        </CardContent>
                    </Card>
                </div>

                <p className="text-center text-xs text-muted-foreground gap-4">
                    © {new Date().getFullYear()} {platformName}. All rights
                    reserved.
                </p>
            </div>
        </div>
    );
}
