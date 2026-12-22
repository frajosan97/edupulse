import { ReactNode } from "react";
import { Lock } from "lucide-react";

export function ModuleGate({
    enabled,
    moduleName,
    children,
    fallback,
}: {
    enabled: boolean;
    moduleName: string;
    children: ReactNode;
    fallback?: ReactNode;
}) {
    if (enabled) return <>{children}</>;

    return (
        fallback ?? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-sidebar-border/70 p-10 text-center dark:border-sidebar-border">
                <div className="rounded-full bg-muted p-3">
                    <Lock className="size-5 text-muted-foreground" />
                </div>
                <div>
                    <p className="font-medium">
                        The {moduleName} module is not enabled
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Contact your administrator to subscribe to this module.
                    </p>
                </div>
            </div>
        )
    );
}
