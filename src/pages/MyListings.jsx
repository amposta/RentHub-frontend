import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteRentalItem, getCategories, getMyListings, updateRentalItem } from '../api/client'
import { formatPHP } from '../utils/currency'

const FIELD_CLASS = 'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900'
const LABEL_CLASS = 'space-y-2 text-sm font-medium text-slate-700'

function getResults(data) {
  return Array.isArray(data) ? data : data?.results || []
}

export default function MyListings() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [openingEditSlug, setOpeningEditSlug] = useState('')
  const [busySlug, setBusySlug] = useState('')
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState([])
  const [editingItem, setEditingItem] = useState(null)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    let active = true

    async function loadListings() {
      try {
        const data = await getMyListings()
        if (active) setItems(getResults(data))
      } catch (loadError) {
        if (active) {
          setFeedback({
            type: 'error',
            message: loadError.message || 'Unable to load your listings.',
          })
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadListings()
    return () => {
      active = false
    }
  }, [])

  async function openEditForm(item) {
    setFeedback(null)
    setOpeningEditSlug(item.slug)
    try {
      const data = await getCategories()
      setCategories(getResults(data))
      setEditingItem(item)
    } catch (loadError) {
      setFeedback({
        type: 'error',
        message: loadError.message || 'Unable to load categories for editing.',
      })
    } finally {
      setOpeningEditSlug('')
    }
  }

  async function handleEditSubmit(event) {
    event.preventDefault()
    if (!editingItem) return

    setFeedback(null)
    setSaving(true)
    const formData = new FormData(event.currentTarget)
    if (!event.currentTarget.elements.image1.files.length) {
      formData.delete('image1')
    }
    if (formData.get('category') === String(editingItem.category?.id || '')) {
      formData.delete('category')
    }

    try {
      const updatedItem = await updateRentalItem(editingItem.slug, formData)
      setItems((currentItems) =>
        currentItems.map((item) => item.slug === updatedItem.slug ? updatedItem : item),
      )
      setEditingItem(null)
      setFeedback({ type: 'success', message: 'Your listing has been updated.' })
    } catch (saveError) {
      setFeedback({
        type: 'error',
        message: saveError.message || 'Unable to update this listing.',
      })
    } finally {
      setSaving(false)
    }
  }

  async function toggleAvailability(item) {
    setFeedback(null)
    setBusySlug(item.slug)
    const formData = new FormData()
    formData.append('is_available', String(!item.is_available))

    try {
      const updatedItem = await updateRentalItem(item.slug, formData)
      setItems((currentItems) =>
        currentItems.map((currentItem) => currentItem.slug === updatedItem.slug ? updatedItem : currentItem),
      )
      setFeedback({
        type: 'success',
        message: `${item.title} is now ${updatedItem.is_available ? 'available' : 'unavailable'}.`,
      })
    } catch (updateError) {
      setFeedback({
        type: 'error',
        message: updateError.message || 'Unable to update listing availability.',
      })
    } finally {
      setBusySlug('')
    }
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(
      `Delete "${item.title}"? This action cannot be undone.`,
    )
    if (!confirmed) return

    setFeedback(null)
    setBusySlug(item.slug)
    try {
      await deleteRentalItem(item.slug)
      setItems((currentItems) => currentItems.filter((currentItem) => currentItem.slug !== item.slug))
      setFeedback({ type: 'success', message: `"${item.title}" has been deleted.` })
    } catch (deleteError) {
      setFeedback({
        type: 'error',
        message: deleteError.message || 'Unable to delete this listing.',
      })
    } finally {
      setBusySlug('')
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-slate-900">My listings</h1>
            <p className="mt-2 text-sm text-slate-500">
              Update your item details, availability, and photos.
            </p>
          </div>
          <Link
            to="/list-item"
            className="inline-flex justify-center rounded-2xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700"
          >
            Add new listing
          </Link>
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl border p-4 text-sm ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Loading your listings...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center sm:p-12">
          <h2 className="text-lg font-semibold text-slate-800">No listings yet</h2>
          <p className="mt-2 text-sm text-slate-500">
            Your items will appear here after you create a listing.
          </p>
          <Link
            to="/list-item"
            className="mt-6 inline-flex rounded-2xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-700"
          >
            Create a listing
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {items.map((item) => {
            const busy = busySlug === item.slug
            const anyBusy = Boolean(busySlug)
            const openingEdit = openingEditSlug === item.slug
            return (
              <article
                key={item.id}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="relative h-56 bg-slate-100">
                  {item.main_image ? (
                    <img
                      src={item.main_image}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-400">
                      No listing image
                    </div>
                  )}
                  <span
                    className={`absolute right-4 top-4 rounded-full px-3 py-1 text-xs font-semibold ${
                      item.is_available
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-white'
                    }`}
                  >
                    {item.is_available ? 'Available' : 'Unavailable'}
                  </span>
                </div>

                <div className="space-y-4 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600">
                        {item.category?.name || 'General'}
                      </p>
                      <h2 className="mt-1 text-xl font-semibold text-slate-900">{item.title}</h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {[item.location, item.city, item.state].filter(Boolean).join(', ')}
                      </p>
                    </div>
                    <p className="text-right text-lg font-semibold text-slate-900">
                      {formatPHP(item.price_per_day)}
                      <span className="block text-xs font-normal text-slate-500">per day</span>
                    </p>
                  </div>

                  <p className="text-sm leading-6 text-slate-600">{item.description}</p>

                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => toggleAvailability(item)}
                      disabled={anyBusy || Boolean(openingEditSlug)}
                      className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busy
                        ? 'Updating...'
                        : item.is_available
                          ? 'Mark unavailable'
                          : 'Mark available'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(item)}
                      disabled={anyBusy || Boolean(openingEditSlug)}
                      className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {openingEdit ? 'Loading...' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      disabled={anyBusy || Boolean(openingEditSlug)}
                      className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busy ? 'Working...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-listing-title"
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 id="edit-listing-title" className="text-2xl font-semibold text-slate-900">
                  Edit listing
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Changes are saved to “{editingItem.title}”.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                disabled={saving}
                aria-label="Close edit form"
                className="rounded-full px-3 py-1 text-2xl leading-none text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                &times;
              </button>
            </div>

            {feedback?.type === 'error' && (
              <div role="alert" className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {feedback.message}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={LABEL_CLASS}>
                  Title
                  <input
                    className={FIELD_CLASS}
                    name="title"
                    defaultValue={editingItem.title}
                    maxLength={200}
                    required
                  />
                </label>
                <label className={LABEL_CLASS}>
                  Category
                  <select
                    className={FIELD_CLASS}
                    name="category"
                    defaultValue={editingItem.category?.id || ''}
                    required={Boolean(editingItem.category)}
                  >
                    <option value="" disabled={Boolean(editingItem.category)}>
                      {editingItem.category ? 'Select a category' : 'No category change'}
                    </option>
                    {editingItem.category && !categories.some(
                      (category) => String(category.id) === String(editingItem.category.id),
                    ) && (
                      <option value={editingItem.category.id}>
                        {editingItem.category.name} (currently unavailable)
                      </option>
                    )}
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </label>
                <label className={`${LABEL_CLASS} sm:col-span-2`}>
                  Description
                  <textarea
                    className={FIELD_CLASS}
                    name="description"
                    defaultValue={editingItem.description}
                    rows={4}
                    required
                  />
                </label>
                <label className={LABEL_CLASS}>
                  Daily price (PHP)
                  <div className="flex overflow-hidden rounded-xl border border-slate-300">
                    <span className="flex items-center border-r border-slate-300 px-4 text-slate-500">₱</span>
                    <input
                      className="w-full px-4 py-3 outline-none"
                      name="price_per_day"
                      type="number"
                      min="0.01"
                      step="0.01"
                      defaultValue={editingItem.price_per_day}
                      required
                    />
                  </div>
                </label>
                <label className={LABEL_CLASS}>
                  Deposit (PHP)
                  <div className="flex overflow-hidden rounded-xl border border-slate-300">
                    <span className="flex items-center border-r border-slate-300 px-4 text-slate-500">₱</span>
                    <input
                      className="w-full px-4 py-3 outline-none"
                      name="security_deposit"
                      type="number"
                      min="0"
                      step="0.01"
                      defaultValue={editingItem.security_deposit}
                      required
                    />
                  </div>
                </label>
                <label className={`${LABEL_CLASS} sm:col-span-2`}>
                  Street address
                  <input
                    className={FIELD_CLASS}
                    name="location"
                    defaultValue={editingItem.location}
                    maxLength={255}
                    required
                  />
                </label>
                <label className={LABEL_CLASS}>
                  City
                  <input
                    className={FIELD_CLASS}
                    name="city"
                    defaultValue={editingItem.city}
                    maxLength={100}
                    required
                  />
                </label>
                <label className={LABEL_CLASS}>
                  Province
                  <input
                    className={FIELD_CLASS}
                    name="state"
                    defaultValue={editingItem.state}
                    placeholder="e.g. Cebu"
                    maxLength={100}
                    required
                  />
                </label>
                <label className={LABEL_CLASS}>
                  Condition
                  <select
                    className={FIELD_CLASS}
                    name="condition"
                    defaultValue={editingItem.condition}
                    required
                  >
                    <option value="like_new">Like new</option>
                    <option value="excellent">Excellent</option>
                    <option value="good">Good</option>
                    <option value="fair">Fair</option>
                  </select>
                </label>
                <label className={`${LABEL_CLASS} sm:col-span-2`}>
                  Replace image (optional)
                  <input
                    className={FIELD_CLASS}
                    name="image1"
                    type="file"
                    accept="image/jpeg,image/png"
                  />
                  <span className="block text-xs font-normal text-slate-500">Max file size: 5MB (JPG/PNG)</span>
                </label>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  disabled={saving}
                  className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
