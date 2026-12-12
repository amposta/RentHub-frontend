import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyRentals, updateBookingStatus } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatPHP } from '../utils/currency'

function formatDate(value) {
  if (!value) return '—'
  return new Date(`${value}T00:00:00`).toLocaleDateString()
}

function getBookingStatusLabel(status) {
  if (status === 'confirmed') return 'Simulated Payment Pending Handover'
  if (status === 'active') return 'Handover Confirmed (Simulated Payment)'
  if (status === 'disputed') return 'Disputed — Admin Review'
  return status
}

function BookingCard({ booking, role, onStatusChange, acting }) {
  const otherPerson = role === 'renter' ? booking.owner : booking.renter
  const item = booking.item

  return (
    <article className="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row">
      {item?.main_image ? (
        <img src={item.main_image} alt={item.title} className="h-40 w-full rounded-2xl object-cover sm:w-48" />
      ) : (
        <div className="flex h-40 w-full items-center justify-center rounded-2xl bg-slate-100 text-sm text-slate-500 sm:w-48">
          No image
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{item?.title || 'Rental item'}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {role === 'renter' ? 'Owner' : 'Renter'}: {otherPerson?.first_name || otherPerson?.username || otherPerson?.email || 'Unknown'}
            </p>
          </div>
          <span className="rounded-full bg-orange-50 px-3 py-1 text-sm font-semibold text-orange-700">
            {getBookingStatusLabel(booking.status)}
          </span>
        </div>
        <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-5">
          <p>From <span className="font-medium text-slate-900">{formatDate(booking.start_date)}</span></p>
          <p>To <span className="font-medium text-slate-900">{formatDate(booking.end_date)}</span></p>
          <p>Total <span className="font-semibold text-slate-900">{formatPHP(booking.total_price)}</span></p>
          <p>Handover <span className="font-medium text-slate-900">{booking.handover_method_display || booking.handover_method || 'Not specified'}</span></p>
        </div>
        {((role === 'owner' && booking.status === 'pending')
          || (role === 'renter' && booking.status === 'confirmed')
          || (role === 'owner' && booking.status === 'active')) && (
          <div className="mt-5 flex flex-wrap gap-3">
            {role === 'owner' && booking.status === 'pending' && (
              <>
                <button
                  type="button"
                  onClick={() => onStatusChange(booking.id, 'confirmed')}
                  disabled={acting}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {acting ? 'Updating...' : 'Approve'}
                </button>
                <button
                  type="button"
                  onClick={() => onStatusChange(booking.id, 'rejected')}
                  disabled={acting}
                  className="rounded-xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Reject
                </button>
              </>
            )}
            {role === 'renter' && booking.status === 'confirmed' && (
              <>
                <button
                  type="button"
                  onClick={() => onStatusChange(booking.id, 'active')}
                  disabled={acting}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {acting ? 'Updating...' : 'Confirm Item Received'}
                </button>
                <button
                  type="button"
                  onClick={() => onStatusChange(booking.id, 'disputed')}
                  disabled={acting}
                  className="rounded-xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Report Not Delivered
                </button>
              </>
            )}
            {role === 'owner' && booking.status === 'active' && (
              <button
                type="button"
                onClick={() => onStatusChange(booking.id, 'completed')}
                disabled={acting}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {acting ? 'Updating...' : 'Mark Returned (Complete)'}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

export default function MyRentals() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState([])
  const [activeTab, setActiveTab] = useState('rented')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')
  const [actingBookingId, setActingBookingId] = useState(null)

  useEffect(() => {
    let active = true
    async function loadBookings() {
      try {
        setLoading(true)
        setError('')
        const data = await getMyRentals()
        if (active) setBookings(Array.isArray(data) ? data : data.results || [])
      } catch (loadError) {
        if (active) setError(loadError.message || 'Unable to load your bookings.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadBookings()
    return () => { active = false }
  }, [])

  async function handleStatusChange(bookingId, status) {
    setActingBookingId(bookingId)
    setActionError('')
    setActionSuccess('')
    try {
      const updatedBooking = await updateBookingStatus(bookingId, status)
      setBookings((current) => current.map((booking) => (
        booking.id === updatedBooking.id ? updatedBooking : booking
      )))
      const successMessages = {
        confirmed: 'Rental request approved.',
        rejected: 'Rental request rejected.',
        active: 'Item receipt confirmed. The rental is now active.',
        disputed: 'Non-delivery report submitted for admin review.',
        completed: 'Rental marked as returned and completed.',
      }
      setActionSuccess(successMessages[status] || 'Booking updated.')
    } catch (actionFailure) {
      setActionError(actionFailure.message || 'Unable to update this rental request.')
    } finally {
      setActingBookingId(null)
    }
  }

  const { rentedBookings, ownerBookings } = useMemo(() => ({
    rentedBookings: bookings.filter((booking) => booking.renter?.id === user?.id),
    ownerBookings: bookings.filter((booking) => booking.owner?.id === user?.id),
  }), [bookings, user?.id])
  const visibleBookings = activeTab === 'rented' ? rentedBookings : ownerBookings

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-slate-900">My rentals</h1>
            <p className="text-sm text-slate-500">Track your active bookings, upcoming pickups, and recent history.</p>
          </div>
          <Link to="/list-item" className="rounded-3xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700">
            List a new item
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-3" role="tablist" aria-label="Booking type">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'rented'}
          onClick={() => setActiveTab('rented')}
          className={`rounded-full px-5 py-3 text-sm font-semibold ${activeTab === 'rented' ? 'bg-orange-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'}`}
        >
          Items I rented ({rentedBookings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'incoming'}
          onClick={() => setActiveTab('incoming')}
          className={`rounded-full px-5 py-3 text-sm font-semibold ${activeTab === 'incoming' ? 'bg-orange-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'}`}
        >
          Incoming requests ({ownerBookings.length})
        </button>
      </div>

      {actionError && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {actionSuccess}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500">Loading bookings...</div>
      ) : error ? (
        <div role="alert" className="rounded-3xl border border-red-200 bg-red-50 p-8 text-red-700">{error}</div>
      ) : visibleBookings.length ? (
        <div className="space-y-4">
          {visibleBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              role={activeTab === 'rented' ? 'renter' : 'owner'}
              onStatusChange={handleStatusChange}
              acting={actingBookingId === booking.id}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-slate-500">
          <p className="text-lg font-medium">
            {activeTab === 'rented' ? 'You have not requested any rentals yet.' : 'You have no incoming rental requests.'}
          </p>
          <p className="mt-3">
            {activeTab === 'rented' ? 'Browse the marketplace to find something to rent.' : 'Requests for your listings will appear here.'}
          </p>
          {activeTab === 'rented' && (
            <Link to="/explore" className="mt-6 inline-flex rounded-2xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700">
              Browse rentals
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
