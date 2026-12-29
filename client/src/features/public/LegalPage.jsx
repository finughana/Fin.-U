export default function LegalPage({ title, sections }) {
  return (
    <article className="mx-auto max-w-2xl px-5 py-14">
      <h1 className="text-4xl font-extrabold text-accent">{title}</h1>
      <p className="mt-3 text-muted">Draft for legal review. Last updated 29 December 2026.</p>
      {sections.map(([heading, text]) => (
        <section key={heading} className="mt-8">
          <h2 className="text-xl font-semibold text-accent">{heading}</h2>
          <p className="mt-2 text-lg leading-relaxed">{text}</p>
        </section>
      ))}
    </article>
  );
}
