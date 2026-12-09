import {
  Check,
  Clock3,
  Copyright,
  FileCheck2,
  Globe2,
  Mail,
  Scale,
  ShieldCheck
} from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

const WEBSITE_URL = 'https://books.xamtoppr.com/';
const DMCA_EMAIL = 'xamtoppr@gmail.com';
const NOTICE_ITEMS = [
  {
    title: 'Identify the copyrighted work',
    description: 'Describe the work you believe has been infringed. If your notice covers multiple works, include a representative list.'
  },
  {
    title: 'Give the exact location',
    description: `List each exact URL on ${WEBSITE_URL} where the material appears. A homepage link alone is not enough to locate it.`
  },
  {
    title: 'Provide your contact details',
    description: 'Include your full name, mailing address, telephone number, and email address.'
  },
  {
    title: 'State your good-faith belief',
    description: 'Confirm that you believe the disputed use is not authorized by the copyright owner, its agent, or the law.'
  },
  {
    title: 'Confirm accuracy and authority',
    description: 'State that the notice is accurate and, under penalty of perjury, that you own the copyright or are authorized to act for its owner.'
  },
  {
    title: 'Sign the notice',
    description: 'Include the physical or electronic signature of the copyright owner or authorized representative.'
  }
];

function SectionHeading({ id, icon: Icon, eyebrow, title, description }) {
  return (
    <div className="flex items-start gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-900 ring-1 ring-blue-100">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-amber-600">{eyebrow}</p>
        <h2 id={id} className="mt-1 text-xl font-black tracking-tight text-blue-950 sm:text-2xl">{title}</h2>
        {description && <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>}
      </div>
    </div>
  );
}

