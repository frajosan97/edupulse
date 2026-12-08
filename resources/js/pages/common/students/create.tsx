import { Head, Link } from "@inertiajs/react";
import { UserPlus, X } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StudentForm } from "@/components/forms/student/student-form";
import { Button } from "@/components/ui/button";

import {
    index as studentsIndex,
    store as studentsStore,
} from "@/routes/students";
import type { StudentFormOptions } from "@/types/student";

interface Props {
    options: StudentFormOptions;
}

export default function StudentCreate({ options }: Props) {
    const isSchool = options.is_school_level;

    return (
        <>
            <Head title="Add student" />

            <div className="w-full space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Add student"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <UserPlus className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            {isSchool
                                ? "Enrol a new student with a class (and optional stream) for the current academic year."
                                : "Enrol a new student into a programme with an optional course."}
                        </p>
                    }
                    actions={
                        <Button variant="secondary" asChild>
                            <Link href={studentsIndex().url}>
                                <X className="mr-2 h-4 w-4" />
                                Cancel
                            </Link>
                        </Button>
                    }
                />

                <StudentForm
                    mode="create"
                    options={options}
                    submitUrl={studentsStore().url}
                    cancelUrl={studentsIndex().url}
                    method="post"
                />
            </div>
        </>
    );
}

StudentCreate.layout = {
    breadcrumbs: [
        { title: "Students", href: "/students" },
        { title: "Add", href: "/students/create" },
    ],
};
