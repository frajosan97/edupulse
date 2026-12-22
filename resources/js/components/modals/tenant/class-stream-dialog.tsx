import { useForm } from "@inertiajs/react";
import { useCallback, useEffect, useMemo } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import classStreams from "@/routes/class-streams";
import type { ClassStream } from "@/types/class-stream";
import type { ClassModelRef } from "@/types/class-model";
import type { Stream } from "@/types/stream";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    classStream: ClassStream | null;
    classes: ClassModelRef[];
    streams: Stream[];
    onSuccess?: () => void;
}

interface FormData {
    class_id: string;
    stream_id: string;
    capacity: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
    class_id: "",
    stream_id: "",
    capacity: "",
    is_active: true,
};

function getInitialData(cs: ClassStream | null): FormData {
    if (!cs) return { ...EMPTY_FORM };
    return {
        class_id: cs.class_id ? String(cs.class_id) : "",
        stream_id: cs.stream_id ? String(cs.stream_id) : "",
        capacity: cs.capacity?.toString() ?? "",
        is_active: Boolean(cs.is_active),
    };
}

export default function ClassStreamDialog({
    open,
    onOpenChange,
    classStream,
    classes,
    streams,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = classStream !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(classStream));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, classStream?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData((currentData) => ({ ...currentData, [field]: value }));
            clearErrors(field);
        },
        [setData, clearErrors],
    );

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                onSuccess?.();
            },
        };

        if (classStream) {
            put(classStreams.update.url(classStream.id), options);
            return;
        }

        post(classStreams.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    // Labels for the read-only edit view.
    const selectedClassName = useMemo(
        () =>
            classStream?.class?.name ??
            classes.find((c) => String(c.id) === data.class_id)?.name ??
            "—",
        [classStream, classes, data.class_id],
    );

    const selectedStreamName = useMemo(
        () =>
            classStream?.stream?.name ??
            streams.find((s) => String(s.id) === data.stream_id)?.name ??
            "—",
        [classStream, streams, data.stream_id],
    );

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Class Stream" : "Create Class Stream"}
            description={
                isEditing
                    ? "Update the class stream details."
                    : "Link a class to a stream."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update" : "Create"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            {!isEditing ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="class_id">
                            Class
                            <span className="ml-1 text-destructive">*</span>
                        </Label>
                        <Select
                            value={data.class_id}
                            onValueChange={(v) => updateField("class_id", v)}
                            disabled={processing}
                        >
                            <SelectTrigger
                                id="class_id"
                                aria-invalid={Boolean(formErrors.class_id)}
                            >
                                <SelectValue placeholder="Select a class" />
                            </SelectTrigger>
                            <SelectContent>
                                {classes.map((c) => (
                                    <SelectItem key={c.id} value={String(c.id)}>
                                        {c.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {formErrors.class_id && (
                            <p className="text-xs text-destructive">
                                {formErrors.class_id}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="stream_id">
                            Stream
                            <span className="ml-1 text-destructive">*</span>
                        </Label>
                        <Select
                            value={data.stream_id}
                            onValueChange={(v) => updateField("stream_id", v)}
                            disabled={processing}
                        >
                            <SelectTrigger
                                id="stream_id"
                                aria-invalid={Boolean(formErrors.stream_id)}
                            >
                                <SelectValue placeholder="Select a stream" />
                            </SelectTrigger>
                            <SelectContent>
                                {streams.map((s) => (
                                    <SelectItem key={s.id} value={String(s.id)}>
                                        {s.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {formErrors.stream_id && (
                            <p className="text-xs text-destructive">
                                {formErrors.stream_id}
                            </p>
                        )}
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 rounded-md border p-3 sm:grid-cols-2">
                    <div>
                        <Label className="text-xs uppercase tracking-wide text-muted-foreground">
                            Class
                        </Label>
                        <p className="text-sm font-medium">
                            {selectedClassName}
                        </p>
                    </div>
                    <div>
                        <Label className="text-xs uppercase tracking-wide text-muted-foreground">
                            Stream
                        </Label>
                        <p className="text-sm font-medium">
                            {selectedStreamName}
                        </p>
                    </div>
                    <p className="text-xs text-muted-foreground sm:col-span-2">
                        The class/stream pairing cannot be changed after
                        creation. Delete this record and create a new one if you
                        need a different pairing.
                    </p>
                </div>
            )}

            <div className="space-y-1.5">
                <Label htmlFor="capacity">Capacity</Label>
                <Input
                    id="capacity"
                    type="number"
                    min={1}
                    value={data.capacity}
                    onChange={(e) => updateField("capacity", e.target.value)}
                    placeholder="Leave blank for unlimited"
                    disabled={processing}
                    aria-invalid={Boolean(formErrors.capacity)}
                />
                {formErrors.capacity && (
                    <p className="text-xs text-destructive">
                        {formErrors.capacity}
                    </p>
                )}
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                    <Label htmlFor="is_active">Active</Label>
                    <p className="text-xs text-muted-foreground">
                        Inactive class streams cannot be assigned to students.
                    </p>
                </div>
                <Switch
                    id="is_active"
                    checked={data.is_active}
                    onCheckedChange={(v) => updateField("is_active", v)}
                    disabled={processing}
                />
            </div>
        </ScrollableFormDialog>
    );
}
