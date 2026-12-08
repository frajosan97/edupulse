// hooks/useScrollProgress.ts
import { useScroll, useSpring } from "framer-motion";

interface UseScrollProgressOptions {
    stiffness?: number;
    damping?: number;
    restDelta?: number;
}

export function useScrollProgress({
    stiffness = 140,
    damping = 28,
    restDelta = 0.001,
}: UseScrollProgressOptions = {}) {
    const { scrollYProgress } = useScroll();

    const progress = useSpring(scrollYProgress, {
        stiffness,
        damping,
        restDelta,
    });

    return progress;
}