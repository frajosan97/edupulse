import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CalendarEventItem } from "@/types/dashboard";

interface MiniCalendarProps {
    events?: CalendarEventItem[];
    todayIso?: string;
}

const WEEKDAY_HEADERS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function toIso(year: number, monthIndex: number, day: number): string {
    const m = String(monthIndex + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${year}-${m}-${d}`;
}

function getTodayIso(): string {
    const now = new Date();
    return toIso(now.getFullYear(), now.getMonth(), now.getDate());
}

export function MiniCalendar({ events = [], todayIso }: MiniCalendarProps) {
    const activeTodayIso = todayIso ?? getTodayIso();
    const [initialYear, initialMonth] = activeTodayIso.split("-").map(Number);
    const [cursor, setCursor] = useState({
        year: Number.isFinite(initialYear)
            ? initialYear
            : new Date().getFullYear(),
        month: Number.isFinite(initialMonth)
            ? initialMonth - 1
            : new Date().getMonth(),
    });
    const [selectedIso, setSelectedIso] = useState<string>(activeTodayIso);

    const eventMap = useMemo(() => {
        const map = new Map<string, CalendarEventItem[]>();
        events.forEach((ev) => {
            const existing = map.get(ev.isoDate) ?? [];
            existing.push(ev);
            map.set(ev.isoDate, existing);
        });
        return map;
    }, [events]);

    const monthLabel = useMemo(() => {
        return new Date(cursor.year, cursor.month, 1).toLocaleString("en-US", {
            month: "long",
            year: "numeric",
        });
    }, [cursor]);

    const cells = useMemo(() => {
        const firstDay = new Date(cursor.year, cursor.month, 1).getDay();
        const mondayOffset = (firstDay + 6) % 7;
        const daysInMonth = new Date(
            cursor.year,
            cursor.month + 1,
            0,
        ).getDate();
        const items: Array<{ day: number | null; iso: string | null }> = [];
        for (let i = 0; i < mondayOffset; i += 1) {
            items.push({ day: null, iso: null });
        }
        for (let d = 1; d <= daysInMonth; d += 1) {
            items.push({ day: d, iso: toIso(cursor.year, cursor.month, d) });
        }
        return items;
    }, [cursor]);

    const selectedEvents = eventMap.get(selectedIso) ?? [];

    const handlePrev = () => {
        setCursor((prev) =>
            prev.month === 0
                ? { year: prev.year - 1, month: 11 }
                : { year: prev.year, month: prev.month - 1 },
        );
    };

    const handleNext = () => {
        setCursor((prev) =>
            prev.month === 11
                ? { year: prev.year + 1, month: 0 }
                : { year: prev.year, month: prev.month + 1 },
        );
    };

    return (
        <div className="border border-border rounded-xl bg-card p-4 sm:p-5 h-full flex flex-col justify-between">
            <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                    <h2 className="text-sm font-semibold text-foreground">
                        {monthLabel}
                    </h2>
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={handlePrev}
                            aria-label="Previous month"
                            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={handleNext}
                            aria-label="Next month"
                            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center mb-1">
                    {WEEKDAY_HEADERS.map((label) => (
                        <span
                            key={label}
                            className="text-[11px] font-medium text-muted-foreground/70 py-0.5"
                        >
                            {label}
                        </span>
                    ))}
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                    {cells.map((cell, idx) => {
                        if (!cell.day || !cell.iso) {
                            return (
                                <span key={`empty-${idx}`} className="h-8" />
                            );
                        }
                        const isToday = cell.iso === activeTodayIso;
                        const isSelected = cell.iso === selectedIso;
                        const hasEvent = eventMap.has(cell.iso);

                        return (
                            <button
                                key={cell.iso}
                                type="button"
                                onClick={() => setSelectedIso(cell.iso!)}
                                className={`relative h-8 rounded-md text-xs font-mono tabular-nums transition-colors flex flex-col items-center justify-center ${
                                    isSelected
                                        ? "bg-primary text-primary-foreground font-semibold"
                                        : isToday
                                          ? "bg-muted text-foreground font-semibold border border-border"
                                          : "text-card-foreground hover:bg-muted"
                                }`}
                            >
                                <span>{cell.day}</span>
                                {hasEvent && (
                                    <span
                                        className={`absolute bottom-1 w-1 h-1 rounded-full ${
                                            isSelected
                                                ? "bg-primary-foreground"
                                                : "bg-primary"
                                        }`}
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="mt-3 pt-3 border-t border-border text-xs">
                {selectedEvents.length > 0 ? (
                    <div className="space-y-1">
                        <div className="font-mono text-[11px] text-muted-foreground">
                            {selectedIso}
                        </div>
                        {selectedEvents.map((ev) => (
                            <div
                                key={ev.id}
                                className="text-foreground font-medium truncate"
                            >
                                {ev.title}
                                {ev.location ? (
                                    <span className="font-normal text-muted-foreground">
                                        {" "}
                                        · {ev.location}
                                    </span>
                                ) : null}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-muted-foreground truncate">
                        <span className="font-mono text-card-foreground">
                            {selectedIso}
                        </span>{" "}
                        · No scheduled events
                    </div>
                )}
            </div>
        </div>
    );
}
