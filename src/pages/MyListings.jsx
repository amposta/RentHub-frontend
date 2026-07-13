import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function MyListings() {
  const { user, canListItems } = useAuth()

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-slate-900">My listings</h1>
            <p className="text-sm text-slate-500">Manage the items you currently have available for rent.</p>
          </div>
          <Link to="/list-item" className="rounded-3xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700">
            Add new listing
          </Link>
        </div>
      </div>
      {canListItems ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500">
          <p className="text-lg font-medium">No active listings yet.</p>
          <p className="mt-3">Once you create a listing, you’ll manage availability, pricing, and bookings here.</p>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500">
          <p className="text-lg font-medium">You’re not ready to list items yet.</p>
          <p className="mt-3">Complete owner onboarding to unlock payout setup and listing capabilities.</p>
          <Link to="/owner-onboarding" className="mt-6 inline-flex rounded-3xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-700">
            Complete onboarding
          </Link>
        </div>
      )}
    </div>
  )
}
