import { AlertCircle } from "lucide-react";

interface Props {
    errors?: Record<string, string | undefined>;
    title?: string;
}

export function FormErrors({
    errors = {},
    title = "Please fix the following errors:",
}: Props) {
    const entries = Object.entries(errors).filter(([, message]) =>
        Boolean(message),
    );

    if (entries.length === 0) return null;

    return (
        <div
            role="alert"
            aria-live="polite"
            className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

            <div className="min-w-0">
                <strong className="block">
                    {title} ({entries.length})
                </strong>

                <ul className="mt-2 list-disc space-y-1 pl-5">
                    {entries.map(([field, message]) => (
                        <li key={field}>
                            <span className="font-mono text-xs">{field}</span>:{" "}
                            {message}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
