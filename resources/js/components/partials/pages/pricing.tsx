import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Gift, Minus, Package, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { kes, shell } from "@/lib/tokens";
import { BUNDLES, MODULES, type ModuleItem } from "@/lib/data";
import Img from "@/lib/img";

type SelectedMap = Record<string, ModuleItem>;

interface SelectButtonProps {
    selected: boolean;
    onClick: () => void;
    children: React.ReactNode;
}

function SelectButton({ selected, onClick, children }: SelectButtonProps) {
    return (
        <motion.button
            type="button"
            onClick={onClick}
            whileTap={{ scale: 0.97 }}
            aria-pressed={selected}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 border-primary py-3 text-[15px] font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                selected
                    ? "bg-primary text-primary-foreground"
                    : "bg-transparent text-primary hover:bg-primary/10"
            }`}
        >
            {selected ? (
                <>
                    <Check size={18} strokeWidth={3} />
                    Selected
                </>
            ) : (
                children
            )}
        </motion.button>
    );
}

interface PlanCardProps {
    item: ModuleItem;
    selected: boolean;
    onToggle: () => void;
    label: string;
}

function PlanCard({ item, selected, onToggle, label }: PlanCardProps) {
    const [open, setOpen] = useState(false);
    const Icon = item.icon;
    const hasMore = (item.more?.length ?? 0) > 0;

    return (
        <motion.article
            layout="position"
            variants={{
                hidden: { opacity: 0, y: 28 },
                show: {
                    opacity: 1,
                    y: 0,
                    transition: {
                        duration: 0.5,
                        ease: [0.22, 1, 0.36, 1],
                    },
                },
            }}
            whileHover={{ y: -6 }}
            className={`relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-xl ${
                selected
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border"
            }`}
        >
            {item.best && (
                <span className="absolute right-3 top-3 z-10 rounded-full border border-primary/20 bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow">
                    Best value
                </span>
            )}

            <div className="relative">
                <Img
                    src={item.image}
                    alt=""
                    icon={Icon}
                    className="h-36 w-full"
                    imgClassName="transition-transform duration-700 hover:scale-110"
                />

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent" />

                <span className="absolute -bottom-5 left-5 flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card text-primary shadow-lg">
                    <Icon size={22} strokeWidth={1.75} />
                </span>
            </div>

            <div className="flex flex-1 flex-col px-5 pb-5 pt-9">
                <h3 className="text-xl font-bold text-foreground">
                    {item.name}
                </h3>

                <p className="mt-1.5 min-h-[44px] text-sm leading-snug text-muted-foreground">
                    {item.description}
                </p>

                <div className="mt-4 border-t border-border pt-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        {label}
                    </h4>

                    <ul className="mt-3 space-y-2">
                        {item.features.map((feature) => (
                            <li
                                key={feature}
                                className="flex items-start gap-2.5 text-sm leading-snug text-muted-foreground"
                            >
                                <Check
                                    size={15}
                                    strokeWidth={3}
                                    className="mt-0.5 shrink-0 text-primary"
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
                                animate={{
                                    height: "auto",
                                    opacity: 1,
                                }}
                                exit={{
                                    height: 0,
                                    opacity: 0,
                                }}
                                transition={{
                                    duration: 0.28,
                                    ease: "easeInOut",
                                }}
                                className="overflow-hidden"
                            >
                                <div className="space-y-2 pt-2">
                                    {item.more!.map((feature) => (
                                        <li
                                            key={feature}
                                            className="flex items-start gap-2.5 text-sm leading-snug text-muted-foreground"
                                        >
                                            <Check
                                                size={15}
                                                strokeWidth={3}
                                                className="mt-0.5 shrink-0 text-primary"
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
                            className="mt-4 flex items-center gap-1.5 rounded text-sm font-semibold text-primary transition-colors hover:text-primary/80 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            {open ? <Minus size={14} /> : <Plus size={14} />}

                            {open
                                ? "Show Less"
                                : `Show More (${item.more!.length} more)`}
                        </button>
                    )}
                </div>

                <div className="mt-auto pt-6">
                    {item.was && (
                        <div className="text-sm text-muted-foreground line-through">
                            {kes(item.was)}
                        </div>
                    )}

                    <div className="flex items-baseline gap-1.5">
                        <span className="text-[28px] font-extrabold leading-none text-primary">
                            {kes(item.price)}
                        </span>

                        <span className="text-sm font-medium text-muted-foreground">
                            / Yearly
                        </span>
                    </div>

                    <div className="mt-4">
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
}

function SelectionBar({ selected, clear, demoUrl }: SelectionBarProps) {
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

interface PricingProps {
    demoUrl: string;
}

export default function Pricing({ demoUrl }: PricingProps) {
    const [tab, setTab] = useState<"modules" | "bundles">("modules");
    const [selected, setSelected] = useState<SelectedMap>({});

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
                className="scroll-mt-20 bg-muted/50 pb-24 pt-20"
            >
                <div className={shell}>
                    <div className="text-center">
                        <motion.h2
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
                        >
                            Flexible Pricing for Every School
                        </motion.h2>

                        <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground sm:text-lg">
                            Buy modules individually or save big with bundles
                        </p>

                        <div
                            role="tablist"
                            aria-label="Pricing type"
                            className="mx-auto mt-8 inline-flex flex-wrap justify-center gap-1 rounded-full border border-border bg-card p-1 shadow-sm"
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
                                        className={`relative flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-[15px] ${
                                            active
                                                ? "text-primary-foreground"
                                                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                        }`}
                                    >
                                        {active && (
                                            <motion.span
                                                layoutId="price-pill"
                                                className="absolute inset-0 rounded-full bg-primary"
                                                transition={{
                                                    type: "spring",
                                                    stiffness: 380,
                                                    damping: 32,
                                                }}
                                            />
                                        )}

                                        <span className="relative flex items-center gap-2">
                                            <Icon size={18} />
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
                            initial="hidden"
                            whileInView="show"
                            viewport={{
                                once: true,
                                margin: "-80px",
                            }}
                            exit={{
                                opacity: 0,
                                y: 10,
                                transition: { duration: 0.15 },
                            }}
                            variants={{
                                hidden: {},
                                show: {
                                    transition: {
                                        staggerChildren: 0.09,
                                    },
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
                                    selected={!!selected[item.id]}
                                    onToggle={() => toggle(item)}
                                    label={
                                        tab === "modules"
                                            ? "Key features:"
                                            : "Includes:"
                                    }
                                />
                            ))}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </section>

            <SelectionBar selected={selected} clear={clear} demoUrl={demoUrl} />
        </>
    );
}
