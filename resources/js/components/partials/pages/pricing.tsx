// resources/js/components/pricing.tsx
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Gift, Minus, Package, Plus } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { BUNDLES, MODULES, type ModuleItem } from "@/lib/data";
import Img from "@/lib/img";
import { kes, shell } from "@/lib/tokens";

type SelectedMap = Record<string, ModuleItem>;

interface SelectButtonProps {
    selected: boolean;
    onClick: () => void;
    children: ReactNode;
}

function SelectButton({ selected, onClick, children }: SelectButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`flex w-full items-center justify-center gap-2 rounded-none border-2 border-primary py-3.5 text-sm font-bold uppercase tracking-[0.1em] transition-colors active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                selected
                    ? "bg-primary text-primary-foreground"
                    : "bg-transparent text-primary hover:bg-primary hover:text-primary-foreground"
            }`}
        >
            {selected ? (
                <>
                    <Check
                        className="h-4 w-4"
                        strokeWidth={3}
                        aria-hidden="true"
                    />
                    Selected
                </>
            ) : (
                children
            )}
        </button>
    );
}

interface PlanCardProps {
    item: ModuleItem;
    selected: boolean;
    onToggle: () => void;
    label: string;
    reduceMotion: boolean | null;
}

function PlanCard({
    item,
    selected,
    onToggle,
    label,
    reduceMotion,
}: PlanCardProps) {
    const [open, setOpen] = useState(false);
    const Icon = item.icon;
    const hasMore = (item.more?.length ?? 0) > 0;

    return (
        <motion.article
            layout="position"
            variants={{
                hidden: { opacity: 0, y: reduceMotion ? 0 : 18 },
                show: {
                    opacity: 1,
                    y: 0,
                    transition: {
                        duration: reduceMotion ? 0 : 0.35,
                        ease: [0.22, 1, 0.36, 1],
                    },
                },
            }}
            className={`group relative flex flex-col overflow-hidden rounded-none border bg-card transition-colors duration-200 ${
                selected
                    ? "border-2 border-primary"
                    : "border-border hover:border-primary/50"
            }`}
        >
            {item.best && (
                <span className="absolute right-0 top-0 z-10 rounded-none bg-accent px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-accent-foreground">
                    Best value
                </span>
            )}

            <div className="relative border-b border-border">
                <Img
                    src={item.image}
                    alt=""
                    icon={Icon}
                    className="h-40 w-full rounded-none"
                    imgClassName={
                        reduceMotion
                            ? ""
                            : "transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    }
                />

                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/20 to-transparent"
                />

                <span className="absolute -bottom-5 left-6 flex h-11 w-11 items-center justify-center rounded-none border border-border bg-card text-primary">
                    <Icon
                        className="h-5 w-5"
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />
                </span>
            </div>

            <div className="flex flex-1 flex-col px-6 pb-6 pt-9">
                <h3 className="text-xl font-extrabold leading-tight tracking-[-0.02em] text-foreground sm:text-2xl">
                    {item.name}
                </h3>

                <p className="mt-2 min-h-[48px] text-[15px] leading-relaxed text-muted-foreground">
                    {item.description}
                </p>

                <div className="mt-5 border-t border-border pt-5">
                    <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        {label}
                    </h4>

                    <ul className="mt-3.5 space-y-2.5">
                        {item.features.map((feature) => (
                            <li
                                key={feature}
                                className="flex items-start gap-2.5 text-[15px] leading-snug text-muted-foreground"
                            >
                                <Check
                                    className="mt-1 h-4 w-4 shrink-0 text-primary"
                                    strokeWidth={2.75}
                                    aria-hidden="true"
                                />
                                <span>{feature}</span>
                            </li>
                        ))}
                    </ul>

                    <AnimatePresence initial={false}>
                        {open && hasMore && (
                            <motion.ul
                                key="more"
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{
                                    duration: reduceMotion ? 0 : 0.25,
                                    ease: "easeInOut",
                                }}
                                className="overflow-hidden"
                            >
                                <div className="space-y-2.5 pt-2.5">
                                    {item.more!.map((feature) => (
                                        <li
                                            key={feature}
                                            className="flex items-start gap-2.5 text-[15px] leading-snug text-muted-foreground"
                                        >
                                            <Check
                                                className="mt-1 h-4 w-4 shrink-0 text-primary"
                                                strokeWidth={2.75}
                                                aria-hidden="true"
                                            />
                                            <span>{feature}</span>
                                        </li>
                                    ))}
                                </div>
                            </motion.ul>
                        )}
                    </AnimatePresence>

                    {hasMore && (
                        <button
                            type="button"
                            onClick={() => setOpen((value) => !value)}
                            aria-expanded={open}
                            className="mt-4 inline-flex items-center gap-1.5 rounded-none text-sm font-bold text-primary transition-colors hover:text-primary/75 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            {open ? (
                                <Minus className="h-4 w-4" aria-hidden="true" />
                            ) : (
                                <Plus className="h-4 w-4" aria-hidden="true" />
                            )}
                            <span>
                                {open
                                    ? "Show less"
                                    : `Show ${item.more!.length} more`}
                            </span>
                        </button>
                    )}
                </div>

                <div className="mt-auto pt-7">
                    {item.was && (
                        <div className="font-mono text-sm tabular-nums text-muted-foreground line-through">
                            {kes(item.was)}
                        </div>
                    )}

                    <div className="flex items-baseline gap-2">
                        <span className="font-mono text-3xl font-extrabold leading-none tracking-[-0.03em] tabular-nums text-primary sm:text-[34px]">
                            {kes(item.price)}
                        </span>

                        <span className="text-sm font-semibold text-muted-foreground">
                            / year
                        </span>
                    </div>

                    <div className="mt-5">
                        <SelectButton selected={selected} onClick={onToggle}>
                            {item.id.startsWith("bundle")
                                ? "Select Bundle"
                                : "Select Module"}
                        </SelectButton>
                    </div>
                </div>
            </div>
        </motion.article>
    );
}

