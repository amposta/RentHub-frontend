import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { createBooking, getItem } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatPHP } from '../utils/currency'

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getDayAfterDate(dateString) {
  if (!dateString) return getLocalDateString()
  const date = new Date(`${dateString}T00:00:00`)
  date.setDate(date.getDate() + 1)
  return getLocalDateString(date)
}

function getInclusiveDays(startDate, endDate) {
  if (!startDate || !endDate) return 0
  const [startYear, startMonth, startDay] = startDate.split('-').map(Number)
  const [endYear, endMonth, endDay] = endDate.split('-').map(Number)
  const start = Date.UTC(startYear, startMonth - 1, startDay)
  const end = Date.UTC(endYear, endMonth - 1, endDay)
  return end >= start ? Math.floor((end - start) / 86400000) + 1 : 0
}

function formatBookedDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString()
}

function getApiErrorMessages(error) {
  const data = error.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return [error.message || 'Unable to submit your rental request. Please try again.']
  }

  return Object.entries(data).flatMap(([field, value]) => {
    const messages = Array.isArray(value) ? value : [value]
    return messages.map((message) => (
      field === 'detail' || field === 'non_field_errors'
        ? String(message)
        : `${field.replace(/_/g, ' ')}: ${message}`
    ))
  })
}

export default function ItemDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('GCash')
  const [handoverMethod, setHandoverMethod] = useState('self_pickup')
  const [bookingErrors, setBookingErrors] = useState([])
  const [bookingSuccess, setBookingSuccess] = useState('')
  const [bookingSubmitting, setBookingSubmitting] = useState(false)

  useEffect(() => {
    async function loadItem() {
      try {
        setLoading(true)
        setError(null)
        const data = await getItem(id)
        setItem(data)
      } catch (err) {
        setError(err.message)
        setItem(null)
      } finally {
        setLoading(false)
      }
    }

    loadItem()
  }, [id])

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-start lg:gap-8">
            <div className="min-h-[320px] rounded-3xl bg-slate-200 animate-pulse" />
            <div className="space-y-4">
              <div className="h-5 w-1/4 rounded bg-slate-200 animate-pulse" />
              <div className="h-10 w-full rounded bg-slate-200 animate-pulse" />
              <div className="h-4 w-full rounded bg-slate-200 animate-pulse" />
              <div className="h-4 w-5/6 rounded bg-slate-200 animate-pulse" />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="h-24 rounded-3xl bg-slate-200 animate-pulse" />
                <div className="h-24 rounded-3xl bg-slate-200 animate-pulse" />
              </div>
            </div>
          </div>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="h-6 w-1/4 rounded bg-slate-200 animate-pulse" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-56 rounded-3xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return <div className="rounded-3xl border border-red-200 bg-red-50 p-12 text-center shadow-sm">{error}</div>
  }

  if (!item) {
    return <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">Item not found.</div>
  }

  const condition = item.condition ? item.condition.replace(/_/g, ' ') : 'Unknown'
  const rentalDays = getInclusiveDays(startDate, endDate)
  const totalPrice = rentalDays * Number(item.price_per_day || 0)
  const isOwner = user?.id === item.owner?.id

  async function handleBookingSubmit(event) {
    event.preventDefault()
    setBookingErrors([])
    setBookingSuccess('')
    if (!startDate || !endDate || rentalDays < 2) {
      setBookingErrors(['Choose an end date that is after the start date.'])
      return
    }

    setBookingSubmitting(true)
    try {
      await createBooking({
        item_id: item.id,
        start_date: startDate,
        end_date: endDate,
        handover_method: handoverMethod,
      })
      const handoverLabel = handoverMethod === 'self_pickup'
        ? 'Self-Pickup / Meetup'
        : 'Third-Party Courier (Lalamove/Grab)'
      setBookingSuccess(`Rental request submitted. Payment method selected: ${paymentMethod}. Handover method: ${handoverLabel}. No payment is charged, held in escrow, or transferred to the owner.`)
    } catch (submitError) {
      setBookingErrors(getApiErrorMessages(submitError))
    } finally {
      setBookingSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-8">
          <div className="min-h-[320px] flex-1 overflow-hidden rounded-3xl bg-slate-100">
            {item.main_image ? (
              <img src={item.main_image} alt={item.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400">No image available</div>
            )}
          </div>
          <div className="flex-1">
            <p className="text-sm uppercase tracking-[0.24em] text-orange-600">{item.category?.name || 'Category'}</p>
            <h1 className="mt-3 text-4xl font-semibold text-slate-900">{item.title}</h1>
            <p className="mt-4 text-slate-600">{item.description || 'No description provided.'}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm text-slate-500">Price</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">{formatPHP(item.price_per_day)}/day</p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm text-slate-500">Location</p>
                <p className="mt-2 text-lg font-semibold text-slate-900">{item.city || 'Unknown'},{' '}{item.state || 'Anywhere'}</p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <span className="rounded-3xl bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700">{condition}</span>
              <span className={`rounded-3xl px-4 py-2 text-sm ${item.is_available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                {item.is_available ? 'Available' : 'Unavailable'}
              </span>
            </div>
            <section className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h2 className="text-sm font-semibold text-slate-800">Unavailable / Booked Dates</h2>
              {item.booked_dates?.length ? (
                <ul className="mt-2 space-y-1 text-sm text-slate-600">
                  {item.booked_dates.map(({ start_date: bookedStart, end_date: bookedEnd }) => (
                    <li key={`${bookedStart}-${bookedEnd}`}>
                      {formatBookedDate(bookedStart)} – {formatBookedDate(bookedEnd)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500">No current bookings.</p>
              )}
            </section>
            {isOwner && (
              <Link
                to="/my-listings"
                className="mt-5 inline-flex rounded-2xl border border-orange-200 bg-orange-50 px-5 py-3 text-sm font-semibold text-orange-700 transition hover:bg-orange-100"
              >
                Edit Listing
              </Link>
            )}
            <form onSubmit={handleBookingSubmit} className="mt-8 space-y-4 rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="text-lg font-semibold text-slate-900">Request this rental</h2>
              {bookingErrors.length > 0 && (
                <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <ul className="list-inside list-disc">
                    {bookingErrors.map((message, index) => <li key={`${message}-${index}`}>{message}</li>)}
                  </ul>
                </div>
              )}
              {bookingSuccess && (
                <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  {bookingSuccess} You can review it in <Link to="/my-rentals" className="font-semibold underline">My rentals</Link>.
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-slate-700">
                  Start date
                  <input
                    type="date"
                    value={startDate}
                    min={getLocalDateString()}
                    onChange={(event) => {
                      setStartDate(event.target.value)
                      if (endDate && event.target.value && endDate <= event.target.value) setEndDate('')
                      setBookingSuccess('')
                    }}
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-slate-700">
                  End date
                  <input
                    type="date"
                    value={endDate}
                    min={startDate ? getDayAfterDate(startDate) : getLocalDateString()}
                    onChange={(event) => {
                      setEndDate(event.target.value)
                      setBookingSuccess('')
                    }}
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                  />
                </label>
              </div>
              <label className="block space-y-2 text-sm font-medium text-slate-700">
                Demo payment method
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                >
                  <option>GCash</option>
                  <option>Maya</option>
                  <option>Cash on Pickup</option>
                </select>
                <span className="block text-xs font-normal text-slate-500">Demo only. No payment is charged, held in escrow, or transferred to the owner.</span>
              </label>
              <label className="block space-y-2 text-sm font-medium text-slate-700">
                Handover method
                <select
                  value={handoverMethod}
                  onChange={(event) => setHandoverMethod(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                >
                  <option value="self_pickup">Self-Pickup / Meetup</option>
                  <option value="third_party_courier">Third-Party Courier (Lalamove/Grab)</option>
                </select>
              </label>
              <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3">
                <span className="text-sm text-slate-600">
                  {rentalDays ? `${rentalDays} inclusive day${rentalDays === 1 ? '' : 's'} × ${formatPHP(item.price_per_day)}` : 'Select dates to see total'}
                </span>
                <strong className="text-lg text-slate-900">{formatPHP(totalPrice)}</strong>
              </div>
              <button
                type="submit"
                disabled={bookingSubmitting || !item.is_available || isOwner || !user || !user.is_identity_verified}
                className="w-full rounded-2xl bg-orange-600 px-6 py-3 font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {bookingSubmitting
                  ? 'Submitting request...'
                  : !user
                    ? 'Sign in to request rental'
                    : !user.is_identity_verified
                      ? 'Verify identity to request rental'
                      : 'Request rental'}
              </button>
              {isOwner && <p className="text-sm text-amber-700">You cannot request your own listing.</p>}
              {!user ? (
                <p className="text-sm text-amber-700">
                  Please <Link to="/login" className="font-semibold underline">sign in</Link> to request this rental.
                </p>
              ) : !user.is_identity_verified ? (
                <p className="text-sm text-amber-700">
                  Identity verification is required. <Link to="/verification" className="font-semibold underline">Verify your identity</Link>.
                </p>
              ) : null}
            </form>
            <div className="mt-4">
              <Link to={user ? '/explore' : '/browse'} className="text-sm font-semibold text-orange-600 hover:text-orange-700">Back to browse</Link>
            </div>
          </div>
        </div>
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-semibold">More photos</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {item.images?.length ? (
            item.images.map((src) => (
              <img key={src} src={src} alt={item.title} className="h-56 w-full rounded-3xl object-cover" />
            ))
          ) : (
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-8 text-slate-500">No additional photos available.</div>
          )}
        </div>
      </div>
    </div>
  )
}
