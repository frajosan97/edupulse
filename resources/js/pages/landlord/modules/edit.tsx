import { ModuleForm } from "@/components/forms/module/module-form";
import type { Module } from "@/types/module";

interface Props {
    module: Module;
}

export default function ModuleEdit({ module }: Props) {
    return <ModuleForm mode="edit" module={module} />;
}

ModuleEdit.layout = (props: Props) => ({
    breadcrumbs: [
        { title: "Modules", href: "/landlord/modules" },
        {
            title: props.module?.name ?? "Module",
            href: `/landlord/modules/${props.module?.id ?? ""}/edit`,
        },
    ],
});
