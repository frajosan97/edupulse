// resources/js/components/finance/payment-receipt.tsx
import { usePage } from "@inertiajs/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Printer, ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import type { Payment } from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type ReceiptFormat = "a4" | "thermal";

export interface ReceiptInstitution {
    name?: string | null;
    type?: string | null;
    logo_url?: string | null;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
}

export interface PrintReceiptOptions {
    format?: ReceiptFormat;
    institution?: ReceiptInstitution | null;
    printedBy?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const FORMAT_STORAGE_KEY = "finance_receipt_format_v1";

function toNumber(value: number | string | null | undefined): number {
    if (value === null || value === undefined) return 0;
    const n = typeof value === "string" ? Number(value) : value;
    return Number.isFinite(n) ? n : 0;
}

function formatMoney(value: number | string | null | undefined): string {
    return toNumber(value).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function formatDateTime(value: string | null | undefined): string {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

/** Display name for a payment's tenant-configured method. */
function methodDisplayName(payment: Payment): string {
    return payment.payment_method?.name ?? "—";
}

function escapeHtml(raw: string | number | null | undefined): string {
    return String(raw ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getSavedFormat(fallback: ReceiptFormat = "a4"): ReceiptFormat {
    try {
        const stored = window.localStorage.getItem(FORMAT_STORAGE_KEY);
        if (stored === "a4" || stored === "thermal") return stored;
    } catch {
        // Ignore storage errors (private mode / restricted frames)
    }
    return fallback;
}

function saveFormat(format: ReceiptFormat): void {
    try {
        window.localStorage.setItem(FORMAT_STORAGE_KEY, format);
    } catch {
        // Ignore storage errors
    }
}

type StudentLike = {
    full_name?: string | null;
    admission_number?: string | null;
    user?: {
        name?: string | null;
        first_name?: string | null;
        last_name?: string | null;
    } | null;
};

type ReceiverLike = {
    name?: string | null;
    first_name?: string | null;
    last_name?: string | null;
};

function getStudentDisplayName(payment: Payment): string {
    const student = payment.student as StudentLike | null | undefined;
    if (!student) return "—";
    if (student.full_name?.trim()) return student.full_name.trim();
    const userFull = [student.user?.first_name, student.user?.last_name]
        .filter((v): v is string => Boolean(v && v.trim()))
        .join(" ")
        .trim();
    if (userFull) return userFull;
    if (student.user?.name?.trim()) return student.user.name.trim();
    return student.admission_number?.trim() || "—";
}

function getReceiverName(payment: Payment): string | null {
    const receiver = (payment as { receiver?: ReceiverLike | null }).receiver;
    if (!receiver) return null;
    if (receiver.name?.trim()) return receiver.name.trim();
    const full = [receiver.first_name, receiver.last_name]
        .filter((v): v is string => Boolean(v && v.trim()))
        .join(" ")
        .trim();
    return full || null;
}

function getAllocatedTotal(payment: Payment): number {
    if (
        payment.allocated_amount !== undefined &&
        payment.allocated_amount !== null
    ) {
        return toNumber(payment.allocated_amount);
    }
    return (payment.allocations ?? []).reduce(
        (sum, a) => sum + toNumber(a.amount),
        0,
    );
}

function getUnallocatedTotal(payment: Payment): number {
    if (
        payment.unallocated_amount !== undefined &&
        payment.unallocated_amount !== null
    ) {
        return Math.max(0, toNumber(payment.unallocated_amount));
    }
    return Math.max(0, toNumber(payment.amount) - getAllocatedTotal(payment));
}

/* -------------------------------------------------------------------------- */
/* Hidden Iframe Print Engine (no popup blockers, works inside iframes)       */
/* -------------------------------------------------------------------------- */

function buildReceiptPrintHtml(
    payment: Payment,
    options: PrintReceiptOptions = {},
): string {
    const format: ReceiptFormat = options.format ?? "a4";
    const isThermal = format === "thermal";
    const inst = options.institution ?? {};
    const instName = inst.name?.trim() || "Official Payment Receipt";
    const instMeta = [inst.address, inst.phone, inst.email]
        .filter((v): v is string => Boolean(v && v.trim()))
        .map(escapeHtml)
        .join(" &middot; ");

    const allocations = payment.allocations ?? [];
    const totalAmount = toNumber(payment.amount);
    const allocatedAmount = getAllocatedTotal(payment);
    const unallocatedAmount = getUnallocatedTotal(payment);
    const currency = escapeHtml(payment.currency || "");
    const statusLower = String(payment.status ?? "").toLowerCase();
    const statusLabel = statusLower
        ? statusLower
              .replace(/[_-]+/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase())
        : "Recorded";
    const studentName = getStudentDisplayName(payment);
    const admissionNo = payment.student?.admission_number ?? "";
    const printedAt = new Date().toLocaleString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

    const logoHtml = inst.logo_url
        ? `<img src="${escapeHtml(inst.logo_url)}" alt="" class="logo" />`
        : "";

    const watermarkHtml =
        statusLower === "reversed" || statusLower === "failed"
            ? `<div class="watermark">${escapeHtml(statusLabel.toUpperCase())}</div>`
            : "";

    const allocationRows =
        allocations.length > 0
            ? allocations
                  .map((a, idx) => {
                      const invNo =
                          a.invoice?.invoice_number ?? `#${a.fee_invoice_id}`;
                      return `
                        <tr>
                            <td class="idx">${idx + 1}</td>
                            <td class="mono">${escapeHtml(invNo)}</td>
                            <td class="right mono">${currency} ${escapeHtml(formatMoney(a.amount))}</td>
                        </tr>`;
                  })
                  .join("")
            : `<tr><td colspan="3" class="empty">No invoice allocations recorded for this receipt.</td></tr>`;

    const refRow = payment.reference_number
        ? `<div class="kv"><span>Reference</span><span class="mono">${escapeHtml(payment.reference_number)}</span></div>`
        : "";

    const accountRow = payment.financial_account?.name
        ? `<div class="kv"><span>Account</span><span>${escapeHtml(payment.financial_account.name)}</span></div>`
        : "";

    const resolvedPrintedBy =
        options.printedBy?.trim() || getReceiverName(payment);
    const printedByRow = resolvedPrintedBy
        ? `<div>Issued by: <strong>${escapeHtml(resolvedPrintedBy)}</strong></div>`
        : "";

    const css = isThermal
        ? `
            @page { size: 80mm auto; margin: 4mm; }
            body { width: 72mm; margin: 0 auto; font-size: 11px; }
            .card { border: none; padding: 0; }
            .head { text-align: center; border-bottom: 1px dashed #94a3b8; padding-bottom: 8px; margin-bottom: 8px; }
            .logo { height: 34px; width: auto; margin: 0 auto 6px; display: block; object-fit: contain; }
            .title { font-size: 13px; font-weight: 700; margin: 0; }
            .subtitle { font-size: 9px; color: #475569; margin-top: 2px; }
            .receipt-tag { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #0F5C4D; margin-top: 6px; }
            .grid { display: block; }
            .kv { display: flex; justify-content: space-between; gap: 6px; padding: 2px 0; }
            .section { border-top: 1px dashed #cbd5e1; padding-top: 6px; margin-top: 6px; }
            table { width: 100%; border-collapse: collapse; margin-top: 4px; }
            th, td { padding: 3px 0; text-align: left; font-size: 10px; border-bottom: 1px dotted #e2e8f0; }
            th { font-size: 9px; text-transform: uppercase; color: #64748b; }
            .totals { margin-top: 6px; border-top: 1px dashed #94a3b8; padding-top: 6px; }
            .grand { font-size: 12px; font-weight: 700; border-top: 1px solid #0f172a; margin-top: 4px; padding-top: 4px; }
            .footer { margin-top: 10px; text-align: center; font-size: 9px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 6px; }
            .sig { display: none; }
        `
        : `
            @page { size: A4 portrait; margin: 18mm 18mm 16mm; }
            body { max-width: 174mm; margin: 0 auto; font-size: 12px; }
            .card { position: relative; border: none; border-radius: 0; padding: 0; }
            .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 1.5px solid #0f172a; padding-bottom: 14px; margin-bottom: 22px; }
            .brand { display: flex; align-items: center; gap: 12px; }
            .logo { height: 46px; width: auto; object-fit: contain; }
            .title { font-size: 18px; font-weight: 700; margin: 0; color: #0f172a; letter-spacing: -0.01em; }
            .subtitle { font-size: 11px; color: #475569; margin-top: 2px; }
            .receipt-meta { text-align: right; }
            .receipt-tag { font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #0F5C4D; }
            .receipt-no { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 3px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; margin-bottom: 24px; }
            .box { border: none; border-radius: 0; padding: 0; }
            .box-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #475569; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px; }
            .kv { display: flex; justify-content: space-between; gap: 12px; padding: 3px 0; font-size: 11.5px; }
            .kv > span:first-child { color: #64748b; }
            table { width: 100%; border-collapse: collapse; margin-top: 4px; border: none; }
            th, td { padding: 8px 4px; text-align: left; }
            th { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; border-bottom: 1px solid #0f172a; }
            td { border-bottom: 1px solid #e2e8f0; }
            th.idx, td.idx { padding-left: 0; }
            th.right, td.right { padding-right: 0; }
            .totals { margin-left: auto; width: 260px; margin-top: 16px; }
            .grand { font-size: 14px; font-weight: 700; border-top: 1.5px solid #0f172a; border-bottom: 1px solid #0f172a; margin-top: 6px; padding: 7px 0; color: #0f172a; }
            .grand > span:first-child { color: #0f172a; }
            .sig { display: flex; justify-content: space-between; margin-top: 44px; padding-top: 8px; }
            .sig-line { width: 185px; border-top: 1px solid #64748b; padding-top: 5px; font-size: 10px; color: #475569; text-align: center; }
            .footer { margin-top: 24px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
        `;

    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Receipt ${escapeHtml(payment.receipt_number)}</title>
<style>
    * { box-sizing: border-box; }
    body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #0f172a;
        background: #ffffff;
        line-height: 1.4;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
    .right { text-align: right; }
    .idx { width: 28px; color: #64748b; font-family: ui-monospace, monospace; }
    .empty { text-align: center; color: #64748b; padding: 12px 6px; font-style: italic; }
    .watermark {
        position: absolute; top: 45%; left: 50%; transform: translate(-50%, -50%) rotate(-24deg);
        font-size: 48px; font-weight: 800; letter-spacing: 0.14em; color: rgba(220, 38, 38, 0.12);
        pointer-events: none; white-space: nowrap;
    }
    ${css}
</style>
</head>
<body>
    <div class="card">
        ${watermarkHtml}
        <div class="head">
            <div class="brand">
                ${logoHtml}
                <div>
                    <h1 class="title">${escapeHtml(instName)}</h1>
                    ${instMeta ? `<div class="subtitle">${instMeta}</div>` : ""}
                </div>
            </div>
            <div class="receipt-meta">
                <div class="receipt-tag">Payment Receipt</div>
                <div class="receipt-no">${escapeHtml(payment.receipt_number)}</div>
                <div class="subtitle">Status: <strong>${escapeHtml(statusLabel)}</strong></div>
            </div>
        </div>

        <div class="grid">
            <div class="box section">
                <div class="box-title">Received From</div>
                <div class="kv"><span>Student</span><strong>${escapeHtml(studentName)}</strong></div>
                ${admissionNo ? `<div class="kv"><span>Admission No.</span><span class="mono">${escapeHtml(admissionNo)}</span></div>` : ""}
            </div>

            <div class="box section">
                <div class="box-title">Payment Info</div>
                <div class="kv"><span>Date Paid</span><span>${escapeHtml(formatDateTime(payment.paid_at))}</span></div>
                <div class="kv"><span>Method</span><span>${escapeHtml(methodDisplayName(payment))}</span></div>
                ${accountRow}
                ${refRow}
            </div>
        </div>

        <div class="section">
            <div class="box-title">Invoice Allocations</div>
            <table>
                <thead>
                    <tr>
                        <th class="idx">#</th>
                        <th>Invoice No.</th>
                        <th class="right">Amount</th>
                    </tr>
                </thead>
                <tbody>${allocationRows}</tbody>
            </table>
        </div>

        <div class="totals section">
            <div class="kv"><span>Allocated</span><span class="mono">${currency} ${escapeHtml(formatMoney(allocatedAmount))}</span></div>
            ${unallocatedAmount > 0 ? `<div class="kv"><span>Unallocated / Credit</span><span class="mono">${currency} ${escapeHtml(formatMoney(unallocatedAmount))}</span></div>` : ""}
            <div class="kv grand"><span>Total Paid</span><span class="mono">${currency} ${escapeHtml(formatMoney(totalAmount))}</span></div>
        </div>

        ${payment.notes ? `<div class="section" style="margin-top:12px;font-size:11px;color:#475569;"><strong>Notes:</strong> ${escapeHtml(payment.notes)}</div>` : ""}

        <div class="sig">
            <div class="sig-line">Payer Signature</div>
            <div class="sig-line">Authorized Receiver</div>
        </div>

        <div class="footer">
            ${printedByRow || "<div>Thank you for your payment.</div>"}
            <div>Printed: ${escapeHtml(printedAt)}</div>
        </div>
    </div>
</body>
</html>`;
}

/**
 * Print a payment receipt cleanly from anywhere using a hidden iframe.
 * Avoids window.open() popup blockers and preserves host page styling.
 */
export function printPaymentReceipt(
    payment: Payment,
    options: PrintReceiptOptions = {},
): void {
    if (typeof window === "undefined" || typeof document === "undefined") {
        return;
    }

    const html = buildReceiptPrintHtml(payment, options);
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";

    document.body.appendChild(iframe);

    const cleanup = () => {
        window.setTimeout(() => {
            if (iframe.parentNode) {
                iframe.parentNode.removeChild(iframe);
            }
        }, 600);
    };

    const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
        cleanup();
        return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const triggerPrint = () => {
        const win = iframe.contentWindow;
        if (!win) {
            cleanup();
            return;
        }
        try {
            win.onafterprint = cleanup;
            win.focus();
            win.print();
        } finally {
            // Fallback cleanup in browsers that skip onafterprint
            window.setTimeout(cleanup, 3000);
        }
    };

    const imgs = Array.from(doc.images);
    if (imgs.length === 0) {
        window.setTimeout(triggerPrint, 80);
        return;
    }

    let pending = imgs.length;
    let printed = false;
    const done = () => {
        pending -= 1;
        if (pending <= 0 && !printed) {
            printed = true;
            triggerPrint();
        }
    };

    imgs.forEach((img) => {
        if (img.complete) {
            done();
        } else {
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
        }
    });

    // Guard so slow/unreachable logos never stall printing
    window.setTimeout(() => {
        if (!printed) {
            printed = true;
            triggerPrint();
        }
    }, 1200);
}

/* -------------------------------------------------------------------------- */
/* Shared Inertia Context Hook                                                */
/* -------------------------------------------------------------------------- */

function useReceiptContext(
    institutionOverride?: ReceiptInstitution | null,
    printedByOverride?: string | null,
) {
    const page = usePage<{
        institution?: ReceiptInstitution | null;
        user?: { name?: string | null } | null;
        auth?: { user?: { name?: string | null } | null } | null;
    }>();

    const institution = institutionOverride ?? page.props.institution ?? null;
    const printedBy =
        printedByOverride ??
        page.props.user?.name ??
        page.props.auth?.user?.name ??
        null;

    return { institution, printedBy };
}

/* -------------------------------------------------------------------------- */
/* Visual Receipt Preview Component                                           */
/* -------------------------------------------------------------------------- */

export function PaymentReceipt({
    payment,
    format = "a4",
    institution,
    printedBy,
}: {
    payment: Payment;
    format?: ReceiptFormat;
    institution?: ReceiptInstitution | null;
    printedBy?: string | null;
}) {
    const isThermal = format === "thermal";
    const allocations = payment.allocations ?? [];
    const totalAmount = toNumber(payment.amount);
    const allocatedAmount = getAllocatedTotal(payment);
    const unallocatedAmount = getUnallocatedTotal(payment);
    const resolvedPrintedBy = printedBy?.trim() || getReceiverName(payment);
    const statusLower = String(payment.status ?? "").toLowerCase();
    const statusLabel = statusLower
        ? statusLower
              .replace(/[_-]+/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase())
        : "Recorded";
    const methodName = methodDisplayName(payment);

    return (
        <div
            className={cn(
                "mx-auto bg-white text-slate-900",
                isThermal
                    ? "w-[300px] border border-slate-200 p-4 text-[11px]"
                    : "w-full border border-slate-200 p-7 text-xs",
            )}
        >
            {/* Header */}
            <div
                className={cn(
                    "pb-3.5 mb-5",
                    isThermal
                        ? "border-b border-dashed border-slate-300 text-center"
                        : "flex items-start justify-between gap-4 border-b border-slate-900",
                )}
            >
                <div className={cn(!isThermal && "flex items-center gap-3")}>
                    {institution?.logo_url && (
                        <img
                            src={institution.logo_url}
                            alt=""
                            className={cn(
                                "object-contain",
                                isThermal ? "mx-auto mb-2 h-9" : "h-11",
                            )}
                        />
                    )}
                    <div>
                        <p
                            className={cn(
                                "font-bold text-slate-900",
                                isThermal ? "text-sm" : "text-base",
                            )}
                        >
                            {institution?.name?.trim() ||
                                "Official Payment Receipt"}
                        </p>
                        {(institution?.address ||
                            institution?.phone ||
                            institution?.email) && (
                            <p className="mt-0.5 text-[10px] text-slate-500">
                                {[
                                    institution.address,
                                    institution.phone,
                                    institution.email,
                                ]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </p>
                        )}
                    </div>
                </div>

                <div className={cn(isThermal ? "mt-2" : "text-right")}>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#0F5C4D]">
                        Payment Receipt
                    </p>
                    <p className="font-mono text-sm font-bold text-slate-900">
                        {payment.receipt_number}
                    </p>
                    <p className="text-[10px] text-slate-500">
                        Status:{" "}
                        <span className="font-medium text-slate-700">
                            {statusLabel}
                        </span>
                    </p>
                </div>
            </div>

            {/* Metadata (open two-column layout, no inner box borders) */}
            <div
                className={cn(
                    "mb-5",
                    isThermal ? "space-y-3" : "grid grid-cols-2 gap-8",
                )}
            >
                <div>
                    <p
                        className={cn(
                            "mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600",
                            !isThermal && "border-b border-slate-200 pb-1",
                        )}
                    >
                        Received From
                    </p>
                    <div className="flex justify-between gap-2 py-0.5">
                        <span className="text-slate-500">Student</span>
                        <span className="font-medium text-slate-900">
                            {getStudentDisplayName(payment)}
                        </span>
                    </div>
                    {payment.student?.admission_number && (
                        <div className="flex justify-between gap-2 py-0.5">
                            <span className="text-slate-500">
                                Admission No.
                            </span>
                            <span className="font-mono text-slate-800">
                                {payment.student.admission_number}
                            </span>
                        </div>
                    )}
                </div>

                <div
                    className={cn(
                        isThermal &&
                            "border-t border-dashed border-slate-200 pt-2",
                    )}
                >
                    <p
                        className={cn(
                            "mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600",
                            !isThermal && "border-b border-slate-200 pb-1",
                        )}
                    >
                        Payment Info
                    </p>
                    <div className="flex justify-between gap-2 py-0.5">
                        <span className="text-slate-500">Date Paid</span>
                        <span className="tabular-nums text-slate-800">
                            {formatDateTime(payment.paid_at)}
                        </span>
                    </div>
                    <div className="flex justify-between gap-2 py-0.5">
                        <span className="text-slate-500">Method</span>
                        <span className="text-slate-800">{methodName}</span>
                    </div>
                    {payment.financial_account?.name && (
                        <div className="flex justify-between gap-2 py-0.5">
                            <span className="text-slate-500">Account</span>
                            <span className="text-slate-800">
                                {payment.financial_account.name}
                            </span>
                        </div>
                    )}
                    {payment.reference_number && (
                        <div className="flex justify-between gap-2 py-0.5">
                            <span className="text-slate-500">Reference</span>
                            <span className="font-mono text-slate-800">
                                {payment.reference_number}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Allocations Table (horizontal rules only) */}
            <div className="mb-4">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    Invoice Allocations
                </p>
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="text-left text-[10px] uppercase tracking-wider text-slate-600">
                            <th className="w-8 border-b border-slate-900 py-1.5 pr-2">
                                #
                            </th>
                            <th className="border-b border-slate-900 px-2 py-1.5">
                                Invoice
                            </th>
                            <th className="border-b border-slate-900 py-1.5 pl-2 text-right">
                                Amount
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {allocations.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={3}
                                    className="py-3 text-center italic text-slate-400"
                                >
                                    No invoice allocations recorded.
                                </td>
                            </tr>
                        ) : (
                            allocations.map((a, idx) => (
                                <tr key={a.id}>
                                    <td className="py-1.5 pr-2 font-mono text-slate-400">
                                        {idx + 1}
                                    </td>
                                    <td className="px-2 py-1.5 font-mono text-slate-800">
                                        {a.invoice?.invoice_number ??
                                            `#${a.fee_invoice_id}`}
                                    </td>
                                    <td className="py-1.5 pl-2 text-right font-mono tabular-nums text-slate-900">
                                        {payment.currency}{" "}
                                        {formatMoney(a.amount)}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Totals */}
            <div className={cn("space-y-1 pt-2", !isThermal && "ml-auto w-60")}>
                <div className="flex justify-between gap-2 text-slate-600">
                    <span>Allocated</span>
                    <span className="font-mono tabular-nums">
                        {payment.currency} {formatMoney(allocatedAmount)}
                    </span>
                </div>
                {unallocatedAmount > 0 && (
                    <div className="flex justify-between gap-2 text-slate-600">
                        <span>Unallocated / Credit</span>
                        <span className="font-mono tabular-nums">
                            {payment.currency} {formatMoney(unallocatedAmount)}
                        </span>
                    </div>
                )}
                <div className="flex justify-between gap-2 border-y border-slate-900 py-1.5 text-sm font-bold text-slate-900">
                    <span>Total Paid</span>
                    <span className="font-mono tabular-nums">
                        {payment.currency} {formatMoney(totalAmount)}
                    </span>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-[10px] text-slate-500">
                <span>
                    {resolvedPrintedBy
                        ? `Issued by: ${resolvedPrintedBy}`
                        : "Thank you for your payment."}
                </span>
                <span>Official receipt</span>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Receipt Preview & Print Dialog                                             */
/* -------------------------------------------------------------------------- */

export function PaymentReceiptDialog({
    open,
    onOpenChange,
    payment,
    defaultFormat,
    autoPrint = false,
    institution: institutionOverride,
    printedBy: printedByOverride,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    payment: Payment;
    defaultFormat?: ReceiptFormat;
    autoPrint?: boolean;
    institution?: ReceiptInstitution | null;
    printedBy?: string | null;
}) {
    const { institution, printedBy } = useReceiptContext(
        institutionOverride,
        printedByOverride,
    );
    const [format, setFormat] = useState<ReceiptFormat>(
        () => defaultFormat ?? getSavedFormat("a4"),
    );
    const autoPrintedRef = useRef(false);

    const handleFormatChange = (next: ReceiptFormat) => {
        setFormat(next);
        saveFormat(next);
    };

    const handlePrint = useCallback(() => {
        printPaymentReceipt(payment, { format, institution, printedBy });
    }, [payment, format, institution, printedBy]);

    useEffect(() => {
        if (!open) {
            autoPrintedRef.current = false;
            return;
        }
        if (!autoPrint || autoPrintedRef.current) return;

        const timer = window.setTimeout(() => {
            autoPrintedRef.current = true;
            printPaymentReceipt(payment, { format, institution, printedBy });
        }, 200);
        return () => window.clearTimeout(timer);
    }, [open, autoPrint, payment, format, institution, printedBy]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
                        <div>
                            <DialogTitle className="flex items-center gap-2 text-base">
                                <ReceiptText className="h-4 w-4 text-primary" />
                                Receipt {payment.receipt_number}
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                Preview the formatted receipt or switch between
                                A4 and 80mm thermal paper.
                            </DialogDescription>
                        </div>

                        <div
                            className="inline-flex rounded-lg bg-muted p-0.5"
                            role="group"
                            aria-label="Receipt paper size"
                        >
                            {(["a4", "thermal"] as ReceiptFormat[]).map((f) => (
                                <button
                                    key={f}
                                    type="button"
                                    onClick={() => handleFormatChange(f)}
                                    className={cn(
                                        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                                        format === f
                                            ? "bg-card text-foreground shadow-xs"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {f === "a4" ? "A4 Sheet" : "80mm Thermal"}
                                </button>
                            ))}
                        </div>
                    </div>
                </DialogHeader>

                <div className="max-h-[65vh] overflow-y-auto rounded-lg bg-muted/40 p-4">
                    <PaymentReceipt
                        payment={payment}
                        format={format}
                        institution={institution}
                        printedBy={printedBy}
                    />
                </div>

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenChange(false)}
                    >
                        Close
                    </Button>
                    <Button type="button" size="sm" onClick={handlePrint}>
                        <Printer className="mr-1.5 h-3.5 w-3.5" />
                        Print Receipt
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/* -------------------------------------------------------------------------- */
/* Drop-in "Print Receipt" Button (use anywhere in your app)                  */
/* -------------------------------------------------------------------------- */

export function PaymentReceiptButton({
    payment,
    mode = "preview",
    format,
    autoPrint = false,
    onAutoPrintDone,
    label = "Print Receipt",
    iconOnly = false,
    variant = "outline",
    size = "sm",
    className,
    institution: institutionOverride,
    printedBy: printedByOverride,
}: {
    payment: Payment;
    /** "preview" opens the A4/Thermal dialog; "direct" launches the print dialog immediately */
    mode?: "preview" | "direct";
    format?: ReceiptFormat;
    /** Automatically launch print once when mounted (e.g. after recording a payment) */
    autoPrint?: boolean;
    onAutoPrintDone?: () => void;
    label?: string;
    iconOnly?: boolean;
    variant?: "default" | "outline" | "ghost" | "secondary";
    size?: "default" | "sm" | "lg" | "icon";
    className?: string;
    institution?: ReceiptInstitution | null;
    printedBy?: string | null;
}) {
    const { institution, printedBy } = useReceiptContext(
        institutionOverride,
        printedByOverride,
    );
    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogAutoPrint, setDialogAutoPrint] = useState(false);
    const autoHandledRef = useRef(false);

    useEffect(() => {
        if (!autoPrint || autoHandledRef.current) return;

        const chosenFormat = format ?? getSavedFormat("a4");
        if (mode === "direct") {
            const timer = window.setTimeout(() => {
                autoHandledRef.current = true;
                printPaymentReceipt(payment, {
                    format: chosenFormat,
                    institution,
                    printedBy,
                });
                onAutoPrintDone?.();
            }, 150);
            return () => window.clearTimeout(timer);
        }

        autoHandledRef.current = true;
        setDialogAutoPrint(true);
        setDialogOpen(true);
        onAutoPrintDone?.();
    }, [
        autoPrint,
        mode,
        format,
        payment,
        institution,
        printedBy,
        onAutoPrintDone,
    ]);

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (mode === "direct") {
            printPaymentReceipt(payment, {
                format: format ?? getSavedFormat("a4"),
                institution,
                printedBy,
            });
        } else {
            setDialogAutoPrint(false);
            setDialogOpen(true);
        }
    };

    const handleDialogOpenChange = (nextOpen: boolean) => {
        setDialogOpen(nextOpen);
        if (!nextOpen) {
            setDialogAutoPrint(false);
        }
    };

    return (
        <>
            <Button
                type="button"
                variant={variant}
                size={iconOnly ? "icon" : size}
                className={className}
                onClick={handleClick}
                aria-label={
                    iconOnly
                        ? `Print receipt ${payment.receipt_number}`
                        : undefined
                }
                title={iconOnly ? label : undefined}
            >
                <Printer className={cn("h-3.5 w-3.5", !iconOnly && "mr-1.5")} />
                {!iconOnly && label}
            </Button>

            {mode === "preview" && (
                <PaymentReceiptDialog
                    open={dialogOpen}
                    onOpenChange={handleDialogOpenChange}
                    payment={payment}
                    defaultFormat={format}
                    autoPrint={dialogAutoPrint}
                    institution={institution}
                    printedBy={printedBy}
                />
            )}
        </>
    );
}
