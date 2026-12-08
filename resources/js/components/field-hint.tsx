export default function FieldHint({ children }: { children: React.ReactNode }) {
    return (
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {children}
        </p>
    );
}
