import { Form, Head } from "@inertiajs/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { login } from "@/routes";
import { email } from "@/routes/password";
import { useAppData } from "@/hooks/use-app-data";
import { portalLabel } from "@/lib/portal-label";

import InputError from "@/components/input-error";
import SectionHeading from "@/components/section-heading";
import TextLink from "@/components/text-link";

export default function ForgotPassword({ status }: { status?: string }) {
    const { currentModule } = useAppData();
    const label = portalLabel(currentModule);

    const pageTitle = "Reset password";
    const description = "Enter your username to reset your account password.";

    return (
        <>
            <Head title={pageTitle} />

            <SectionHeading
                title={pageTitle}
                description={description}
                align="center"
                size="sm"
            />

            {status && (
                <div className="mb-4 text-center text-sm font-medium text-green-600">
                    {status}
                </div>
            )}

            <div className="space-y-6">
                <Form {...email.form()}>
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="username">Username</Label>

                                <Input
                                    id="username"
                                    type="text"
                                    name="username"
                                    autoComplete="username"
                                    autoFocus
                                    required
                                    placeholder="Enter your username"
                                />

                                <InputError message={errors.username} />
                            </div>

                            <div className="my-6 flex items-center justify-start">
                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={processing}
                                    data-test="password-reset-link-button"
                                >
                                    {processing && <Spinner />}
                                    Send password reset instructions
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <div className="space-x-1 text-center text-sm text-muted-foreground">
                    <span>Or, return to</span>
                    <TextLink href={login()}>log in</TextLink>
                </div>
            </div>
        </>
    );
}

ForgotPassword.layout = {
    title: "Forgot password",
    description: "Enter your username to reset your password",
};
