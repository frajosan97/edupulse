import { Form, Head } from "@inertiajs/react";
import SectionHeading from "@/components/section-heading";
import TextLink from "@/components/text-link";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { logout } from "@/routes";
import { send } from "@/routes/verification";

const PAGE_TITLE = "Email verification";
const PAGE_DESCRIPTION =
    "Please verify your email address by clicking on the link we just emailed to you.";

export default function VerifyEmail({ status }: { status?: string }) {
    return (
        <>
            <Head title={PAGE_TITLE} />

            <SectionHeading
                title={PAGE_TITLE}
                description={PAGE_DESCRIPTION}
                align="center"
                size="sm"
            />

            {status === "verification-link-sent" && (
                <div className="mb-4 text-center text-sm font-medium text-green-600">
                    A new verification link has been sent to the email address
                    you provided during registration.
                </div>
            )}

            <Form {...send.form()} className="space-y-6 text-center">
                {({ processing }) => (
                    <>
                        <Button disabled={processing} variant="secondary">
                            {processing && <Spinner />}
                            Resend verification email
                        </Button>

                        <TextLink
                            href={logout()}
                            className="mx-auto block text-sm"
                        >
                            Log out
                        </TextLink>
                    </>
                )}
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
};
