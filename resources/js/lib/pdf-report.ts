// resources/js/lib/pdf-report.ts

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AppLogoIcon from "@/components/app-logo-icon";

/* -------------------------------------------------------------------------- */
/* Public types                                                               */
/* -------------------------------------------------------------------------- */

export type PdfRgb = [number, number, number];

export interface PdfTheme {
    primary: PdfRgb;
    ink: PdfRgb;
    muted: PdfRgb;
    border: PdfRgb;
    zebra: PdfRgb;
    success: PdfRgb;
    danger: PdfRgb;
    warning: PdfRgb;
}

export const DEFAULT_PDF_THEME: PdfTheme = {
    primary: [15, 92, 77],
    ink: [17, 24, 39],
    muted: [107, 114, 128],
    border: [229, 231, 235],
    zebra: [249, 250, 251],
    success: [16, 185, 129],
    danger: [220, 38, 38],
    warning: [217, 119, 6],
};

export interface PdfKpi {
    title: string;
    value: string;
    sub?: string;
}

export interface PdfKeyValueSection {
    type: "kv";
    title: string;
    rows: Array<[string, string]>;
    /** Optional right-aligned "value" column width ratio (default 0.4). */
    valueRatio?: number;
}

export interface PdfTableColumn {
    header: string;
    /** Relative flex weight (default 1). */
    weight?: number;
    align?: "left" | "right" | "center";
}

export interface PdfTableSection {
    type: "table";
    title: string;
    columns: PdfTableColumn[];
    rows: Array<Array<string | number | null | undefined>>;
    /** If true, column 0 is treated as severity: danger/warning/info. */
    severityColumn?: boolean;
}

export interface PdfAlert {
    type: "info" | "warning" | "danger";
    title: string;
    message: string;
}

export interface PdfAlertsSection {
    type: "alerts";
    title: string;
    rows: PdfAlert[];
}

export interface PdfNoteSection {
    type: "note";
    title: string;
    body: string;
}

export type PdfSection =
    | PdfKeyValueSection
    | PdfTableSection
    | PdfAlertsSection
    | PdfNoteSection;

export interface PdfReportConfig {
    /** Main document title in the header band. */
    title: string;
    /** Optional subtitle under the title (e.g. period/year). */
    subtitle?: string;
    institution: {
        name: string;
        /**
         * Optional pre-rasterised PNG data URL. When omitted, the exporter
         * rasterises AppLogoIcon itself.
         */
        logoDataUrl?: string | null;
        /**
         * Optional legacy data-URL logo. Ignored if logoDataUrl is provided.
         */
        logoUrl?: string | null;
    };
    generatedBy?: string;
    currencyCode?: string;
    /** Output filename WITHOUT the .pdf extension. */
    filename: string;
    kpis?: PdfKpi[];
    sections: PdfSection[];
    /** Override any palette colour. Defaults are derived from the app theme. */
    theme?: Partial<PdfTheme>;
    /** Force light or dark. Defaults to the live UI appearance. */
    appearance?: "light" | "dark";
}

export interface PdfSuccess {
    ok: true;
    filename: string;
}

export interface PdfFailure {
    ok: false;
    error: string;
}

export type PdfResult = PdfSuccess | PdfFailure;

/* -------------------------------------------------------------------------- */
/* Theme resolution — reads the live CSS vars                                 */
/* -------------------------------------------------------------------------- */

const probe =
    typeof document !== "undefined"
        ? Object.assign(document.createElement("div"), {
            style: "position:absolute;visibility:hidden;pointer-events:none;",
        })
        : null;

function cssVar(name: string): string {
    if (typeof window === "undefined") return "";
    return window
        .getComputedStyle(document.documentElement)
        .getPropertyValue(name)
        .trim();
}

