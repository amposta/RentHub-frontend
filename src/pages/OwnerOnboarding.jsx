import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function OwnerOnboarding() {
  const { user, canListItems } = useAuth()

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-slate-900">Owner onboarding</h1>
            <p className="text-sm text-slate-500">Complete payout setup so you can receive rental earnings.</p>
          </div>
          <Link to="/settings" className="rounded-3xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700">
            Account settings
          </Link>
        </div>
      </div>
      {canListItems ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500">
          <p className="text-lg font-medium">You are already connected for payouts.</p>
          <p className="mt-3">Your account is ready to collect earnings from listings.</p>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500">
          <p className="text-lg font-medium">Connect your payout account</p>
          <p className="mt-3">We use Stripe Connect to process payments and transfer earnings.</p>
          <Link to="/settings" className="mt-6 inline-flex rounded-3xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-700">
            Start payout setup
          </Link>
        </div>
      )}
    </div>
  )
}
