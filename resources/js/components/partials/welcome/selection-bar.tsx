import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { kes } from "../../shared/tokens";
import type { SelectedMap } from "../../shared/data";

interface SelectionBarProps {
    selected: SelectedMap;
    clear: () => void;
    demoUrl: string;
}

/** Sticky summary so people can see what they picked and what it costs. */
export default function SelectionBar({
    selected,
    clear,
    demoUrl,
}: SelectionBarProps) {
    const items = Object.values(selected);

    const total = items.reduce((sum, item) => sum + item.price, 0);

    const bundleSaving =
        !Object.keys(selected).some((key) => key.startsWith("bundle")) &&
        total > 62000
            ? total - 62000
            : 0;

    return (
        <AnimatePresence>
            {items.length > 0 && (
                <motion.div
                    initial={{ y: 90, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 90, opacity: 0 }}
                    transition={{
                        type: "spring",
                        stiffness: 340,
                        damping: 30,
                    }}
                    className="fixed inset-x-0 bottom-4 z-50 px-4"
                >
                    <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 pl-5 text-card-foreground shadow-2xl ring-1 ring-border/50">
                        {/* Selection summary */}
                        <div className="min-w-0">
                            <div className="text-sm text-muted-foreground">
                                {items.length} selected ·{" "}
                                <span className="truncate">
                                    {items.map((item) => item.name).join(", ")}
                                </span>
                            </div>

                            <div className="text-lg font-bold text-foreground">
                                {kes(total)}{" "}
                                <span className="text-sm font-medium text-muted-foreground">
                                    / Yearly
                                </span>
                            </div>

                            {bundleSaving > 0 && (
                                <div className="text-xs font-medium text-primary">
                                    Tip: the Complete Bundle would save you{" "}
                                    {kes(bundleSaving)}.
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={clear}
                                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-accent hover:text-accent-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                Clear
                            </button>

                            <a
                                href={demoUrl}
                                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                            >
                                Request quote
                                <ArrowRight size={16} />
                            </a>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