function toRgb(cssColor: string): PdfRgb | null {
    if (!cssColor) return null;

    // Fast path: hex
    const hex = cssColor.trim();
    if (hex.startsWith("#")) {
        const h = hex.slice(1);
        const full =
            h.length === 3
                ? h.split("").map((c) => c + c).join("")
                : h.length === 8
                    ? h.slice(0, 6)
                    : h;
        if (full.length === 6 && /^[0-9a-f]{6}$/i.test(full)) {
            return [
                parseInt(full.slice(0, 2), 16),
                parseInt(full.slice(2, 4), 16),
                parseInt(full.slice(4, 6), 16),
            ];
        }
    }

    // Fallback: let the browser resolve oklch()/hsl()/rgb() via a probe.
    if (probe && typeof window !== "undefined") {
        try {
            probe.style.color = "";
            probe.style.color = cssColor;
            document.body.appendChild(probe);
            const computed = window.getComputedStyle(probe).color;
            probe.remove();

            const m = computed.match(/rgba?\(([^)]+)\)/i);
            if (m) {
                const parts = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
                if (
                    parts.length >= 3 &&
                    parts.slice(0, 3).every(Number.isFinite)
                ) {
                    return [
                        Math.round(parts[0]),
                        Math.round(parts[1]),
                        Math.round(parts[2]),
                    ];
                }
            }
        } catch {
            // ignore
        }
    }

    return null;
}

function isDarkAppearance(): boolean {
    if (typeof document === "undefined") return false;
    return document.documentElement.classList.contains("dark");
}

function resolveTheme(darkMode: boolean): PdfTheme {
    const primaryCss =
        cssVar("--primary") || cssVar("--tenant-primary-color") || "#0f5c4d";
    const borderCss = cssVar("--border") || "#e5e7eb";
    const mutedFgCss = cssVar("--muted-foreground") || "#6b7280";

    const primary = toRgb(primaryCss) ?? DEFAULT_PDF_THEME.primary;
    const border = toRgb(borderCss) ?? DEFAULT_PDF_THEME.border;
    const mutedFg = toRgb(mutedFgCss) ?? DEFAULT_PDF_THEME.muted;

    if (!darkMode) {
        return {
            ...DEFAULT_PDF_THEME,
            primary,
            border,
            muted: mutedFg,
        };
    }

    // Dark appearance: dark page, light ink, slate-toned borders/zebra.
    return {
        ...DEFAULT_PDF_THEME,
        primary,
        ink: [241, 245, 249],
        muted: [148, 163, 184],
        border: [51, 65, 85],
        zebra: [30, 41, 59],
    };
}

/* -------------------------------------------------------------------------- */
/* Logo rasterisation — AppLogoIcon → PNG data URL (cached)                   */
/* -------------------------------------------------------------------------- */

let logoCacheKey = "";
let logoCacheValue: string | null = null;

async function getLogoDataUrl(size = 256): Promise<string | null> {
    if (typeof document === "undefined") return null;

    const key = `${cssVar("--primary")}|${size}`;
    if (logoCacheKey === key && logoCacheValue) return logoCacheValue;

    try {
        // 1) Render the icon component to a standalone <svg> string.
        let svgMarkup = renderToStaticMarkup(
            createElement(AppLogoIcon, { className: "" }),
        );

        // 2) Replace currentColor with the tenant primary so the rasterised
        //    logo inherits the app colour instead of defaulting to black.
        const primary = cssVar("--primary") || "#0f5c4d";
        svgMarkup = svgMarkup.replace(/currentColor/g, primary);

        // 3) Ensure explicit dimensions for the Image loader.
        const sizedSvg = svgMarkup.replace(
            /<svg\b([^>]*)>/,
            (_full, attrs: string) => {
                const cleaned = attrs
                    .replace(/\swidth="[^"]*"/, "")
                    .replace(/\sheight="[^"]*"/, "");
                return `<svg${cleaned} width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">`;
            },
        );

        // 4) Load as Image → draw to canvas → export PNG.
        const blob = new Blob([sizedSvg], { type: "image/svg+xml" });
        const url = URL.createObjectURL(blob);
        const img = await loadImage(url);
        URL.revokeObjectURL(url);

        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;

        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);

        const dataUrl = canvas.toDataURL("image/png");
        logoCacheKey = key;
        logoCacheValue = dataUrl;
        return dataUrl;
    } catch {
        return null;
    }
}

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("logo image failed to load"));
        img.src = src;
    });
}

