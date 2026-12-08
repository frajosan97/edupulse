// components/page-hero.tsx
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { Link } from "@inertiajs/react";
import { shell } from "@/lib/tokens";

export interface BreadcrumbLink {
    label: string;
    href?: string;
}

export interface PageHeroProps {
    title?: string;
    description?: string;
    image?: string;
    breadcrumbs?: BreadcrumbLink[];
    eyebrow?: string;
    align?: "left" | "center";
    overlay?: "auto" | "light" | "dark" | "none";
    pattern?: boolean;
    className?: string;
    children?: React.ReactNode;
}

const DEFAULT_TITLE = "Contact us";

export default function PageHero({
    title = DEFAULT_TITLE,
    description,
    image,
    breadcrumbs,
    eyebrow,
    align = "center",
    overlay = "auto",
    pattern = true,
    className = "",
    children,
}: PageHeroProps) {
    const centered = align === "center";
    const hasImage = !!image;

    const resolvedOverlay =
        overlay === "auto" ? (hasImage ? "dark" : "none") : overlay;

    const onImage = hasImage && resolvedOverlay === "dark";
    const onBrand = !hasImage;
    const inverse = onImage || onBrand;

    const overlayCls =
        resolvedOverlay === "dark"
            ? "bg-foreground/70"
            : resolvedOverlay === "light"
              ? "bg-background/80"
              : "";

    const textCls = inverse ? "text-primary-foreground" : "text-foreground";
    const subTextCls = inverse
        ? "text-primary-foreground/85"
        : "text-muted-foreground";

    const crumbLinkCls = inverse
        ? "text-primary-foreground/75 hover:text-primary-foreground"
        : "text-muted-foreground hover:text-foreground";
    const crumbCurrentCls = inverse
        ? "text-primary-foreground"
        : "text-foreground";
    const crumbSepCls = inverse
        ? "text-primary-foreground/50"
        : "text-muted-foreground/60";

    const eyebrowCls = inverse
        ? "border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground backdrop-blur-sm"
        : "border-primary/25 bg-primary/10 text-primary";

    /**
     * Surface:
     * - With image  → neutral base, photo covers it
     * - No image    → layered navy gradient using theme tokens
     */
    const surfaceCls = hasImage
        ? "bg-muted/40"
        : "bg-[linear-gradient(135deg,var(--primary)_0%,color-mix(in_oklab,var(--primary)_78%,var(--foreground))_45%,color-mix(in_oklab,var(--primary)_55%,var(--foreground))_100%)]";

    return (
        <section
            className={`relative isolate overflow-hidden ${surfaceCls} ${className}`}
        >
            {hasImage && (
                <img
                    src={image}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 -z-20 h-full w-full object-cover"
                />
            )}

            {hasImage && resolvedOverlay !== "none" && (
                <div
                    aria-hidden="true"
                    className={`absolute inset-0 -z-10 ${overlayCls}`}
                />
            )}

            {pattern && (
                <PatternBackground onImage={onImage} onBrand={onBrand} />
            )}

            <div className={`${shell} relative py-20 sm:py-28`}>
                <div
                    className={`flex flex-col ${
                        centered ? "items-center text-center" : "items-start"
                    }`}
                >
                    {/* Breadcrumbs */}
                    {breadcrumbs && breadcrumbs.length > 0 && (
                        <motion.nav
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4 }}
                            aria-label="Breadcrumb"
                            className="mb-5"
                        >
                            <ol
                                className={`flex flex-wrap items-center gap-1.5 text-sm font-medium ${
                                    centered ? "justify-center" : ""
                                }`}
                            >
                                {breadcrumbs.map((crumb, index) => {
                                    const isLast =
                                        index === breadcrumbs.length - 1;

                                    return (
                                        <li
                                            key={`${crumb.label}-${index}`}
                                            className="flex items-center gap-1.5"
                                        >
                                            {crumb.href && !isLast ? (
                                                <Link
                                                    href={crumb.href}
                                                    className={`transition-colors ${crumbLinkCls}`}
                                                >
                                                    {crumb.label}
                                                </Link>
                                            ) : (
                                                <span
                                                    aria-current={
                                                        isLast
                                                            ? "page"
                                                            : undefined
                                                    }
                                                    className={
                                                        isLast
                                                            ? crumbCurrentCls
                                                            : crumbLinkCls
                                                    }
                                                >
                                                    {crumb.label}
                                                </span>
                                            )}

                                            {!isLast && (
                                                <ChevronRight
                                                    size={14}
                                                    className={crumbSepCls}
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </li>
                                    );
                                })}
                            </ol>
                        </motion.nav>
                    )}

                    {/* Eyebrow */}
                    {eyebrow && (
                        <motion.span
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.05 }}
                            className={`mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${eyebrowCls}`}
                        >
                            {eyebrow}
                        </motion.span>
                    )}

                    {/* Title */}
                    <motion.h1
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: 0.5,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl ${textCls}`}
                    >
                        {title}
                    </motion.h1>

                    {/* Description */}
                    {description && (
                        <motion.p
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.5,
                                delay: 0.1,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            className={`mt-4 max-w-2xl text-base leading-relaxed sm:text-lg ${subTextCls}`}
                        >
                            {description}
                        </motion.p>
                    )}

                    {children && (
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.5,
                                delay: 0.2,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            className="mt-8"
                        >
                            {children}
                        </motion.div>
                    )}
                </div>
            </div>
        </section>
    );
}

/**
 * Layered professional background:
 *  1. Fine dot grid (22px), masked radially so it fades out.
 *  2. Diagonal pinstripe accent, very subtle, right-anchored.
 *  3. Two large radial glows for depth.
 * All colours use theme tokens; no hardcoded hex.
 */
function PatternBackground({
    onImage,
    onBrand,
}: {
    onImage: boolean;
    onBrand: boolean;
}) {
    const inverse = onImage || onBrand;

    // Dot ink + opacity chosen statically so Tailwind can see the classes.
    const dotCls = inverse
        ? "text-primary-foreground/[0.16]"
        : "text-foreground/[0.12]";

    // Pinstripe ink
    const stripeCls = inverse
        ? "text-primary-foreground/[0.05]"
        : "text-foreground/[0.04]";

    // Radial mask used for both grids so edges feather out cleanly.
    const radialMask =
        "radial-gradient(ellipse 85% 70% at 50% 35%, black 25%, transparent 78%)";

    return (
        <>
            {/* 1. Fine dot grid */}
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 -z-10 ${dotCls}`}
                style={{
                    backgroundImage:
                        "radial-gradient(currentColor 1px, transparent 1px)",
                    backgroundSize: "22px 22px",
                    maskImage: radialMask,
                    WebkitMaskImage: radialMask,
                }}
            />

            {/* 2. Diagonal pinstripe accent — anchored right, masked from the left */}
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 right-0 -z-10 w-1/2 ${stripeCls}`}
                style={{
                    backgroundImage:
                        "repeating-linear-gradient(135deg, currentColor 0 1px, transparent 1px 14px)",
                    maskImage:
                        "linear-gradient(to left, black 0%, black 40%, transparent 85%)",
                    WebkitMaskImage:
                        "linear-gradient(to left, black 0%, black 40%, transparent 85%)",
                }}
            />

            {/* 3. Layered radial glows for depth */}
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -left-32 -top-32 -z-10 h-[28rem] w-[28rem] rounded-full blur-3xl ${
                    inverse ? "bg-primary-foreground/10" : "bg-primary/20"
                }`}
            />
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -right-24 bottom-0 -z-10 h-80 w-80 rounded-full blur-3xl ${
                    inverse ? "bg-primary-foreground/[0.08]" : "bg-primary/12"
                }`}
            />
            {/* Subtle central highlight to give the gradient a "spotlight" feel */}
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-1/2 top-0 -z-10 h-56 w-[40rem] -translate-x-1/2 rounded-full blur-3xl ${
                    inverse ? "bg-primary-foreground/[0.06]" : "bg-primary/10"
                }`}
            />
        </>
    );
}
