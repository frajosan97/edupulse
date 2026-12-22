import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export interface PaperConfig {
    key: string;
    name: string;
    max_score: number;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initial: PaperConfig[];
    onApply: (papers: PaperConfig[]) => void;
}

const DEFAULT_OUT_OF = 100;

const PRESETS: Array<{ name: string; max_score: number }> = [
    { name: "CAT 1", max_score: DEFAULT_OUT_OF },
    { name: "CAT 2", max_score: DEFAULT_OUT_OF },
    { name: "PP1", max_score: DEFAULT_OUT_OF },
    { name: "PP2", max_score: DEFAULT_OUT_OF },
    { name: "End Term", max_score: DEFAULT_OUT_OF },
];

function slugify(input: string): string {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
}

export default function PapersDialog({
    open,
    onOpenChange,
    initial,
    onApply,
}: Props) {
    const [rows, setRows] = useState<PaperConfig[]>(initial);

    useEffect(() => {
        if (open) {
            setRows(initial.length > 0 ? initial.map((p) => ({ ...p })) : []);
        }
    }, [open, initial]);

    const usedKeys = useMemo(() => new Set(rows.map((r) => r.key)), [rows]);

    const addPreset = (preset: { name: string; max_score: number }) => {
        const key = slugify(preset.name);
        if (usedKeys.has(key)) {
            toast.info(`${preset.name} is already added.`);
            return;
        }
        setRows((prev) => [
            ...prev,
            { key, name: preset.name, max_score: preset.max_score },
        ]);
    };

    const addBlank = () => {
        const base = rows.length + 1;
        let key = `paper_${base}`;
        let i = base;
        while (usedKeys.has(key)) {
            i += 1;
            key = `paper_${i}`;
        }
        setRows((prev) => [
            ...prev,
            { key, name: `Paper ${i}`, max_score: DEFAULT_OUT_OF },
        ]);
    };

    const updateName = (index: number, name: string) => {
        setRows((prev) =>
            prev.map((r, i) => {
                if (i !== index) return r;
                const next = { ...r, name };
                // Keep key in sync only if it was auto-derived.
                if (r.key === slugify(r.name) || r.key.startsWith("paper_")) {
                    next.key = slugify(name) || r.key;
                }
                return next;
            }),
        );
    };

    const updateMax = (index: number, max_score: number) => {
        setRows((prev) =>
            prev.map((r, i) => (i === index ? { ...r, max_score } : r)),
        );
    };

    const remove = (index: number) =>
        setRows((prev) => prev.filter((_, i) => i !== index));

    const move = (index: number, dir: -1 | 1) => {
        setRows((prev) => {
            const target = index + dir;
            if (target < 0 || target >= prev.length) return prev;
            const copy = [...prev];
            [copy[index], copy[target]] = [copy[target], copy[index]];
            return copy;
        });
    };

    const apply = () => {
        if (rows.length === 0) {
            toast.error("Add at least one paper.");
            return;
        }

        const seen = new Set<string>();
        for (const r of rows) {
            if (!r.key || !r.name) {
                toast.error("Each paper needs a name.");
                return;
            }
            if (seen.has(r.key)) {
                toast.error(`Duplicate paper: ${r.name}`);
                return;
            }
            seen.add(r.key);
            if (!Number.isFinite(r.max_score) || r.max_score <= 0) {
                toast.error(`Invalid max score for ${r.name}.`);
                return;
            }
        }

        onApply(rows);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl">
                <DialogHeader>
                    <DialogTitle>Configure papers</DialogTitle>
                    <DialogDescription>
                        Add the papers that make up this exam. The{" "}
                        <strong>out of</strong> value becomes the default
                        maximum for every student's cell in that column — the
                        teacher can still override any individual cell.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                        {PRESETS.map((preset) => (
                            <Badge
                                key={preset.name}
                                variant="outline"
                                className="cursor-pointer select-none hover:bg-muted"
                                onClick={() => addPreset(preset)}
                            >
                                <Plus className="mr-1 h-3 w-3" />
                                {preset.name}
                            </Badge>
                        ))}
                    </div>

                    <div className="rounded-md border">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/40 text-left text-xs uppercase">
                                <tr>
                                    <th className="px-2 py-2 w-[36px]"></th>
                                    <th className="px-2 py-2">Paper</th>
                                    <th className="px-2 py-2 w-[110px]">
                                        Out of
                                    </th>
                                    <th className="px-2 py-2 w-[110px]"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="px-3 py-6 text-center text-xs text-muted-foreground"
                                        >
                                            No papers yet. Click a preset above
                                            or "Add custom paper".
                                        </td>
                                    </tr>
                                )}
                                {rows.map((row, index) => (
                                    <tr key={index} className="border-t">
                                        <td className="px-2 py-1 text-xs text-muted-foreground">
                                            {index + 1}
                                        </td>
                                        <td className="px-2 py-1">
                                            <Input
                                                value={row.name}
                                                onChange={(e) =>
                                                    updateName(
                                                        index,
                                                        e.target.value,
                                                    )
                                                }
                                                className="h-8 text-sm"
                                                aria-label={`Paper ${index + 1} name`}
                                            />
                                            <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                                                {row.key}
                                            </div>
                                        </td>
                                        <td className="px-2 py-1">
                                            <Input
                                                type="number"
                                                min={1}
                                                step="any"
                                                value={row.max_score}
                                                onChange={(e) =>
                                                    updateMax(
                                                        index,
                                                        Number(e.target.value),
                                                    )
                                                }
                                                className="h-8 text-sm tabular-nums"
                                                aria-label={`Paper ${index + 1} out of`}
                                            />
                                        </td>
                                        <td className="px-2 py-1">
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() =>
                                                        move(index, -1)
                                                    }
                                                    disabled={index === 0}
                                                    aria-label="Move up"
                                                >
                                                    <ArrowUp className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() =>
                                                        move(index, 1)
                                                    }
                                                    disabled={
                                                        index ===
                                                        rows.length - 1
                                                    }
                                                    aria-label="Move down"
                                                >
                                                    <ArrowDown className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() =>
                                                        remove(index)
                                                    }
                                                    aria-label="Remove"
                                                >
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addBlank}
                    >
                        <Plus className="mr-2 h-4 w-4" /> Add custom paper
                    </Button>
                </div>

                <DialogFooter>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                    >
                        <X className="mr-2 h-4 w-4" /> Cancel
                    </Button>
                    <Button type="button" onClick={apply}>
                        Apply
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
