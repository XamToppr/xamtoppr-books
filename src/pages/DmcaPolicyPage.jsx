import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

const WEBSITE_URL = 'https://books.xamtoppr.com/';
const DMCA_EMAIL = 'xamtoppr@gmail.com';

export default function DmcaPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Helmet>
        <title>DMCA Policy | XamToppr</title>
        <meta
          name="description"
          content="Learn how to submit a copyright infringement notice or counter-notification to XamToppr."
        />
      </Helmet>

      <header className="border-b border-blue-950/10 bg-[#0c2356] px-4 py-3 text-white sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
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
        <article className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:rounded-3xl">
          <div className="border-b border-slate-200 bg-gradient-to-r from-blue-950 to-blue-900 px-5 py-7 text-white sm:px-10 sm:py-10">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-300">XamToppr</p>
            <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-4xl">DMCA Policy</h1>
            <p className="mt-3 text-sm text-blue-100">Last updated December 9, 2026</p>
          </div>

          <div className="space-y-8 px-5 py-7 text-sm leading-7 text-slate-700 sm:px-10 sm:py-10 sm:text-base">
            <section aria-labelledby="dmca-overview">
              <h2 id="dmca-overview" className="mb-3 text-xl font-extrabold text-blue-950 sm:text-2xl">Overview</h2>
              <p>
                XamToppr respects intellectual property rights and expects users and contributors to do the same.
                This policy applies to content available at{' '}
                <a className="font-semibold text-blue-800 underline underline-offset-2" href={WEBSITE_URL}>{WEBSITE_URL}</a>.
                The site may contain material provided by third parties or links to third-party websites. Those
                parties may control their own material and websites; a link does not mean XamToppr endorses them.
              </p>
              <p className="mt-3">
                If you believe material appearing on our website infringes a copyright you own or are authorized
                to represent, send a complete written notice to the email address below. Please identify the
                specific material and its exact location on our website so we can review the report.
              </p>
            </section>

            <section aria-labelledby="dmca-notice">
              <h2 id="dmca-notice" className="mb-3 text-xl font-extrabold text-blue-950 sm:text-2xl">
                Submit a Copyright Infringement / Takedown Notice
              </h2>
              <p>
                Email your notice to{' '}
                <a className="font-semibold text-blue-800 underline underline-offset-2" href={`mailto:${DMCA_EMAIL}`}>
                  {DMCA_EMAIL}
                </a>{' '}
                with the subject “DMCA Copyright Notice.” Include all of the following:
              </p>
              <ol className="mt-3 list-decimal space-y-2 pl-6 marker:font-bold marker:text-blue-900">
                <li>
                  A description identifying the copyrighted work you claim has been infringed. If multiple works
                  are involved, provide a representative list.
                </li>
                <li>
                  The exact URL or URLs on {WEBSITE_URL} where the material you are reporting appears. Please
                  provide the specific page or content URL, not only the website homepage.
                </li>
                <li>
                  Your contact details, including your full name, mailing address, telephone number, and email
                  address.
                </li>
                <li>
                  A statement that you have a good-faith belief that the disputed use is not authorized by the
                  copyright owner, its agent, or the law.
                </li>
                <li>
                  A statement that the information in your notice is accurate and, under penalty of perjury, that
                  you are the copyright owner or are authorized to act on the owner’s behalf.
                </li>
                <li>A physical or electronic signature of the copyright owner or the person authorized to act for them.</li>
              </ol>
              <p className="mt-3">
                We may ask for clarification if a notice is incomplete. After reviewing a sufficiently detailed
                notice, we may remove or restrict access to the identified material and take other appropriate
                action. We may forward relevant notice information to the person who provided the material where
                appropriate.
              </p>
            </section>

            <section aria-labelledby="dmca-counter-notice">
              <h2 id="dmca-counter-notice" className="mb-3 text-xl font-extrabold text-blue-950 sm:text-2xl">
                Counter-Notification
              </h2>
              <p>
                If you believe material was removed or disabled because of a mistake or misidentification, you may
                email a counter-notification to{' '}
                <a className="font-semibold text-blue-800 underline underline-offset-2" href={`mailto:${DMCA_EMAIL}`}>
                  {DMCA_EMAIL}
                </a>{' '}
                with the subject “DMCA Counter-Notification.” Include:
              </p>
              <ol className="mt-3 list-decimal space-y-2 pl-6 marker:font-bold marker:text-blue-900">
                <li>Identification of the material removed or disabled and the URL where it appeared before removal.</li>
                <li>Your full name, mailing address, telephone number, and email address.</li>
                <li>
                  A statement under penalty of perjury that you have a good-faith belief the material was removed
                  or disabled as a result of a mistake or misidentification.
                </li>
                <li>
                  A statement consenting to the jurisdiction of the U.S. Federal District Court for the district
                  where your address is located or, if you are outside the United States, a judicial district
                  where XamToppr may be found; and agreeing to accept service of process from the person who
                  submitted the original notice or their agent.
                </li>
                <li>Your physical or electronic signature.</li>
              </ol>
              <p className="mt-3">
                We will review a complete counter-notification and handle it in accordance with applicable law.
                Where required, we may forward it to the original reporting party and restore material according
                to the applicable statutory process if no qualifying court action is reported within the relevant
                period.
              </p>
            </section>

            <section aria-labelledby="dmca-repeat-infringers">
              <h2 id="dmca-repeat-infringers" className="mb-3 text-xl font-extrabold text-blue-950 sm:text-2xl">
                Repeat Infringers
              </h2>
              <p>
                XamToppr may, in appropriate circumstances and at its discretion, restrict or terminate access for
                users or contributors who repeatedly infringe copyright or are the subject of repeated valid
                infringement notices.
              </p>
            </section>

            <section aria-labelledby="dmca-disclaimer">
              <h2 id="dmca-disclaimer" className="mb-3 text-xl font-extrabold text-blue-950 sm:text-2xl">
                Important Information
              </h2>
              <p>
                This policy is provided for informational purposes only and is not formal legal advice. Submitting
                a false or misleading notice or counter-notification may have legal consequences. Consider
                consulting a qualified lawyer if you are unsure about your rights or obligations.
              </p>
            </section>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
