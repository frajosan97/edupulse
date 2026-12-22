import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    CalendarRange,
    Download,
    FileText,
    Loader2,
    Printer,
    User,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { index as transcriptsIndex } from "@/routes/transcripts";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface AcademicYearOption {
    id: number;
    name: string;
    code: string;
}

interface Props {
    student: {
        id: number;
        name: string | null;
        admission_number: string | null;
        email?: string | null;
    };
    pdfUrl: string;
    options: {
        academicYears: AcademicYearOption[];
    };
    selectedYearId: number | null;
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function TranscriptShow({
    student,
    pdfUrl,
    options,
    selectedYearId,
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    /** True while the iframe is fetching/rendering the PDF. */
    const [documentLoading, setDocumentLoading] = useState(true);
    /** Set if the iframe fails to load the PDF (e.g. 404 / 500). */
    const [documentError, setDocumentError] = useState(false);

    const selectedYear = useMemo(
        () =>
            options.academicYears.find((y) => y.id === selectedYearId) ?? null,
        [options.academicYears, selectedYearId],
    );

    /* ---------------------------------------------------------------------- */
    /* Notifications                                                           */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        const notification = flash?.toast;

        if (!notification?.message) return;

        switch (notification.type) {
            case "success":
                toast.success(notification.message);
                break;

            case "warning":
                toast.warning(notification.message);
                break;

            case "info":
                toast.info(notification.message);
                break;

            default:
                toast.error(notification.message);
        }
    }, [flash?.toast?.message, flash?.toast?.type]);

    /* ---------------------------------------------------------------------- */
    /* Reset loading state whenever the PDF URL changes                        */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        setDocumentLoading(true);
        setDocumentError(false);
    }, [pdfUrl]);

    /* ---------------------------------------------------------------------- */
    /* Navigation                                                              */
    /* ---------------------------------------------------------------------- */

    const goBack = useCallback(() => {
        router.visit(
            transcriptsIndex({
                query: selectedYearId
                    ? { academic_year_id: String(selectedYearId) }
                    : {},
            }).url,
            { preserveScroll: false },
        );
    }, [selectedYearId]);

    /* ---------------------------------------------------------------------- */
    /* PDF helpers                                                             */
    /* ---------------------------------------------------------------------- */

    const downloadUrl = useMemo(() => {
        if (!pdfUrl) return "";
        return `${pdfUrl}${pdfUrl.includes("?") ? "&" : "?"}download=1`;
    }, [pdfUrl]);

    const printPdf = useCallback(() => {
        if (documentLoading || documentError) {
            toast.error("Transcript is not ready to print yet.");
            return;
        }

        const iframe = document.getElementById(
            "transcript-pdf-iframe",
        ) as HTMLIFrameElement | null;

        if (!iframe?.contentWindow) {
            toast.error("Transcript is not ready to print yet.");
            return;
        }

        iframe.contentWindow.print();
    }, [documentLoading, documentError]);

    /* ---------------------------------------------------------------------- */
    /* Iframe handlers                                                         */
    /* ---------------------------------------------------------------------- */

    const handleIframeLoad = useCallback(() => {
        // Give the PDF viewer a tick to paint before revealing it.
        requestAnimationFrame(() => setDocumentLoading(false));
    }, []);

    const handleIframeError = useCallback(() => {
        setDocumentLoading(false);
        setDocumentError(true);
        toast.error("Failed to load transcript document.");
    }, []);

    /* ---------------------------------------------------------------------- */
    /* Render                                                                  */
    /* ---------------------------------------------------------------------- */

    const showOverlay = documentLoading && !documentError;

    return (
        <>
            <Head title={`Transcript · ${student.name ?? "Student"}`} />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={student.name ?? "Student"}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <FileText className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                                <User className="h-3.5 w-3.5" />
                                {student.admission_number ?? "—"}
                            </span>

                            {selectedYear && (
                                <Badge variant="secondary" className="ml-1">
                                    <CalendarRange className="mr-1 h-3 w-3" />
                                    {selectedYear.name}
                                </Badge>
                            )}
                        </div>
                    }
                    actions={
                        <>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={goBack}
                                aria-label="Back to transcripts"
                            >
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back
                            </Button>

                            <Button
                                variant="outline"
                                size="sm"
                                asChild
                                disabled={!downloadUrl || showOverlay}
                            >
                                <a href={downloadUrl} download>
                                    <Download className="mr-2 h-4 w-4" />
                                    Download PDF
                                </a>
                            </Button>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={printPdf}
                                disabled={showOverlay || documentError}
                            >
                                <Printer className="mr-2 h-4 w-4" />
                                Print
                            </Button>
                        </>
                    }
                />

                {documentError ? (
                    <DocumentErrorState
                        onRetry={() => window.location.reload()}
                    />
                ) : (
                    <div className="relative overflow-hidden rounded-lg border bg-slate-200">
                        {/* Spinner overlay while the PDF is being generated/fetched */}
                        {showOverlay && (
                            <GeneratingOverlay
                                studentName={student.name}
                                yearName={selectedYear?.name ?? null}
                            />
                        )}

                        <iframe
                            id="transcript-pdf-iframe"
                            key={pdfUrl}
                            src={pdfUrl}
                            title="Academic Transcript PDF"
                            className={
                                "h-[75vh] w-full border-0 bg-slate-200 transition-opacity duration-300 " +
                                (showOverlay ? "opacity-0" : "opacity-100")
                            }
                            onLoad={handleIframeLoad}
                            onError={handleIframeError}
                        />
                    </div>
                )}
            </div>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/* Sub-components                                                             */
/* -------------------------------------------------------------------------- */

function GeneratingOverlay({
    studentName,
    yearName,
}: {
    studentName: string | null;
    yearName: string | null;
}) {
    return (
        <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-slate-200/95 backdrop-blur-sm"
        >
            <div className="relative flex h-14 w-14 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
                <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Loader2 className="h-6 w-6 animate-spin" />
                </span>
            </div>

            <div className="space-y-1 text-center">
                <p className="text-sm font-medium text-foreground">
                    Generating transcript…
                </p>
                <p className="text-xs text-muted-foreground">
                    {studentName
                        ? `Preparing the document for ${studentName}`
                        : "Preparing the document"}
                    {yearName ? ` · ${yearName}` : ""}
                </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                    <FileText className="h-3 w-3" />
                    Compiling results
                </span>
                <span className="text-muted-foreground/40">·</span>
                <span className="flex items-center gap-1.5">
                    <Download className="h-3 w-3" />
                    Rendering PDF
                </span>
            </div>
        </div>
    );
}

function DocumentErrorState({ onRetry }: { onRetry: () => void }) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-10 text-center">
            <FileText className="h-8 w-8 text-destructive" />
            <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                    Could not load transcript
                </p>
                <p className="text-xs text-muted-foreground">
                    The document could not be generated or is unavailable.
                </p>
            </div>
            <Button variant="outline" size="sm" onClick={onRetry}>
                Try again
            </Button>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Layout                                                                     */
/* -------------------------------------------------------------------------- */

TranscriptShow.layout = {
    breadcrumbs: [
        { title: "Academics", href: "#" },
        { title: "Transcripts", href: "/transcripts" },
        { title: "View", href: "#" },
    ],
};
