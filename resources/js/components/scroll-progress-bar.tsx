// components/ScrollProgressBar.tsx
import { useScrollProgress } from "@/hooks/use-scroll-progress";
import { motion } from "framer-motion";

interface ScrollProgressBarProps {
    className?: string;
}

export function ScrollProgressBar({ className }: ScrollProgressBarProps) {
    const progress = useScrollProgress();

    return (
        <motion.div
            style={{ scaleX: progress }}
            className={
                className ??
                "fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-gradient-to-r from-primary to-secondary"
            }
            aria-hidden="true"
        />
    );
}
