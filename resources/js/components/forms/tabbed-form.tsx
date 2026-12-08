import { useEffect, useRef, useState } from "react";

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
    }, [errorMap, processing, tabs]);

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
 * Two-column (sidebar + main) form shell with a sticky footer.
 * Collapses to a single column below `lg`.
 */
export function TabbedForm<K extends string = string>({
    tabs,
    active,
    onSelect,
    errorMap,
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
                "grid w-full gap-6 lg:grid-cols-[260px_minmax(0,1fr)]",
                className,
            )}
        >
            <aside className="lg:sticky lg:top-4 lg:self-start">
                <FormTabNav
                    tabs={tabs}
                    active={active}
                    onSelect={onSelect}
                    errorMap={errorMap}
                />
                {aside}
            </aside>

            <div className="flex min-w-0 flex-col gap-4">
                {children}
                {footer}
            </div>
        </form>
    );
}
