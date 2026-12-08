import { motion } from "framer-motion";
import { Camera } from "lucide-react";

import Section from "@/components/section";
import useAppData from "@/hooks/use-app-data";

export interface LifeMoment {
    id: string;
    imageUrl: string;
    caption?: string;
    featured?: boolean;
}

const itemMotion = {
    hidden: { opacity: 0, scale: 0.95 },
    show: {
        opacity: 1,
        scale: 1,
        transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
    },
};

function typeLabel(type?: string | null): string {
    if (!type) return "Campus";
    const t = type.toLowerCase();
    if (t.includes("university")) return "University";
    if (t.includes("college")) return "College";
    if (t.includes("polytechnic")) return "Polytechnic";
    if (t.includes("institute")) return "Institute";
    if (t.includes("school")) return "School";
    return "Campus";
}

function defaultHeading(type?: string | null, name?: string | null): string {
    const label = typeLabel(type);
    return name ? `Life at ${name}` : `Life at the ${label}`;
}

function defaultSubheading(type?: string | null, name?: string | null): string {
    const who = name ?? "our community";
    const t = (type ?? "").toLowerCase();

    if (t.includes("university")) {
        return `From graduation ceremonies to cultural festivals, explore the moments that define life at ${who}.`;
    }
    if (t.includes("college")) {
        return `A glimpse into everyday life at ${who} — classrooms, clubs, events, and the people who make it feel like home.`;
    }
    if (t.includes("polytechnic")) {
        return `Workshops, showcases, and student life at ${who} — see what happens beyond the lab.`;
    }
    if (t.includes("school")) {
        return `Everyday moments at ${who} — assemblies, sports, celebrations, and the friendships built along the way.`;
    }
    return `From ceremonies to cultural festivals, explore the moments that define ${who}.`;
}

interface StudentLifeSectionProps {
    items: LifeMoment[];
    heading?: string;
    subheading?: string;
    viewAllUrl?: string;
}

export default function StudentLifeSection({
    items,
    heading,
    subheading,
    viewAllUrl = "/student-life",
}: StudentLifeSectionProps) {
    const { tenant } = useAppData();

    const label = typeLabel(tenant?.institution_type);

    const resolvedHeading =
        heading ?? defaultHeading(tenant?.institution_type, tenant?.name);

    const resolvedSubheading =
        subheading ?? defaultSubheading(tenant?.institution_type, tenant?.name);

    if (!items || items.length === 0) return null;

    return (
        <Section
            icon={Camera}
            eyebrow={`${label} Life`}
            title={resolvedHeading}
            description={resolvedSubheading}
            actionLabel="Explore Life Here"
            actionHref={viewAllUrl}
            columns={1}
            margin="mb-8"
            className="bg-background py-5 sm:py-6"
            contentClassName="block"
            useShell
        >
            <motion.div
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-80px" }}
                variants={{
                    hidden: {},
                    show: { transition: { staggerChildren: 0.1 } },
                }}
                className="grid grid-cols-2 auto-rows-[minmax(0,1fr)] gap-2 sm:grid-cols-3 lg:grid-cols-6 lg:gap-0 [grid-auto-flow:dense]"
            >
                {items.map((moment) => (
                    <motion.figure
                        key={moment.id}
                        variants={itemMotion}
                        className={`group relative overflow-hidden aspect-square ${
                            moment.featured
                                ? "col-span-2 row-span-2 sm:col-span-2 sm:row-span-2 lg:col-span-2 lg:row-span-2 lg:col-start-3 lg:row-start-1"
                                : ""
                        }`}
                    >
                        <img
                            src={moment.imageUrl}
                            alt={moment.caption || "Student life moment"}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />

                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

                        {moment.caption && (
                            <figcaption className="absolute bottom-0 left-0 right-0 translate-y-4 p-4 text-sm font-semibold text-white opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 sm:p-5">
                                {moment.caption}
                            </figcaption>
                        )}
                    </motion.figure>
                ))}
            </motion.div>
        </Section>
    );
}