/* -------------------------------------------------------------------------- */
/* Core generator                                                             */
/* -------------------------------------------------------------------------- */

type JsPdfDoc = import("jspdf").jsPDF;
type AutoTableFn = typeof import("jspdf-autotable").default;

const MARGIN_X = 40;
const FOOTER_HEIGHT = 34;

interface RenderCtx {
    doc: JsPdfDoc;
    autoTable: AutoTableFn;
    theme: PdfTheme;
    pageWidth: number;
    pageHeight: number;
    contentWidth: number;
    cursorY: number;
    dark: boolean;
}

export async function generatePdfReport(
    config: PdfReportConfig,
): Promise<PdfResult> {
    try {
        const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
            import("jspdf"),
            import("jspdf-autotable"),
        ]);

        const hasBody =
            (config.kpis?.length ?? 0) > 0 || config.sections.length > 0;
        if (!hasBody) {
            return { ok: false, error: "There is no data to export yet." };
        }

        // Appearance: config override wins, else live UI state.
        const dark =
            config.appearance === "dark" ||
            (config.appearance === undefined && isDarkAppearance());

        // Theme: config override wins, else app CSS vars + appearance.
        const baseTheme = resolveTheme(dark);
        const theme: PdfTheme = { ...baseTheme, ...(config.theme ?? {}) };

        // Logo: pre-supplied data URL, else rasterise AppLogoIcon.
        let logoDataUrl = config.institution.logoDataUrl ?? null;
        if (!logoDataUrl) {
            logoDataUrl =
                config.institution.logoUrl && config.institution.logoUrl.startsWith("data:image")
                    ? config.institution.logoUrl
                    : await getLogoDataUrl(256);
        }

        const doc = new jsPDF({ unit: "pt", format: "a4" });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const contentWidth = pageWidth - MARGIN_X * 2;

        const ctx: RenderCtx = {
            doc,
            autoTable,
            theme,
            pageWidth,
            pageHeight,
            contentWidth,
            cursorY: 0,
            dark,
        };

        if (dark) paintDarkBackground(ctx, 1);

        drawHeader(ctx, config, logoDataUrl);
        drawMeta(ctx, config);
        drawKpis(ctx, config.kpis ?? []);
        drawSections(ctx, config.sections);
        drawFooter(ctx, config);

        const safeName = sanitizeFilename(config.filename || "report");
        doc.save(`${safeName}.pdf`);
        return { ok: true, filename: `${safeName}.pdf` };
    } catch (error) {
        return {
            ok: false,
            error:
                error instanceof Error
                    ? error.message
                    : "Failed to generate PDF export.",
        };
    }
}

/* -------------------------------------------------------------------------- */
/* Page helpers                                                               */
/* -------------------------------------------------------------------------- */

function paintDarkBackground(ctx: RenderCtx, pageNumber: number) {
    const { doc, pageWidth, pageHeight } = ctx;
    const current = doc.getCurrentPageInfo().pageNumber;
    doc.setPage(pageNumber);
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, pageHeight, "F");
    doc.setPage(current);
}

function ensureSpace(ctx: RenderCtx, needed = 120) {
    if (ctx.cursorY > ctx.pageHeight - needed) {
        ctx.doc.addPage();
        ctx.cursorY = 60;
        if (ctx.dark) {
            paintDarkBackground(ctx, ctx.doc.getNumberOfPages());
        }
    }
}

/* -------------------------------------------------------------------------- */
/* Header, meta, KPI grid                                                     */
/* -------------------------------------------------------------------------- */

