// resources/js/components/invoices/form-tabs/items-tab.tsx
import { Package, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

import {
    computeInvoiceTotals,
    computeLineTotals,
    emptyLine,
    formatCurrency,
    toNumber,
} from "@/lib/utils";

import type {
    InvoiceFormData,
    InvoiceLineInput,
    SetDataFn,
} from "@/types/invoice";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

interface Props {
    data: InvoiceFormData;
    setData: SetDataFn;
    modules: Array<{
        id: number;
        name: string;
        base_price?: string | number | null;
    }>;
    errors: Record<string, string | undefined>;
    onRemoveBlocked: () => void;
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function ItemsTab({
    data,
    setData,
    modules,
    errors,
    onRemoveBlocked,
}: Props) {
    const totals = computeInvoiceTotals(data.items);

    const addLine = () => setData("items", [...data.items, emptyLine()]);

    const removeLine = (key: string) => {
        if (data.items.length <= 1) return onRemoveBlocked();
        setData(
            "items",
            data.items.filter((i) => i.key !== key),
        );
    };

    const updateLine = <K extends keyof InvoiceLineInput>(
        key: string,
        field: K,
        value: InvoiceLineInput[K],
    ) => {
        setData(
            "items",
            data.items.map((i) =>
                i.key === key ? { ...i, [field]: value } : i,
            ),
        );
    };

    const onModuleSelect = (key: string, value: string) => {
        const moduleId = value === "none" ? null : Number(value);
        const mod = moduleId
            ? (modules.find((m) => m.id === moduleId) ?? null)
            : null;
        setData(
            "items",
            data.items.map((i) =>
                i.key === key
                    ? {
                          ...i,
                          module_id: moduleId,
                          description: mod?.name ?? i.description,
                          unit_price:
                              mod && mod.base_price != null
                                  ? toNumber(mod.base_price)
                                  : i.unit_price,
                      }
                    : i,
            ),
        );
    };

    const cellInputClass =
        "h-8 w-full min-w-0 border-0 bg-transparent px-1.5 shadow-none focus-visible:ring-1 focus-visible:ring-primary/40";

    return (
        <div className="w-full min-w-0 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
                <div>
                    <h3 className="text-sm font-semibold text-foreground">
                        Line items
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        Add products or services and set quantity, price and
                        tax.
                    </p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addLine}
                >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add item
                </Button>
            </div>

            {/* Full-width compact table */}
            <div className="w-full min-w-0 overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[520px] table-fixed text-sm">
                    <colgroup>
                        <col className="w-[26%]" />
                        <col className="hidden w-[18%] md:table-column" />
                        <col className="w-[10%]" />
                        <col className="w-[16%]" />
                        <col className="hidden w-[12%] sm:table-column" />
                        <col className="hidden w-[10%] sm:table-column" />
                        <col className="w-[14%]" />
                        <col className="w-[4%]" />
                    </colgroup>

                    <thead className="bg-muted/60 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                        <tr>
                            <th className="px-2 py-2 font-semibold">
                                Description
                            </th>
                            <th className="hidden px-2 py-2 font-semibold md:table-cell">
                                Module
                            </th>
                            <th className="px-1.5 py-2 text-center font-semibold">
                                Qty
                            </th>
                            <th className="px-1.5 py-2 text-right font-semibold">
                                Unit
                            </th>
                            <th className="hidden px-1.5 py-2 text-right font-semibold sm:table-cell">
                                Disc.
                            </th>
                            <th className="hidden px-1.5 py-2 text-right font-semibold sm:table-cell">
                                Tax %
                            </th>
                            <th className="px-2 py-2 text-right font-semibold">
                                Total
                            </th>
                            <th className="px-1 py-2" />
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-border">
                        {data.items.map((item, i) => {
                            const t = computeLineTotals(item);
                            const rowErr = (f: string) =>
                                errors[`items.${i}.${f}`];
                            const descErr = rowErr("description");

                            return (
                                <tr
                                    key={item.key}
                                    className="align-middle transition-colors hover:bg-muted/30"
                                >
                                    <td className="px-2 py-1.5">
                                        <Input
                                            value={item.description}
                                            onChange={(e) =>
                                                updateLine(
                                                    item.key,
                                                    "description",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Description…"
                                            aria-invalid={!!descErr}
                                            className={cn(
                                                cellInputClass,
                                                descErr &&
                                                    "ring-1 ring-destructive/40",
                                            )}
                                        />
                                        {descErr && (
                                            <p className="mt-0.5 px-1 text-[10px] text-destructive">
                                                {descErr}
                                            </p>
                                        )}
                                    </td>

                                    <td className="hidden px-2 py-1.5 md:table-cell">
                                        <Select
                                            value={
                                                item.module_id != null
                                                    ? String(item.module_id)
                                                    : "none"
                                            }
                                            onValueChange={(v) =>
                                                onModuleSelect(item.key, v)
                                            }
                                        >
                                            <SelectTrigger className="h-8 w-full border-0 bg-transparent px-1.5 text-xs shadow-none focus:ring-1 focus:ring-primary/40">
                                                <SelectValue placeholder="—" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">
                                                    None
                                                </SelectItem>
                                                {modules.map((m) => (
                                                    <SelectItem
                                                        key={m.id}
                                                        value={String(m.id)}
                                                    >
                                                        {m.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </td>

                                    <td className="px-1.5 py-1.5">
                                        <Input
                                            type="number"
                                            step="1"
                                            min={0}
                                            value={item.quantity}
                                            onChange={(e) =>
                                                updateLine(
                                                    item.key,
                                                    "quantity",
                                                    parseFloat(
                                                        e.target.value,
                                                    ) || 0,
                                                )
                                            }
                                            className={cn(
                                                cellInputClass,
                                                "text-center tabular-nums",
                                            )}
                                        />
                                    </td>

                                    <td className="px-1.5 py-1.5">
                                        <Input
                                            type="number"
                                            step="0.01"
                                            min={0}
                                            value={item.unit_price}
                                            onChange={(e) =>
                                                updateLine(
                                                    item.key,
                                                    "unit_price",
                                                    parseFloat(
                                                        e.target.value,
                                                    ) || 0,
                                                )
                                            }
                                            className={cn(
                                                cellInputClass,
                                                "text-right tabular-nums",
                                            )}
                                        />
                                    </td>

                                    <td className="hidden px-1.5 py-1.5 sm:table-cell">
                                        <Input
                                            type="number"
                                            step="0.01"
                                            min={0}
                                            value={item.discount_amount}
                                            onChange={(e) =>
                                                updateLine(
                                                    item.key,
                                                    "discount_amount",
                                                    parseFloat(
                                                        e.target.value,
                                                    ) || 0,
                                                )
                                            }
                                            className={cn(
                                                cellInputClass,
                                                "text-right tabular-nums",
                                            )}
                                        />
                                    </td>

                                    <td className="hidden px-1.5 py-1.5 sm:table-cell">
                                        <Input
                                            type="number"
                                            step="0.0001"
                                            min={0}
                                            max={100}
                                            value={item.tax_rate}
                                            onChange={(e) =>
                                                updateLine(
                                                    item.key,
                                                    "tax_rate",
                                                    parseFloat(
                                                        e.target.value,
                                                    ) || 0,
                                                )
                                            }
                                            className={cn(
                                                cellInputClass,
                                                "text-right tabular-nums",
                                            )}
                                        />
                                    </td>

                                    <td className="px-2 py-1.5 text-right text-xs font-semibold tabular-nums text-foreground">
                                        {formatCurrency(t.total)}
                                    </td>

                                    <td className="px-1 py-1.5 text-center">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => removeLine(item.key)}
                                            disabled={data.items.length <= 1}
                                            className="h-7 w-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                            aria-label="Remove line"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {errors.items && (
                <p className="text-xs text-destructive">{errors.items}</p>
            )}

            {/* Totals */}
            <div className="flex justify-end">
                <div className="w-full max-w-xs rounded-lg border bg-muted/40 p-3">
                    <div className="flex items-center justify-between py-0.5 text-xs">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span className="tabular-nums text-foreground">
                            {formatCurrency(totals.subtotal)}
                        </span>
                    </div>
                    {totals.discount_total > 0 && (
                        <div className="flex items-center justify-between py-0.5 text-xs">
                            <span className="text-muted-foreground">
                                Discounts
                            </span>
                            <span className="tabular-nums text-foreground">
                                − {formatCurrency(totals.discount_total)}
                            </span>
                        </div>
                    )}
                    <div className="flex items-center justify-between py-0.5 text-xs">
                        <span className="text-muted-foreground">Tax</span>
                        <span className="tabular-nums text-foreground">
                            {formatCurrency(totals.tax_total)}
                        </span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex items-baseline justify-between">
                        <span className="text-sm font-semibold text-foreground">
                            Total
                        </span>
                        <span className="text-sm font-bold tabular-nums text-primary">
                            {formatCurrency(totals.total)}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