function PolicyBullet({ children }) {
  return (
    <li className="flex gap-3 text-sm leading-6 text-slate-600">
      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}

export default function DmcaPolicyPage() {
  const noticeHref = `mailto:${DMCA_EMAIL}?subject=${encodeURIComponent('DMCA Takedown Notice - [Content Title]')}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Helmet>
        <title>DMCA Copyright Policy | XamToppr</title>
        <meta
          name="description"
          content="Learn how to submit a copyright takedown notice or counter-notification to XamToppr."
        />
      </Helmet>

      <header className="border-b border-blue-950/10 bg-[#0c2356] px-4 py-3 text-white sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <Link to="/" aria-label="XamToppr home" className="inline-flex shrink-0 rounded-lg bg-white px-1.5 py-1">
            <img
              src="/xamtoppr-logo.png"
              alt="XamToppr - learning for earning"
              className="h-10 w-auto sm:h-12"
              width="139"
              height="75"
            />
          </Link>
          <Link to="/" className="rounded-lg border border-white/25 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/10 sm:px-4 sm:text-sm">
            Back to Books
          </Link>
        </div>
      </header>

      <main className="px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-6xl space-y-6">
          <section aria-labelledby="dmca-title" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c2356] via-[#153a8a] to-indigo-900 p-6 text-white shadow-xl sm:p-9">
            <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[32px] border-white/5" />
            <div className="pointer-events-none absolute bottom-0 right-1/3 h-40 w-40 rounded-full bg-amber-400/10 blur-3xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-200">
                <Copyright className="h-3.5 w-3.5" aria-hidden="true" />
                Copyright &amp; Legal Protection
              </span>
              <h1 id="dmca-title" className="mt-5 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">
                DMCA Copyright Policy
              </h1>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-blue-100 sm:text-base">
                XamToppr is committed to respecting intellectual property rights and addressing copyright
                concerns relating to educational content on{' '}
                <a className="font-bold text-white underline decoration-amber-300 underline-offset-4" href={WEBSITE_URL}>
                  books.xamtoppr.com
                </a>.
              </p>

              <div className="mt-7 grid gap-3 border-t border-white/15 pt-5 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5">
                  <Globe2 className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-blue-200">Platform</p>
                    <p className="mt-0.5 truncate text-sm font-bold text-white">books.xamtoppr.com</p>
                  </div>
                </div>
                <a href={`mailto:${DMCA_EMAIL}`} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 transition hover:bg-white/10">
                  <Mail className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-blue-200">Copyright contact</p>
                    <p className="mt-0.5 break-all text-sm font-bold text-white">{DMCA_EMAIL}</p>
                  </div>
                </a>
              </div>
              <p className="mt-4 text-xs font-medium text-blue-200">Last updated December 9, 2026</p>
            </div>
          </section>

          <section aria-labelledby="overview-title" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <SectionHeading
              id="overview-title"
              icon={ShieldCheck}
              eyebrow="Our commitment"
              title="Overview & Third-Party Content"
              description="We respect creators and aim to respond to clear, complete copyright reports."
            />
            <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 text-sm leading-7 text-slate-600 md:grid-cols-2">
              <p>
                XamToppr expects users and contributors to respect intellectual property rights. Our education
                storefront may include study materials, course information, and links or content supplied by
                third parties.
              </p>
              <p>
                Third-party websites and materials may be controlled by their respective providers. A link does
                not imply endorsement, and this policy describes how to report material located on{' '}
                <a className="font-semibold text-blue-800 underline underline-offset-2" href={WEBSITE_URL}>
                  {WEBSITE_URL}
                </a>.
              </p>
            </div>
          </section>

          <section aria-labelledby="notice-title" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <SectionHeading
              id="notice-title"
              icon={FileCheck2}
              eyebrow="Copyright takedown"
              title="DMCA Takedown Notice Checklist"
              description="Email a written notice to xamtoppr@gmail.com. Include each item below so we can identify and review the report."
            />
            <ol className="mt-6 grid gap-3 sm:grid-cols-2">
              {NOTICE_ITEMS.map((item, index) => (
                <li key={item.title} className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-950 text-sm font-black text-white shadow-sm">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-blue-950">{item.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{item.description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
              Incomplete notices may require clarification. After reviewing a sufficiently detailed notice, we
              may remove or restrict access to the identified material and take other appropriate action.
            </p>
          </section>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section aria-labelledby="counter-title" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <SectionHeading
                id="counter-title"
                icon={Scale}
                eyebrow="If content was removed"
                title="Counter-Notification Process"
                description="If you believe material was removed or disabled by mistake or misidentification, send a counter-notification to xamtoppr@gmail.com."
              />
              <ul className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                <PolicyBullet>Identify the material and its URL before it was removed.</PolicyBullet>
                <PolicyBullet>Provide your full name, mailing address, telephone number, and email address.</PolicyBullet>
                <PolicyBullet>State under penalty of perjury that you have a good-faith belief removal resulted from a mistake or misidentification.</PolicyBullet>
                <PolicyBullet>
                  Consent to the jurisdiction of the U.S. Federal District Court for the district where your
                  address is located—or, if outside the United States, a judicial district where XamToppr may
                  be found—and agree to accept service from the original reporting party or their agent.
                </PolicyBullet>
                <PolicyBullet>Include your physical or electronic signature.</PolicyBullet>
              </ul>
              <p className="mt-4 text-xs leading-5 text-slate-500">
                Complete counter-notifications are reviewed and handled under applicable law. Where required,
                material may be restored under the statutory process if no qualifying court action is reported
                within the relevant period.
              </p>
            </section>

            <section aria-labelledby="repeat-title" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <SectionHeading
                id="repeat-title"
                icon={ShieldCheck}
                eyebrow="Account integrity"
                title="Repeat Infringer Policy"
                description="We may take appropriate action when a user or contributor repeatedly infringes copyright."
              />
              <ul className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                <PolicyBullet>Review repeated valid copyright reports and relevant account history.</PolicyBullet>
                <PolicyBullet>Restrict or remove access to material where appropriate.</PolicyBullet>
                <PolicyBullet>In appropriate circumstances, suspend or terminate access for repeat infringers.</PolicyBullet>
                <PolicyBullet>Consider each matter in context and act at our discretion, consistent with applicable law.</PolicyBullet>
              </ul>
            </section>
          </div>

          <section aria-labelledby="contact-title" className="relative overflow-hidden rounded-3xl border border-blue-900 bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-900 p-5 text-white shadow-xl sm:p-8">
            <div className="pointer-events-none absolute -bottom-16 -right-12 h-56 w-56 rounded-full bg-amber-400/10 blur-2xl" />
            <div className="relative grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-amber-300">Submit a report</p>
                <h2 id="contact-title" className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
                  Contact XamToppr about copyright
                </h2>
                <p className="mt-3 text-sm leading-6 text-blue-100">
                  Recommended subject:{' '}
                  <span className="font-bold text-white">DMCA Takedown Notice - [Content Title]</span>
                </p>
                <div className="mt-4 flex items-start gap-2 text-sm leading-6 text-blue-100">
                  <Clock3 className="mt-1 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <p>
                    Typical initial review window: allow 5–10 business days for a complete notice. This is an
                    estimate; timing may vary, and incomplete notices can take longer.
                  </p>
                </div>
              </div>
              <a
                href={noticeHref}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:bg-amber-300 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-blue-900"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                Email {DMCA_EMAIL}
              </a>
            </div>
            <p className="relative mt-6 border-t border-white/15 pt-4 text-xs leading-5 text-blue-200">
              This policy is informational only and is not formal legal advice. False or misleading notices may
              have legal consequences; consider consulting a qualified lawyer if you are unsure about your rights.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
