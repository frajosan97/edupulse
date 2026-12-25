export function ModuleDisabled({ moduleName }: { moduleName: string }) {
    return (
        <div className="border border-accent/40 rounded-xl bg-accent/10 p-6">
            <p className="text-sm font-medium text-accent-foreground">
                {moduleName} module is not enabled
            </p>
            <p className="mt-1 text-xs text-accent-foreground/80">
                Contact your administrator to enable this module for your
                institution.
            </p>
        </div>
    );
}
