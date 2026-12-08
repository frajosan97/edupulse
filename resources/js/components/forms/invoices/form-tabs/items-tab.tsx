// resources/js/components/invoices/form-tabs/items-tab.tsx
import { Plus, Trash2 } from "lucide-react";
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

interface Props {
    data: InvoiceFormData;
    setData: SetDataFn;
    modules: Array<{ id: number; name: string; base_price?: number | null }>;
    errors: Record<string, string | undefined>;
    onRemoveBlocked: () => void;
}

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

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                    {data.items.length} item
                    {data.items.length === 1 ? "" : "s"}
                </span>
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

            <div className="overflow-hidden rounded-lg border">
                <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                        <tr>
                            <th className="px-3 py-2 font-semibold">
                                Description
                            </th>
                            <th className="hidden px-3 py-2 font-semibold md:table-cell">
                                Module
                            </th>
                            <th className="w-[90px] px-3 py-2 text-center font-semibold">
                                Qty
                            </th>
                            <th className="w-[130px] px-3 py-2 text-right font-semibold">
                                Unit price
                            </th>
                            <th className="hidden w-[110px] px-3 py-2 text-right font-semibold sm:table-cell">
                                Discount
                            </th>
                            <th className="hidden w-[90px] px-3 py-2 text-right font-semibold sm:table-cell">
                                Tax %
                            </th>
                            <th className="w-[130px] px-3 py-2 text-right font-semibold">
                                Total
                            </th>
                            <th className="w-[48px] px-2 py-2" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {data.items.map((item, i) => {
                            const t = computeLineTotals(item);
                            const rowErr = (f: string) =>
                                errors[`items.${i}.${f}`];
                            return (
                                <tr key={item.key} className="align-middle">
                                    <td className="px-3 py-2">
                                        <Input
                                            value={item.description}
                                            onChange={(e) =>
                                                updateLine(
                                                    item.key,
                                                    "description",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Item description…"
                                            className="h-8 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
                                        />
                                        {rowErr("description") && (
                                            <p className="mt-0.5 px-1 text-[11px] text-destructive">
                                                {rowErr("description")}
                                            </p>
                                        )}
                                    </td>
                                    <td className="hidden px-3 py-2 md:table-cell">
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
                                            <SelectTrigger className="h-8 border-0 bg-transparent px-1 text-xs shadow-none">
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
                                    <td className="px-2 py-2">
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
                                            className="h-8 border-0 bg-transparent px-1 text-center shadow-none focus-visible:ring-0"
                                        />
                                    </td>
                                    <td className="px-2 py-2">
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
                                            className="h-8 border-0 bg-transparent px-1 text-right shadow-none focus-visible:ring-0"
                                        />
                                    </td>
                                    <td className="hidden px-2 py-2 sm:table-cell">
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
                                            className="h-8 border-0 bg-transparent px-1 text-right shadow-none focus-visible:ring-0"
                                        />
                                    </td>
                                    <td className="hidden px-2 py-2 sm:table-cell">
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
                                            className="h-8 border-0 bg-transparent px-1 text-right shadow-none focus-visible:ring-0"
                                        />
                                    </td>
                                    <td className="px-3 py-2 text-right font-semibold text-foreground">
                                        {formatCurrency(t.total)}
                                    </td>
                                    <td className="px-2 py-2 text-center">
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

            {/* Totals preview */}
            <div className="flex justify-end">
                <div className="w-full max-w-sm rounded-lg bg-muted/40 p-3">
                    <div className="flex items-center justify-between py-0.5 text-sm">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span className="text-foreground">
                            {formatCurrency(totals.subtotal)}
                        </span>
                    </div>
                    {totals.discount_total > 0 && (
                        <div className="flex items-center justify-between py-0.5 text-sm">
                            <span className="text-muted-foreground">
                                Discounts
                            </span>
                            <span className="text-foreground">
                                - {formatCurrency(totals.discount_total)}
                            </span>
                        </div>
                    )}
                    <div className="flex items-center justify-between py-0.5 text-sm">
                        <span className="text-muted-foreground">Tax</span>
                        <span className="text-foreground">
                            {formatCurrency(totals.tax_total)}
                        </span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex items-baseline justify-between">
                        <span className="font-semibold text-foreground">
                            Total
                        </span>
                        <span className="text-base font-bold text-primary">
                            {formatCurrency(totals.total)}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
