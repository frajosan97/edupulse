import { Head, Link } from "@inertiajs/react";
import { UserCog, X } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StudentForm } from "@/components/forms/student/student-form";
import { Button } from "@/components/ui/button";

import {
    index as studentsIndex,
    update as studentsUpdate,
} from "@/routes/students";
import type { Student, StudentFormOptions } from "@/types/student";

interface Props {
    student: Student;
    options: StudentFormOptions;
}

export default function StudentEdit({ student, options }: Props) {
    if (!student || typeof student.id !== "number") {
        return (
            <div className="p-6 text-sm text-destructive">
                Student could not be loaded.
            </div>
        );
    }

    return (
        <>
            <Head title={`Edit ${student.name}`} />

            <div className="w-full space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Edit student"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <UserCog className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Update identity, status, or enrolment details.
                            Passwords are system-managed.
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
                    mode="edit"
                    student={student}
                    options={options}
                    submitUrl={studentsUpdate(student.id).url}
                    cancelUrl={studentsIndex().url}
                    method="put"
                />
            </div>
        </>
    );
}

StudentEdit.layout = (props: Props) => ({
    breadcrumbs: [
        { title: "Students", href: studentsIndex().url },
        {
            title: props.student?.name ?? "Student",
            href: `/students/${props.student?.id ?? ""}`,
        },
        { title: "Edit", href: "#" },
    ],
});
