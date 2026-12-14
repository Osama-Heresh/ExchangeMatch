import { ArrowLeft } from 'lucide-react';
import { AppView } from '../types/exchange';

interface LegalDocsViewProps {
  docType: 'terms' | 'privacy';
  onNavigate: (view: AppView) => void;
}

export function LegalDocsView({ docType, onNavigate }: LegalDocsViewProps) {
  const isTerms = docType === 'terms';

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-6">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to ExchangeMatch</span>
        </button>

        <div className="border-b border-slate-200 pb-4">
          <p className="text-xs font-semibold text-emerald-700">ExchangeMatch™ Governance</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 mt-1">
            {isTerms ? 'Terms of Service' : 'Privacy & Data Protection Policy'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">Effective Version: 2026-12</p>
        </div>

        {isTerms ? (
          <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
            <p>
              ExchangeMatch™ provides exchange intelligence, deterministic compatibility scoring, cost and timeline estimation models, and AI-assisted research summaries strictly for informational and internal planning purposes.
            </p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              1. No Financial, Legal, or Listing Guarantees
            </h2>
            <p>
              ExchangeMatch™ does not guarantee listing acceptance, timeline SLAs, fee waivers, or regulatory clearance on any centralized exchange, decentralized protocol, or NFT marketplace. Undisclosed fees, processing durations, and licensing statuses are marked explicitly as &ldquo;Not verified&rdquo; or &ldquo;Not publicly disclosed&rdquo;.
            </p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              2. Multi-Tenant Organization Responsibilities
            </h2>
            <p>
              Organization Owners and Administrators are responsible for managing workspace memberships, assigning accurate roles (Owner, Admin, Analyst, Member, Viewer), and maintaining confidentiality of uploaded project documents.
            </p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              3. Epistemic Verification Integrity
            </h2>
            <p>
              Users may not misrepresent unverified or user-submitted notes as Verified Official ExchangeMatch intelligence. Platform-wide verification statuses may only be issued by authorized ExchangeMatch verification reviewers with documented primary-source provenance.
            </p>
          </div>
        ) : (
          <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
            <p>
              ExchangeMatch™ isolates customer project assessments, strategy reports, and uploaded documents within each organization&rsquo;s dedicated multi-tenant workspace in Cloud Firestore and private Firebase Storage.
            </p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              1. Data Collected &amp; Purpose
            </h2>
            <p>
              When you register a cloud account, ExchangeMatch stores your account profile (name, email, verification state, role title, organization memberships) and workspace project artifacts so your team can collaborate across devices.
            </p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              2. Private Document Storage
            </h2>
            <p>
              Uploaded project files are stored in private tenant-scoped paths and served only after verifying authenticated organization membership. Uploaded files are never exposed via public URLs.
            </p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              3. Export &amp; Account Deletion Rights
            </h2>
            <p>
              You can export your profile and organization project data in JSON format at any time from Account Settings, or delete your account once sole organization ownership obligations have been transferred or closed.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
