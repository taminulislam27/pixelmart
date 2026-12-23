export default function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-[var(--radius-card)] border border-line bg-card p-7 shadow-[var(--shadow-card)]">
        <h1 className="section-title !text-3xl">{title}</h1>
        <p className="section-sub mt-2 text-sm">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}