function drawHeader(
    ctx: RenderCtx,
    cfg: PdfReportConfig,
    logoDataUrl: string | null,
) {
    const { doc, theme, pageWidth } = ctx;

    doc.setFillColor(...theme.primary);
    doc.rect(0, 0, pageWidth, 96, "F");

    let headerX = MARGIN_X;

    if (logoDataUrl && logoDataUrl.startsWith("data:image")) {
        try {
            doc.addImage(logoDataUrl, "PNG", MARGIN_X, 22, 48, 48);
            headerX = MARGIN_X + 60;
        } catch {
            drawMonogram(ctx, MARGIN_X, 22, 48, cfg.institution.name);
            headerX = MARGIN_X + 60;
        }
    } else if (cfg.institution.name) {
        drawMonogram(ctx, MARGIN_X, 22, 48, cfg.institution.name);
        headerX = MARGIN_X + 60;
    }

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text(cfg.institution.name || "Institution", headerX, 42, {
        maxWidth: pageWidth - headerX - MARGIN_X,
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(cfg.title, headerX, 60);

    if (cfg.subtitle) {
        doc.setFontSize(9);
        doc.setTextColor(220, 235, 230);
        doc.text(cfg.subtitle, headerX, 76);
    }

    doc.setTextColor(...theme.ink);
    ctx.cursorY = 116;
}

function drawMonogram(
    ctx: RenderCtx,
    x: number,
    y: number,
    size: number,
    name: string,
) {
    const { doc, theme } = ctx;

    doc.setFillColor(...theme.primary);
    doc.roundedRect(x, y, size, size, 8, 8, "F");

    const initials =
        name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() ?? "")
            .join("")
            .slice(0, 2) || "•";

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(size * 0.42);
    doc.text(initials, x + size / 2, y + size / 2, {
        align: "center",
        baseline: "middle",
    });
}

function drawMeta(ctx: RenderCtx, cfg: PdfReportConfig) {
    const { doc, theme } = ctx;
    const parts: string[] = [`Generated ${new Date().toLocaleString()}`];
    if (cfg.generatedBy) parts.push(cfg.generatedBy);
    if (cfg.currencyCode) parts.push(`Currency: ${cfg.currencyCode}`);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...theme.muted);
    doc.text(parts.join(" · "), MARGIN_X, ctx.cursorY);
    ctx.cursorY += 14;
}

function drawKpis(ctx: RenderCtx, kpis: PdfKpi[]) {
    if (kpis.length === 0) return;

    const { doc, theme, contentWidth } = ctx;
    const cols = Math.min(4, kpis.length);
    const gap = 10;
    const cardW = (contentWidth - gap * (cols - 1)) / cols;
    const cardH = 62;

    kpis.forEach((c, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = MARGIN_X + col * (cardW + gap);
        const y = ctx.cursorY + row * (cardH + gap);

        doc.setDrawColor(...theme.border);
        doc.setFillColor(...(ctx.dark ? theme.zebra : ([255, 255, 255] as PdfRgb)));
        doc.roundedRect(x, y, cardW, cardH, 6, 6, "FD");

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(...theme.muted);
        doc.text(c.title.toUpperCase(), x + 10, y + 16, {
            maxWidth: cardW - 20,
        });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(...theme.ink);
        doc.text(c.value, x + 10, y + 38);

        if (c.sub) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7.5);
            doc.setTextColor(...theme.muted);
            doc.text(c.sub, x + 10, y + 52, { maxWidth: cardW - 20 });
        }
    });

    const rows = Math.ceil(kpis.length / cols);
    ctx.cursorY += rows * cardH + (rows - 1) * gap + 18;
}

/* -------------------------------------------------------------------------- */
/* Sections                                                                   */
/* -------------------------------------------------------------------------- */

function drawSections(ctx: RenderCtx, sections: PdfSection[]) {
    for (const section of sections) {
        switch (section.type) {
            case "kv":
                drawKeyValueSection(ctx, section);
                break;
            case "table":
                drawTableSection(ctx, section);
                break;
            case "alerts":
                drawAlertsSection(ctx, section);
                break;
            case "note":
                drawNoteSection(ctx, section);
                break;
        }
    }
}