interface SelectionBarProps {
    selected: SelectedMap;
    clear: () => void;
    demoUrl: string;
    reduceMotion: boolean | null;
}

function SelectionBar({
    selected,
    clear,
    demoUrl,
    reduceMotion,
}: SelectionBarProps) {
    const items = Object.values(selected);
    const total = items.reduce((sum, item) => sum + item.price, 0);

    // Derive bundle comparison dynamically from BUNDLES instead of a magic constant.
    const bestBundle = useMemo(() => {
        if (!BUNDLES.length) return null;
        return (
            BUNDLES.find((bundle) => bundle.best) ??
            BUNDLES.reduce((max, bundle) =>
                bundle.price > max.price ? bundle : max,
            )
        );
    }, []);

    const hasBundleSelected = Object.keys(selected).some((key) =>
        key.startsWith("bundle"),
    );

    const bundleSaving =
        !hasBundleSelected && bestBundle && total > bestBundle.price
            ? total - bestBundle.price
            : 0;

    return (
        <AnimatePresence>
            {items.length > 0 && (
                <motion.div
                    initial={reduceMotion ? false : { y: 90, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reduceMotion ? undefined : { y: 90, opacity: 0 }}
                    transition={
                        reduceMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 320, damping: 30 }
                    }
                    className="fixed inset-x-0 bottom-0 z-50 px-0 sm:bottom-5 sm:px-5"
                >
                    <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 rounded-none border border-border border-t-2 border-t-primary bg-card px-5 py-4 text-card-foreground shadow-2xl sm:px-6">
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-muted-foreground">
                                <span className="font-bold text-foreground tabular-nums">
                                    {items.length} selected
                                </span>{" "}
                                · {items.map((item) => item.name).join(", ")}
                            </p>

                            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                                <span className="font-mono text-xl font-extrabold tabular-nums text-foreground sm:text-2xl">
                                    {kes(total)}{" "}
                                    <span className="font-sans text-sm font-medium text-muted-foreground">
                                        / year
                                    </span>
                                </span>

                                {bundleSaving > 0 && bestBundle && (
                                    <span className="text-xs font-bold uppercase tracking-[0.06em] text-primary">
                                        Save {kes(bundleSaving)} with{" "}
                                        {bestBundle.name}
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5">
                            <button
                                type="button"
                                onClick={clear}
                                className="rounded-none border border-border px-4 py-2.5 text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                Clear
                            </button>

                            <a
                                href={demoUrl}
                                className="inline-flex items-center gap-2 rounded-none bg-primary px-5 py-2.5 text-sm font-bold uppercase tracking-[0.1em] text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                            >
                                Request quote
                                <ArrowRight
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </a>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

interface PricingProps {
    demoUrl: string;
}

export default function Pricing({ demoUrl }: PricingProps) {
    const [tab, setTab] = useState<"modules" | "bundles">("modules");
    const [selected, setSelected] = useState<SelectedMap>({});
    const reduceMotion = useReducedMotion();

    const toggle = (item: ModuleItem) => {
        setSelected((prev) => {
            const next = { ...prev };
            if (next[item.id]) {
                delete next[item.id];
            } else {
                next[item.id] = item;
            }
            return next;
        });
    };

    const clear = () => setSelected({});

    const tabs = useMemo(
        () => [
            {
                id: "modules" as const,
                label: "Buy Individual Modules",
                icon: Package,
            },
            {
                id: "bundles" as const,
                label: "Save with Bundles",
                icon: Gift,
            },
        ],
        [],
    );

    const list: ModuleItem[] = tab === "modules" ? MODULES : BUNDLES;

    return (
        <>
            <section
                id="pricing"
                className="scroll-mt-20 border-y border-border bg-muted/40 py-20 sm:py-24"
            >
                <div className={shell}>
                    <div className="text-center">
                        <p className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-primary sm:text-[13px]">
                            <span
                                className="h-[2px] w-8 bg-primary"
                                aria-hidden="true"
                            />
                            Pricing
                            <span
                                className="h-[2px] w-8 bg-primary"
                                aria-hidden="true"
                            />
                        </p>

                        <h2 className="mt-4 text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-foreground sm:text-5xl">
                            Flexible Pricing for Every School
                        </h2>

                        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                            Buy modules individually or save with complete
                            annual bundles.
                        </p>

                        {/* Sharp segmented tab switcher */}
                        <div
                            role="tablist"
                            aria-label="Pricing type"
                            className="mx-auto mt-9 inline-flex flex-wrap justify-center rounded-none border border-border bg-card p-1"
                        >
                            {tabs.map(({ id, label, icon: Icon }) => {
                                const active = tab === id;

                                return (
                                    <button
                                        key={id}
                                        role="tab"
                                        aria-selected={active}
                                        type="button"
                                        onClick={() => setTab(id)}
                                        className={`relative flex items-center gap-2 rounded-none px-6 py-3 text-sm font-bold uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                                            active
                                                ? "text-primary-foreground"
                                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                        }`}
                                    >
                                        {active && (
                                            <motion.span
                                                layoutId="price-tab-bar"
                                                className="absolute inset-0 rounded-none bg-primary"
                                                transition={
                                                    reduceMotion
                                                        ? { duration: 0 }
                                                        : {
                                                              type: "spring",
                                                              stiffness: 380,
                                                              damping: 32,
                                                          }
                                                }
                                            />
                                        )}

                                        <span className="relative flex items-center gap-2">
                                            <Icon
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                            {label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={tab}
                            initial={reduceMotion ? false : "hidden"}
                            animate="show"
                            exit={
                                reduceMotion
                                    ? undefined
                                    : {
                                          opacity: 0,
                                          transition: { duration: 0.14 },
                                      }
                            }
                            variants={{
                                hidden: {},
                                show: {
                                    transition: reduceMotion
                                        ? { duration: 0 }
                                        : { staggerChildren: 0.06 },
                                },
                            }}
                            className={`mt-12 grid items-stretch gap-6 ${
                                tab === "modules"
                                    ? "sm:grid-cols-2 xl:grid-cols-4"
                                    : "md:grid-cols-2 lg:grid-cols-3"
                            }`}
                        >
                            {list.map((item) => (
                                <PlanCard
                                    key={item.id}
                                    item={item}
                                    selected={Boolean(selected[item.id])}
                                    onToggle={() => toggle(item)}
                                    label={
                                        tab === "modules"
                                            ? "Key features"
                                            : "Includes"
                                    }
                                    reduceMotion={reduceMotion}
                                />
                            ))}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </section>

            <SelectionBar
                selected={selected}
                clear={clear}
                demoUrl={demoUrl}
                reduceMotion={reduceMotion}
            />
        </>
    );
}
