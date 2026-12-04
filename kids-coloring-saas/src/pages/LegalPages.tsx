import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, RefreshCw, ShieldCheck } from 'lucide-react';

const LegalShell: React.FC<{
  title: string;
  updatedAt: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, updatedAt, icon, children }) => (
  <div className="mx-auto max-w-3xl px-4 py-12">
    <div className="rounded-[2rem] bg-white p-8 shadow-sm md:p-12">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
          {icon}
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-900 md:text-3xl">{title}</h1>
          <p className="text-xs font-bold text-slate-400">Last updated: {updatedAt}</p>
        </div>
      </div>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">{children}</div>

      <div className="mt-10 flex flex-wrap gap-4 border-t border-slate-100 pt-6 text-xs font-bold text-purple-600">
        <Link to="/terms" className="hover:underline">Terms of Service</Link>
        <span>•</span>
        <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
        <span>•</span>
        <Link to="/refund-policy" className="hover:underline">Refund Policy</Link>
        <span>•</span>
        <Link to="/pricing" className="hover:underline">Pricing</Link>
      </div>
    </div>
  </div>
);

export const TermsPage: React.FC = () => (
  <LegalShell
    title="Terms of Service"
    updatedAt="December 4, 2026"
    icon={<FileText className="h-6 w-6" />}
  >
    <section>
      <h2 className="text-base font-extrabold text-slate-900">1. Overview & Digital Service</h2>
      <p className="mt-1">
        Color Joy ("we", "our", "us") provides an interactive digital coloring studio and downloadable
        printable coloring book platform designed for children ages 3–8 and managed by parents or legal
        guardians. By creating a Parent Account or subscribing, you agree to these Terms of Service.
      </p>
    </section>

    <section>
      <h2 className="text-base font-extrabold text-slate-900">2. Parent Accounts & Eligibility</h2>
      <p className="mt-1">
        Only adults aged 18 or older (parents or legal guardians) may register for an account or purchase
        a subscription. Children use the coloring studio under parental supervision via Kid Mode.
      </p>
    </section>

    <section>
      <h2 className="text-base font-extrabold text-slate-900">3. Subscriptions & Merchant of Record</h2>
      <p className="mt-1">
        We offer Monthly ($5.99/month) and Yearly ($39.99/year) family memberships. Our order process is
        conducted by our online reseller and Merchant of Record, <strong>Paddle.com</strong>, which handles
        customer service inquiries, tax compliance, and billing. Subscriptions automatically renew unless
        canceled before the renewal date.
      </p>
    </section>

    <section>
      <h2 className="text-base font-extrabold text-slate-900">4. Personal & Family License</h2>
      <p className="mt-1">
        Active subscribers receive a non-exclusive, non-transferable personal license to color pages
        digitally and print coloring pages for home or personal family use. Commercial redistribution or
        resale of our artwork files is prohibited.
      </p>
    </section>

    <section>
      <h2 className="text-base font-extrabold text-slate-900">5. Contact Information</h2>
      <p className="mt-1">
        For support or billing questions, contact us at <strong>support@colorjoy.app</strong>.
      </p>
    </section>
  </LegalShell>
);

export const PrivacyPolicyPage: React.FC = () => (
  <LegalShell
    title="Privacy Policy (COPPA & GDPR-K)"
    updatedAt="December 4, 2026"
    icon={<ShieldCheck className="h-6 w-6" />}
  >
    <section>
      <h2 className="text-base font-extrabold text-slate-900">1. Zero Child Data Collection</h2>
      <p className="mt-1">
        Color Joy is built from the ground up to comply with COPPA and GDPR-K. We do <strong>not</strong>{' '}
        collect names, ages, photos, locations, or personal identifiers from children. Kids never create
        accounts or enter login credentials.
      </p>
    </section>

    <section>
      <h2 className="text-base font-extrabold text-slate-900">2. Parent Account Information</h2>
      <p className="mt-1">
        When a parent signs up using email/password or Google Sign-In, we store only the parent&apos;s
        email address, encrypted authentication tokens, and subscription status. Kid Mode PIN codes are
        hashed locally on your device using SHA-256 and are never transmitted in plain text.
      </p>
    </section>

    <section>
      <h2 className="text-base font-extrabold text-slate-900">3. Zero Ads & Third-Party Trackers</h2>
      <p className="mt-1">
        Color Joy contains zero third-party behavioral advertising SDKs, analytics trackers, or external
        links inside Kid Mode. Payment processing is handled securely by Paddle.com; we never store
        credit card numbers on our servers.
      </p>
    </section>

    <section>
      <h2 className="text-base font-extrabold text-slate-900">4. Data Deletion Requests</h2>
      <p className="mt-1">
        Parents may request full deletion of their account and saved artwork snapshots at any time by
        emailing <strong>support@colorjoy.app</strong>.
      </p>
    </section>
  </LegalShell>
);

export const RefundPolicyPage: React.FC = () => (
  <LegalShell
    title="Refund & Cancellation Policy"
    updatedAt="December 4, 2026"
    icon={<RefreshCw className="h-6 w-6" />}
  >
    <section>
      <h2 className="text-base font-extrabold text-slate-900">1. Cancel Anytime in 2 Clicks</h2>
      <p className="mt-1">
        You can cancel your Monthly or Yearly subscription at any time directly from the{' '}
        <Link to="/pricing" className="font-bold text-purple-600 underline">
          Pricing / Manage Subscription
        </Link>{' '}
        page or via your Paddle receipt link. After cancellation, you retain full access until the end of
        your current billing period with no further charges.
      </p>
    </section>

    <section>
      <h2 className="text-base font-extrabold text-slate-900">2. 14-Day Money-Back Guarantee</h2>
      <p className="mt-1">
        If you are unsatisfied with Color Joy for any reason within <strong>14 days</strong> of your
        initial subscription purchase, we offer a full 100% refund—no questions asked.
      </p>
    </section>

    <section>
      <h2 className="text-base font-extrabold text-slate-900">3. How to Request a Refund</h2>
      <p className="mt-1">
        To request a refund within the 14-day window, email <strong>support@colorjoy.app</strong> with
        your Paddle order number or the email address used during checkout, or use Paddle&apos;s buyer
        support portal. Refunds are processed back to your original payment method within 3–5 business
        days.
      </p>
    </section>
  </LegalShell>
);