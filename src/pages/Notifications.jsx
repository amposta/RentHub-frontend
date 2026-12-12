import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getNotifications, markNotificationsRead } from '../api/client'

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString()
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [markingRead, setMarkingRead] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true

    async function loadNotifications() {
      try {
        setLoading(true)
        setError('')
        const data = await getNotifications()
        const results = Array.isArray(data) ? data : (data?.results || [])
        if (active) setNotifications(results)
      } catch (loadError) {
        if (active) setError(loadError.message || 'Unable to load notifications.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadNotifications()
    return () => { active = false }
  }, [])

  async function handleMarkAllRead() {
    setMarkingRead(true)
    setError('')
    setSuccess('')
    try {
      await markNotificationsRead()
      setNotifications((current) => current.map((notification) => ({
        ...notification,
        is_read: true,
      })))
      setSuccess('All notifications marked as read.')
    } catch (markError) {
      setError(markError.message || 'Unable to mark notifications as read.')
    } finally {
      setMarkingRead(false)
    }
  }

  const unreadCount = notifications.filter((notification) => !notification.is_read).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">Notifications</h1>
          <p className="mt-2 text-sm text-slate-500">
            Booking updates and activity for your rentals.
          </p>
        </div>
        <button
          type="button"
          onClick={handleMarkAllRead}
          disabled={markingRead || unreadCount === 0}
          className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {markingRead ? 'Updating...' : 'Mark all as read'}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Loading notifications...
        </div>
      ) : notifications.length > 0 ? (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <article
              key={notification.id}
              className={`rounded-3xl border bg-white p-5 shadow-sm ${
                notification.is_read ? 'border-slate-200' : 'border-orange-200 bg-orange-50/40'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">
                    {notification.notification_type_display || 'Booking update'}
                    {!notification.is_read && <span className="ml-2 normal-case">• New</span>}
                  </p>
                  <p className="mt-2 font-medium text-slate-900">{notification.message}</p>
                </div>
                <time className="shrink-0 text-sm text-slate-500" dateTime={notification.created_at}>
                  {formatDate(notification.created_at)}
                </time>
              </div>
              <Link to="/my-rentals" className="mt-4 inline-flex text-sm font-semibold text-orange-700 hover:text-orange-800">
                View my rentals
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500">
          <p className="text-lg font-medium">No notifications yet.</p>
          <p className="mt-3">Booking requests and updates will appear here.</p>
        </div>
      )}
    </div>
  )
}
