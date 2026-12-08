import { useState } from "react";
import { FileText, LoaderCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

import { engagementAgreement } from "@/routes/tenants";

interface Props {
    tenantId: string;
}

export function DocumentsTab({ tenantId }: Props) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    const pdfUrl = engagementAgreement({ tenant: tenantId }).url;

    const refreshDocument = () => {
        setLoading(true);
        setError(false);
        setRefreshKey((previous) => previous + 1);
    };

    return (
        <div className="space-y-5">
            {/* PDF Viewer */}
            <div className="relative min-h-[450px] overflow-hidden rounded-xl border bg-muted/30">
                {loading && !error && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-background">
                        <div className="flex flex-col items-center gap-3 text-muted-foreground">
                            <LoaderCircle className="h-8 w-8 animate-spin text-primary" />

                            <p className="text-sm font-medium">
                                Loading agreement...
                            </p>
                        </div>
                    </div>
                )}

                {error ? (
                    <div className="flex min-h-[450px] flex-col items-center justify-center gap-3 p-6 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                            <FileText className="h-7 w-7" />
                        </div>

                        <div className="space-y-1">
                            <h3 className="font-semibold">
                                Unable to load document
                            </h3>

                            <p className="max-w-md text-sm text-muted-foreground">
                                The agreement could not be displayed. Please
                                check whether the document has been generated
                                and try again.
                            </p>
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={refreshDocument}
                        >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Try again
                        </Button>
                    </div>
                ) : (
                    <iframe
                        key={refreshKey}
                        src={pdfUrl}
                        title="Software Subscription Agreement"
                        className="h-[450px] w-full border-0"
                        onLoad={() => setLoading(false)}
                        onError={() => {
                            setLoading(false);
                            setError(true);
                        }}
                    />
                )}
            </div>
        </div>
    );
}
