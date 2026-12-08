import { Head } from "@inertiajs/react";

import useAppData from "@/hooks/use-app-data";
import GuestLayout from "@/layouts/guest-layout";
import Contact from "@/components/partials/pages/contact";
import PageHero from "@/components/page-hero";

function ContactsPage() {
    const { platformName } = useAppData();

    const title = platformName ? `${platformName} — Contact Us` : "Contact Us";

    return (
        <>
            <Head title={title} />

            <PageHero
                title="Contact Us"
                description="Have any questions? We're here to help."
            />

            <Contact />
        </>
    );
}

ContactsPage.layout = (page: React.ReactNode) => (
    <GuestLayout>{page}</GuestLayout>
);

export default ContactsPage;
