// resources/js/components/invoices/form-tabs/items-tab.tsx
import { AlertCircle, Package, Plus, Trash2 } from "lucide-react";

import { FormSection } from "@/components/forms/components";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
    cn,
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
        "h-8 w-full min-w-0 rounded-lg border-0 bg-transparent px-2 shadow-none focus-visible:bg-background focus-visible:ring-1 focus-visible:ring-primary/40";

    const selectContentClass =
        "max-h-72 max-w-[calc(100vw-2rem)] space-y-1 p-1.5";
    const selectItemClass = "rounded-lg py-2 leading-snug";

    return (
        <FormSection
            icon={Package}
            title="Line items"
            description="Add products or services and set quantity, price, discount and tax."
            columns={1}
            actions={
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addLine}
                    className="h-8 rounded-xl"
                >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add item
                </Button>
            }
        >
            {errors.items && (
                <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-xs text-destructive">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errors.items}</span>
                </div>
            )}

            {/* Mobile stacked cards (< md) — all fields accessible */}
            <div className="space-y-3 md:hidden">
                {data.items.map((item, i) => {
                    const t = computeLineTotals(item);
                    const rowErr = (f: string) => errors[`items.${i}.${f}`];
                    const descErr = rowErr("description");

                    return (
                        <div
                            key={item.key}
                            className={cn(
                                "rounded-xl border bg-muted/15 p-3.5",
                                descErr
                                    ? "border-destructive/60 bg-destructive/[0.03]"
                                    : "border-border/75",
                            )}
                        >
                            <div className="mb-3 flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                <div className="flex items-center gap-2">
                                    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-border/70 bg-background px-1.5 text-[11px] font-semibold tabular-nums">
                                        {String(i + 1).padStart(2, "0")}
                                    </span>
                                    <span className="text-xs font-semibold tabular-nums text-foreground">
                                        {formatCurrency(t.total)}
                                    </span>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeLine(item.key)}
                                    disabled={data.items.length <= 1}
                                    className="h-7 w-7 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                    aria-label="Remove line"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="col-span-2 min-w-0 space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Description{" "}
                                        <span className="text-destructive">
                                            *
                                        </span>
                                    </Label>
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
                                        aria-invalid={Boolean(descErr)}
                                        className={cn(
                                            "h-9 w-full bg-background",
                                            descErr && "border-destructive",
                                        )}
                                    />
                                    {descErr && (
                                        <p className="text-[11px] text-destructive">
                                            {descErr}
                                        </p>
                                    )}
                                </div>

                                <div className="col-span-2 min-w-0 space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Module
                                    </Label>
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
                                        <SelectTrigger className="h-9 w-full min-w-0 bg-background [&>span]:min-w-0 [&>span]:truncate">
                                            <SelectValue placeholder="None" />
                                        </SelectTrigger>
                                        <SelectContent
                                            position="popper"
                                            sideOffset={6}
                                            className={selectContentClass}
                                        >
                                            <SelectItem
                                                value="none"
                                                className={selectItemClass}
                                            >
                                                None
                                            </SelectItem>
                                            {modules.map((m) => (
                                                <SelectItem
                                                    key={m.id}
                                                    value={String(m.id)}
                                                    className={selectItemClass}
                                                >
                                                    {m.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="min-w-0 space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Qty
                                    </Label>
                                    <Input
                                        type="number"
                                        step="1"
                                        min={0}
                                        value={item.quantity}
                                        onChange={(e) =>
                                            updateLine(
                                                item.key,
                                                "quantity",
                                                parseFloat(e.target.value) || 0,
                                            )
                                        }
                                        className="h-9 w-full bg-background tabular-nums"
                                    />
                                </div>

                                <div className="min-w-0 space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Unit price
                                    </Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min={0}
                                        value={item.unit_price}
                                        onChange={(e) =>
                                            updateLine(
                                                item.key,
                                                "unit_price",
                                                parseFloat(e.target.value) || 0,
                                            )
                                        }
                                        className="h-9 w-full bg-background text-right tabular-nums"
                                    />
                                </div>

                                <div className="min-w-0 space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Discount
                                    </Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min={0}
                                        value={item.discount_amount}
                                        onChange={(e) =>
                                            updateLine(
                                                item.key,
                                                "discount_amount",
                                                parseFloat(e.target.value) || 0,
                                            )
                                        }
                                        className="h-9 w-full bg-background text-right tabular-nums"
                                    />
                                </div>

                                <div className="min-w-0 space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Tax %
                                    </Label>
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
                                                parseFloat(e.target.value) || 0,
                                            )
                                        }
                                        className="h-9 w-full bg-background text-right tabular-nums"
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Desktop & tablet full-width table (md+) */}
            <div className="hidden w-full min-w-0 overflow-x-auto rounded-xl border border-border/80 md:block">
                <table className="w-full min-w-[640px] table-fixed text-sm">
                    <colgroup>
                        <col className="w-[26%]" />
                        <col className="w-[18%]" />
                        <col className="w-[9%]" />
                        <col className="w-[13%]" />
                        <col className="w-[11%]" />
                        <col className="w-[9%]" />
                        <col className="w-[10%]" />
                        <col className="w-[4%]" />
                    </colgroup>

                    <thead className="bg-muted/50 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                        <tr>
                            <th className="px-2.5 py-2.5 font-semibold">
                                Description
                            </th>
                            <th className="px-2 py-2.5 font-semibold">
                                Module
                            </th>
                            <th className="px-1.5 py-2.5 text-center font-semibold">
                                Qty
                            </th>
                            <th className="px-1.5 py-2.5 text-right font-semibold">
                                Unit
                            </th>
                            <th className="px-1.5 py-2.5 text-right font-semibold">
                                Disc.
                            </th>
                            <th className="px-1.5 py-2.5 text-right font-semibold">
                                Tax %
                            </th>
                            <th className="px-2.5 py-2.5 text-right font-semibold">
                                Total
                            </th>
                            <th className="px-1 py-2.5" />
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-border/70">
                        {data.items.map((item, i) => {
                            const t = computeLineTotals(item);
                            const rowErr = (f: string) =>
                                errors[`items.${i}.${f}`];
                            const descErr = rowErr("description");

                            return (
                                <tr
                                    key={item.key}
                                    className="align-middle transition-colors hover:bg-muted/25"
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
                                            aria-invalid={Boolean(descErr)}
                                            className={cn(
                                                cellInputClass,
                                                descErr &&
                                                    "ring-1 ring-destructive/50",
                                            )}
                                        />
                                        {descErr && (
                                            <p className="mt-0.5 px-1.5 text-[10px] text-destructive">
                                                {descErr}
                                            </p>
                                        )}
                                    </td>

                                    <td className="px-2 py-1.5">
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
                                            <SelectTrigger className="h-8 w-full min-w-0 rounded-lg border-0 bg-transparent px-2 text-xs shadow-none focus:bg-background focus:ring-1 focus:ring-primary/40 [&>span]:min-w-0 [&>span]:truncate">
                                                <SelectValue placeholder="—" />
                                            </SelectTrigger>
                                            <SelectContent
                                                position="popper"
                                                sideOffset={6}
                                                className={selectContentClass}
                                            >
                                                <SelectItem
                                                    value="none"
                                                    className={selectItemClass}
                                                >
                                                    None
                                                </SelectItem>
                                                {modules.map((m) => (
                                                    <SelectItem
                                                        key={m.id}
                                                        value={String(m.id)}
                                                        className={
                                                            selectItemClass
                                                        }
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

                                    <td className="px-1.5 py-1.5">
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

                                    <td className="px-1.5 py-1.5">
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

                                    <td className="px-2.5 py-1.5 text-right text-xs font-semibold tabular-nums text-foreground">
                                        {formatCurrency(t.total)}
                                    </td>

                                    <td className="px-1 py-1.5 text-center">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => removeLine(item.key)}
                                            disabled={data.items.length <= 1}
                                            className="h-7 w-7 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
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

            {/* Totals summary */}
            <div className="flex justify-end pt-1">
                <div className="w-full rounded-xl border border-border/75 bg-muted/30 p-3.5 sm:max-w-xs">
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
                    <Separator className="my-2.5" />
                    <div className="flex items-baseline justify-between">
                        <span className="text-sm font-semibold text-foreground">
                            Total
                        </span>
                        <span className="text-base font-bold tabular-nums text-primary">
                            {formatCurrency(totals.total)}
                        </span>
                    </div>
                </div>
            </div>
        </FormSection>
    );
}
