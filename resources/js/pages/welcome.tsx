import { Head } from "@inertiajs/react";

import About from "@/components/partials/pages/about";
import Hero from "@/components/partials/pages/hero";
import Pricing from "@/components/partials/pages/pricing";
import SmsCenter from "@/components/partials/pages/sms-center";
import Stats from "@/components/partials/pages/stats";
import useAppData from "@/hooks/use-app-data";
import GuestLayout from "@/layouts/guest-layout";
import AboutPillars from "@/components/partials/pages/about-pillars";
import NoticeBoard from "@/components/partials/pages/notice-board";
import NewsSection from "@/components/partials/pages/news-section";
import ProgrammesSection from "@/components/partials/pages/programmes-section";
import StudentLifeSection, {
    type LifeMoment,
} from "@/components/partials/pages/student-life-section";
import VirtualTourSection from "@/components/partials/pages/virtual-tour-section";
import Section from "@/components/section";
import Announcements from "@/components/partials/pages/announcements";

import type { Programme } from "@/types/programme";
import type { SchoolImage } from "@/types/school-image";

interface WelcomePageProps {
    programmes?: Programme[];
    studentLifeImages?: SchoolImage[];
}

function toLifeMoments(images: SchoolImage[]): LifeMoment[] {
    const validImages = images.filter((image) => !!image.url);
    const middleIndex = Math.floor(validImages.length / 2);

    return validImages.map((image, index) => ({
        id: String(image.id),
        imageUrl: image.url as string,
        caption: image.caption ?? image.title ?? undefined,
        featured: index === middleIndex,
    }));
}

function WelcomePage({ programmes, studentLifeImages = [] }: WelcomePageProps) {
    const { platformName, isLandlord, tenant } = useAppData();

    const institutionType = tenant?.institution_type || "";
    const title = platformName ? `${platformName} — Welcome` : "Welcome";

    const isTertiary = ["college", "university"].includes(institutionType);

    // Map the backend images
    const lifeMoments = toLifeMoments(studentLifeImages);

    return (
        <>
            <Head title={title} />

            <Hero />
            <Announcements />

            <main className="flex-1">
                {isLandlord && (
                    <>
                        {/* <Stats /> */}
                        {/* <About /> */}
                        {/* <SmsCenter /> */}
                        {/* <Pricing demoUrl="/request-demo" /> */}
                    </>
                )}

                {isTertiary && (
                    <>
                        <Section
                            columns={1}
                            className="bg-muted/30 py-5 sm:py-6"
                            contentClassName="block"
                            useShell={true}
                        >
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
                                <div className="lg:col-span-8 flex flex-col">
                                    <AboutPillars />
                                </div>
                                <div className="lg:col-span-4 h-full">
                                    <NoticeBoard />
                                </div>
                            </div>
                        </Section>

                        <NewsSection
                            maxItems={4}
                            showSearch={false}
                            showFilters={false}
                            showViewAll
                        />

                        {programmes && programmes.length > 0 && (
                            <ProgrammesSection
                                maxItems={8}
                                columns={4}
                                programmes={programmes}
                            />
                        )}

                        {/* Only render if we actually have images */}
                        {lifeMoments.length > 0 && (
                            <StudentLifeSection items={lifeMoments} />
                        )}

                        <VirtualTourSection />
                    </>
                )}
            </main>
        </>
    );
}

WelcomePage.layout = (page: React.ReactNode) => (
    <GuestLayout>{page}</GuestLayout>
);

export default WelcomePage;