function drawSectionTitle(ctx: RenderCtx, label: string) {
    ensureSpace(ctx);
    const { doc, theme } = ctx;

    doc.setFillColor(...theme.primary);
    doc.rect(MARGIN_X, ctx.cursorY - 4, 3, 14, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...theme.ink);
    doc.text(label, MARGIN_X + 10, ctx.cursorY + 6);
    ctx.cursorY += 16;
}

function readFinalY(ctx: RenderCtx): number {
    const last = (
        ctx.doc as unknown as { lastAutoTable?: { finalY?: number } }
    ).lastAutoTable;
    return last?.finalY ?? ctx.cursorY;
}

function runAutoTable(
    ctx: RenderCtx,
    options: Parameters<AutoTableFn>[1],
) {
    ctx.autoTable(ctx.doc, {
        ...options,
        // Repaint dark page backgrounds for any pages the table creates.
        didDrawPage: (data) => {
            if (ctx.dark) {
                const current = ctx.doc.getCurrentPageInfo().pageNumber;
                ctx.doc.setPage(data.pageNumber);
                ctx.doc.setFillColor(15, 23, 42);
                ctx.doc.rect(0, 0, ctx.pageWidth, ctx.pageHeight, "F");
                ctx.doc.setPage(current);
            }
        },
    });
}

function drawKeyValueSection(ctx: RenderCtx, section: PdfKeyValueSection) {
    drawSectionTitle(ctx, section.title);

    const valueRatio = section.valueRatio ?? 0.4;

    runAutoTable(ctx, {
        startY: ctx.cursorY,
        margin: { left: MARGIN_X, right: MARGIN_X },
        head: [["Metric", "Value"]],
        body: section.rows.map(([k, v]) => [k, v]),
        styles: tableStyles(ctx),
        headStyles: headStyles(ctx),
        alternateRowStyles: alternateRowStyles(ctx),
        columnStyles: {
            0: { cellWidth: ctx.contentWidth * (1 - valueRatio) },
            1: {
                cellWidth: ctx.contentWidth * valueRatio,
                halign: "right",
            },
        },
    });
    ctx.cursorY = readFinalY(ctx) + 18;
}

function drawTableSection(ctx: RenderCtx, section: PdfTableSection) {
    drawSectionTitle(ctx, section.title);

    const totalWeight = section.columns.reduce(
        (sum, c) => sum + (c.weight ?? 1),
        0,
    );

    const columnStyles: Record<
        number,
        { cellWidth: number; halign?: "left" | "right" | "center" }
    > = {};
    section.columns.forEach((col, i) => {
        columnStyles[i] = {
            cellWidth: (ctx.contentWidth * (col.weight ?? 1)) / totalWeight,
            halign: col.align ?? "left",
        };
    });

    runAutoTable(ctx, {
        startY: ctx.cursorY,
        margin: { left: MARGIN_X, right: MARGIN_X },
        head: [section.columns.map((c) => c.header)],
        body: section.rows.map((row) =>
            row.map((cell) =>
                cell === null || cell === undefined ? "—" : String(cell),
            ),
        ),
        styles: tableStyles(ctx),
        headStyles: headStyles(ctx),
        alternateRowStyles: alternateRowStyles(ctx),
        columnStyles,
        didParseCell: section.severityColumn
            ? (data) => {
                if (data.column.index === 0 && data.section === "body") {
                    const t = String(data.cell.raw).toLowerCase();
                    if (t === "danger") {
                        data.cell.styles.textColor = ctx.theme.danger;
                        data.cell.styles.fontStyle = "bold";
                    } else if (t === "warning") {
                        data.cell.styles.textColor = ctx.theme.warning;
                        data.cell.styles.fontStyle = "bold";
                    } else if (t === "info") {
                        data.cell.styles.textColor = ctx.theme.primary;
                        data.cell.styles.fontStyle = "bold";
                    }
                }
            }
            : undefined,
    });
    ctx.cursorY = readFinalY(ctx) + 18;
}

