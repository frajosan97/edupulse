import type { ReactNode } from "react";
import { getTimeGreeting } from "@/lib/formatters";

export interface SalutationCardProps {
    userName: string;
    institutionName: string;
    bannerUrl?: string | null;
    meta?: Array<string | null | undefined>;
    summary?: ReactNode;
    footer?: ReactNode;
    greeting?: string;
    className?: string;
}

function buildMeta(meta?: Array<string | null | undefined>): string {
    return (meta ?? []).filter(Boolean).join(" · ");
}

export function SalutationCard({
    userName,
    institutionName,
    bannerUrl,
    meta,
    summary,
    footer,
    greeting,
    className = "",
}: SalutationCardProps) {
    const metaLine = buildMeta(meta);
    const hello = greeting ?? getTimeGreeting();
    const hasBanner = Boolean(bannerUrl);

    return (
        <div
            className={`relative isolate flex-1 overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-sm ring-1 ring-primary-foreground/10 ${className}`}
        >
            {/* ------------------------------------------------ */}
            {/* Background layer                                 */}
            {/* ------------------------------------------------ */}
            {hasBanner ? (
                <>
                    <img
                        src={bannerUrl!}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 -z-20 h-full w-full object-cover"
                    />
                    {/* Multi-stop scrim: dark left → transparent right so the
                        banner art remains visible but text stays crisp. */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 bg-gradient-to-r from-primary via-primary/85 to-primary/40"
                    />
                    {/* Bottom vignette for footer legibility */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-black/30 via-transparent to-transparent"
                    />
                </>
            ) : (
                <>
                    {/* Base brand fill */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 -z-30 bg-primary"
                    />
                    {/* Fine dot grid — 16px pitch, low opacity */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 -z-20 opacity-[0.14] [background-image:radial-gradient(circle_at_1px_1px,currentColor_1px,transparent_0)] [background-size:16px_16px]"
                    />
                    {/* Diagonal soft-light beams */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 -z-20 opacity-40 [background-image:repeating-linear-gradient(135deg,transparent_0_22px,rgba(255,255,255,0.06)_22px_24px)]"
                    />
                    {/* Top-left radial highlight */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -left-24 -top-24 -z-10 h-80 w-80 rounded-full bg-primary-foreground/20 blur-3xl"
                    />
                    {/* Bottom-right faint glow */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-20 -bottom-24 -z-10 h-72 w-72 rounded-full bg-primary-foreground/10 blur-3xl"
                    />
                </>
            )}

            {/* Corner accent — subtle inner top-left highlight */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-primary-foreground/10"
            />

            {/* ------------------------------------------------ */}
            {/* Content                                          */}
            {/* ------------------------------------------------ */}
            <div className="relative flex flex-col justify-between gap-6 p-6 sm:p-8">
                <div className="max-w-2xl">
                    {metaLine && (
                        <div className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider text-primary-foreground/80 ring-1 ring-primary-foreground/15 backdrop-blur-sm">
                            <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-primary-foreground/70"
                            />
                            {metaLine}
                        </div>
                    )}

                    <h2 className="mt-4 text-2xl sm:text-3xl font-semibold tracking-tight text-primary-foreground [text-shadow:0_1px_2px_rgba(0,0,0,0.15)]">
                        {hello}, {userName}
                    </h2>

                    {summary && (
                        <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-primary-foreground/85">
                            {summary}
                        </p>
                    )}
                </div>

                {footer && (
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-primary-foreground/15 pt-4 text-xs font-mono tabular-nums text-primary-foreground/85">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}

export function SalutationFooterItem({
    children,
    separator = false,
}: {
    children: ReactNode;
    separator?: boolean;
}) {
    return (
        <>
            {separator && (
                <span aria-hidden="true" className="text-primary-foreground/40">
                    ·
                </span>
            )}
            <span>{children}</span>
        </>
    );
}