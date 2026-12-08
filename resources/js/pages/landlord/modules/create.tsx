import { ModuleForm } from "@/components/forms/module/module-form";

export default function ModuleCreate() {
    return <ModuleForm mode="create" />;
}

ModuleCreate.layout = {
    breadcrumbs: [
        { title: "Modules", href: "/landlord/modules" },
        { title: "Create", href: "/landlord/modules/create" },
    ],
};