function drawAlertsSection(ctx: RenderCtx, section: PdfAlertsSection) {
    drawSectionTitle(ctx, section.title);

    runAutoTable(ctx, {
        startY: ctx.cursorY,
        margin: { left: MARGIN_X, right: MARGIN_X },
        head: [["Type", "Title", "Message"]],
        body: section.rows.map((a) => [
            a.type.toUpperCase(),
            a.title,
            a.message,
        ]),
        styles: tableStyles(ctx),
        headStyles: headStyles(ctx),
        alternateRowStyles: alternateRowStyles(ctx),
        columnStyles: {
            0: { cellWidth: ctx.contentWidth * 0.12 },
            1: { cellWidth: ctx.contentWidth * 0.33 },
            2: { cellWidth: ctx.contentWidth * 0.55 },
        },
        didParseCell: (data) => {
            if (data.column.index === 0 && data.section === "body") {
                const t = String(data.cell.raw).toLowerCase();
                if (t === "danger") {
                    data.cell.styles.textColor = ctx.theme.danger;
                    data.cell.styles.fontStyle = "bold";
                } else if (t === "warning") {
                    data.cell.styles.textColor = ctx.theme.warning;
                    data.cell.styles.fontStyle = "bold";
                } else if (t === "info") {
                    data.cell.styles.textColor = ctx.theme.primary;
                    data.cell.styles.fontStyle = "bold";
                }
            }
        },
    });
    ctx.cursorY = readFinalY(ctx) + 18;
}

function drawNoteSection(ctx: RenderCtx, section: PdfNoteSection) {
    drawSectionTitle(ctx, section.title);

    const { doc, theme, contentWidth } = ctx;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...theme.ink);

    const lines = doc.splitTextToSize(section.body, contentWidth);
    lines.forEach((line: string) => {
        ensureSpace(ctx, 40);
        doc.text(line, MARGIN_X, ctx.cursorY);
        ctx.cursorY += 13;
    });
    ctx.cursorY += 6;
}

/* -------------------------------------------------------------------------- */
/* Footer                                                                     */
/* -------------------------------------------------------------------------- */

function drawFooter(ctx: RenderCtx, cfg: PdfReportConfig) {
    const { doc, theme, pageWidth, pageHeight } = ctx;
    const pageCount = doc.getNumberOfPages();

    for (let p = 1; p <= pageCount; p++) {
        doc.setPage(p);
        doc.setDrawColor(...theme.border);
        doc.line(
            MARGIN_X,
            pageHeight - FOOTER_HEIGHT,
            pageWidth - MARGIN_X,
            pageHeight - FOOTER_HEIGHT,
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(...theme.muted);
        doc.text(
            `${cfg.institution.name || "Institution"} · ${cfg.title}`,
            MARGIN_X,
            pageHeight - 20,
        );
        doc.text(
            `Page ${p} of ${pageCount}`,
            pageWidth - MARGIN_X,
            pageHeight - 20,
            { align: "right" },
        );
    }
}

/* -------------------------------------------------------------------------- */
/* Style helpers                                                              */
/* -------------------------------------------------------------------------- */

function tableStyles(ctx: RenderCtx) {
    return {
        fontSize: 8.5,
        cellPadding: 6,
        lineColor: ctx.theme.border,
        lineWidth: 0.4,
        textColor: ctx.theme.ink,
        fillColor: ctx.dark ? ctx.theme.zebra : ([255, 255, 255] as PdfRgb),
    } as const;
}

function headStyles(ctx: RenderCtx) {
    return {
        fillColor: ctx.theme.primary,
        textColor: [255, 255, 255] as [number, number, number],
        fontStyle: "bold" as const,
        fontSize: 8.5,
        cellPadding: 6,
    };
}

function alternateRowStyles(ctx: RenderCtx) {
    return {
        fillColor: ctx.theme.zebra,
    };
}

function sanitizeFilename(name: string): string {
    return name
        .replace(/[\\/:*?"<>|]+/g, "-")
        .replace(/\s+/g, "_")
        .replace(/_+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 100);
}