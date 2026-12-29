import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, GraduationCap } from 'lucide-react';
import { api } from '../../api.js';

const products = [
  [GraduationCap, 'Student loans', 'Help with education costs for eligible students.'],
  [Briefcase, 'Business loans', 'Financing for eligible businesses to run and grow.'],
];
const steps = [
  ['Create your account', 'Confirm your email address.'],
  ['Apply', 'Fill in the form and upload your ID.'],
  ['We review', 'Our team checks your details and decides.'],
  ['Accept and repay', 'Read your terms first, then track every payment online.'],
];
const faqs = [
  [
    'Who can apply?',
    'Applicants must be at least 18 and meet the checks for the loan they choose.',
  ],
  [
    'What documents do I need?',
    'A valid ID. We may also ask for proof of study, business records or income.',
  ],
  ['Is approval guaranteed?', 'No. Every application is assessed, and some are declined.'],
  ['How do I repay?', 'Online through Paystack, from your My loans page.'],
  ['What if I cannot pay on time?', 'Contact us early. Your agreement sets out what happens.'],
];

export default function Home({ user }) {
  const [lending, setLending] = useState(false);
  useEffect(() => {
    api.config().then(
      (c) => setLending(c.lending),
      () => setLending(false),
    );
  }, []);
  const to = user ? '/applications' : '/register';

  return (
    <>
      <section className="hero-glow text-ink">
        <div className="mx-auto max-w-6xl px-4 py-4 md:px-5 md:py-20">
          <div className="glass-dark rounded-3xl p-6 md:p-14">
            <h1 className="max-w-3xl text-3xl font-extrabold md:text-6xl">
              Financial support for your next big step.
            </h1>
            <p className="mt-5 max-w-xl text-xl text-muted">
              Student and business loans in Ghana, applied for and managed online.
              {!lending && ' Applications are not open yet.'}
            </p>
            {lending && (
              <Link
                to={to}
                className="mt-8 inline-block rounded-md bg-on-brand dark:bg-brand dark:text-on-brand px-7 py-3 text-lg font-semibold text-brand"
              >
                Apply now
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-6xl snap-x snap-mandatory gap-4 overflow-x-auto px-4 py-6 md:grid md:grid-cols-2 md:px-5 md:py-16">
        {products.map(([Icon, title, text]) => (
          <article
            key={title}
            className="w-[78%] shrink-0 snap-start rounded-3xl glass p-6 md:w-auto md:p-8"
          >
            <Icon size={36} className="text-accent" aria-hidden="true" />
            <h2 className="mt-4 text-2xl font-extrabold text-accent">{title}</h2>
            <p className="mt-2 text-lg text-muted">{text}</p>
          </article>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16">
        <h2 className="text-3xl font-extrabold text-accent">How it works</h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, text], i) => (
            <li key={title} className="border-t-4 border-brand pt-4">
              <h3 className="text-xl font-semibold">
                {i + 1}. {title}
              </h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-20">
        <h2 className="text-3xl font-extrabold text-accent">Common questions</h2>
        {faqs.map(([q, a]) => (
          <details key={q} className="border-b border-line py-4">
            <summary className="cursor-pointer text-lg font-semibold">{q}</summary>
            <p className="mt-2 text-muted">{a}</p>
          </details>
        ))}
      </section>
    </>
  );
}
