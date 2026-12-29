import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

import { FormTabNav, type FormTab } from "./form-tab-nav";

/* -------------------------------------------------------------------------- */
/* Hook: tab state + jump-to-first-error after failed submit                  */
/* -------------------------------------------------------------------------- */

export function useTabbedForm<K extends string>(
    tabs: FormTab<K>[],
    firstTab: K,
    errorMap: Partial<Record<K, boolean>>,
    processing: boolean,
    submittedOnceRef: React.MutableRefObject<boolean>,
) {
    const [tab, setTab] = useState<K>(firstTab);

    useEffect(() => {
        if (!submittedOnceRef.current || processing) return;
        const firstErrorTab = tabs.find((t) => errorMap[t.key]);
        if (firstErrorTab) setTab(firstErrorTab.key);
    }, [errorMap, processing, submittedOnceRef, tabs]);

    return [tab, setTab] as const;
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export interface TabbedFormProps<K extends string = string> {
    tabs: FormTab<K>[];
    active: K;
    onSelect: (key: K) => void;
    errorMap?: Partial<Record<K, boolean>>;
    completedMap?: Partial<Record<K, boolean>>;
    /** Sidebar content under the nav (e.g. contextual tips). */
    aside?: React.ReactNode;
    /** Sticky footer — usually a `<FormFooter>`. */
    footer?: React.ReactNode;
    /** Form element props. */
    onSubmit: React.FormEventHandler<HTMLFormElement>;
    className?: string;
    children: React.ReactNode;
}

/**
 * Two-column (sidebar + main) form shell with a sticky aligned footer.
 * Collapses cleanly to `minmax(0, 1fr)` below `lg`.
 */
export function TabbedForm<K extends string = string>({
    tabs,
    active,
    onSelect,
    errorMap,
    completedMap,
    aside,
    footer,
    onSubmit,
    className,
    children,
}: TabbedFormProps<K>) {
    return (
        <form
            onSubmit={onSubmit}
            noValidate
            className={cn(
                "grid w-full min-w-0 max-w-full grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[288px_minmax(0,1fr)] xl:gap-8",
                className,
            )}
        >
            <aside className="flex w-full min-w-0 max-w-full flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
                <FormTabNav
                    tabs={tabs}
                    active={active}
                    onSelect={onSelect}
                    errorMap={errorMap}
                    completedMap={completedMap}
                />
                {aside && (
                    <div className="hidden min-w-0 lg:block">{aside}</div>
                )}
            </aside>

            <div className="flex w-full min-w-0 max-w-full flex-col gap-5">
                <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-5">
                    {children}
                </div>

                {/* Mobile/tablet placement for aside tips if provided */}
                {aside && <div className="min-w-0 lg:hidden">{aside}</div>}

                {footer}
            </div>
        </form>
    );
}
