import { motion, useScroll, useSpring } from "framer-motion";
import { PropsWithChildren, useEffect, useState } from "react";

const THEME_KEY = "edupulse-theme";

function getInitialTheme(): boolean {
    if (typeof window === "undefined") return false;

    const savedTheme = localStorage.getItem(THEME_KEY);

    if (savedTheme === "dark") return true;
    if (savedTheme === "light") return false;

    return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export default function GuestLayout({ children }: PropsWithChildren) {
    const [dark, setDark] = useState<boolean>(getInitialTheme);

    const { scrollYProgress } = useScroll();

    const progress = useSpring(scrollYProgress, {
        stiffness: 140,
        damping: 28,
        restDelta: 0.001,
    });

    useEffect(() => {
        const root = document.documentElement;

        root.classList.toggle("dark", dark);
        root.style.colorScheme = dark ? "dark" : "light";

        localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    }, [dark]);

    // Follow system changes when the user has not explicitly selected a theme.
    useEffect(() => {
        const media = window.matchMedia("(prefers-color-scheme: dark)");

        const handleSystemThemeChange = (event: MediaQueryListEvent) => {
            const savedTheme = localStorage.getItem(THEME_KEY);

            if (savedTheme !== "dark" && savedTheme !== "light") {
                setDark(event.matches);
            }
        };

        media.addEventListener("change", handleSystemThemeChange);

        return () => {
            media.removeEventListener("change", handleSystemThemeChange);
        };
    }, []);

    return (
        <div className="relative min-h-screen bg-background font-sans text-foreground antialiased">
            {/* Scroll progress bar follows the active brand theme */}
            <motion.div
                style={{ scaleX: progress }}
                className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-gradient-to-r from-primary to-secondary"
                aria-hidden="true"
            />

            {children}
        </div>
    );
}
