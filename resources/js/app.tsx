import { createInertiaApp } from "@inertiajs/react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { initializeTheme } from "@/hooks/use-appearance";
import AppLayout from "@/layouts/app-layout";
import AuthLayout from "@/layouts/auth-layout";
import SettingsLayout from "@/layouts/settings/layout";

type InjectedTheme = {
    primary: string;
    primaryForeground: string;
    secondary: string;
    secondaryForeground: string;
};

declare global {
    interface Window {
        __THEME__?: InjectedTheme;
    }
}

if (typeof window !== "undefined" && window.__THEME__) {
    const root = document.documentElement;
    root.style.setProperty("--primary", window.__THEME__.primary);
    root.style.setProperty(
        "--primary-foreground",
        window.__THEME__.primaryForeground,
    );
    root.style.setProperty("--secondary", window.__THEME__.secondary);
    root.style.setProperty(
        "--secondary-foreground",
        window.__THEME__.secondaryForeground,
    );
}

initializeTheme();

const appName = import.meta.env.VITE_APP_NAME || "Laravel";

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name.startsWith("auth/"):
                return AuthLayout;
            case name.startsWith("settings/"):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: "#4B5563",
    },
});
