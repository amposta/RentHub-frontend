import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createRentalItem, getCategories } from '../api/client'
import { useAuth } from '../context/AuthContext'

const FIELD_LABELS = {
  category: 'Category',
  title: 'Title',
  description: 'Description',
  price_per_day: 'Daily price',
  security_deposit: 'Deposit',
  location: 'Street address',
  city: 'City',
  state: 'Province',
  condition: 'Condition',
  image1: 'Listing image',
}

function getValidationMessages(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return []
  }

  return Object.entries(data).flatMap(([field, value]) => {
    const label = FIELD_LABELS[field] || field
    const messages = Array.isArray(value) ? value : [value]
    return messages.map((message) => `${label}: ${message}`)
  })
}

export default function ListItem() {
  const { canRent } = useAuth()
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [validationMessages, setValidationMessages] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!canRent) {
      return
    }

    async function loadCategories() {
      try {
        const data = await getCategories()
        setCategories(Array.isArray(data) ? data : data.results || [])
      } catch (loadError) {
        setCategoriesError(loadError.message || 'Unable to load categories.')
      } finally {
        setCategoriesLoading(false)
      }
    }

    loadCategories()
  }, [canRent])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setValidationMessages([])
    setSubmitting(true)

    try {
      const formData = new FormData(event.currentTarget)
      const item = await createRentalItem(formData)
      navigate(`/items/${item.id}`)
    } catch (submitError) {
      const messages = getValidationMessages(submitError.data)
      if (messages.length) {
        setValidationMessages(messages)
      } else {
        setError(submitError.message || 'Unable to create listing. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!canRent) {
    return (
      <div className="space-y-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-3xl font-semibold text-slate-900">List an item</h1>
          <p className="mt-2 text-sm text-slate-500">You must verify your identity before you can list items.</p>
        </div>
        <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500">
          <p className="text-lg font-medium">Identity verification is required</p>
          <p className="mt-3">Upload your ID to unlock listing and rental capabilities.</p>
          <Link to="/verification" className="mt-6 inline-flex rounded-3xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-700">
            Verify now
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-semibold text-slate-900">List an item</h1>
        <p className="mt-2 text-sm text-slate-500">Add the details and a photo to publish your rental listing.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        {error && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}
        {validationMessages.length > 0 && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p className="font-semibold">Please correct the following:</p>
            <ul className="mt-2 list-inside list-disc">
              {validationMessages.map((message, index) => <li key={`${message}-${index}`}>{message}</li>)}
            </ul>
          </div>
        )}
        {categoriesError && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {categoriesError}
          </div>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-slate-700">
            Title
            <input name="title" required maxLength={200} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            Category
            <select name="category" required defaultValue="" disabled={categoriesLoading || Boolean(categoriesError)} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3">
              <option value="" disabled>{categoriesLoading ? 'Loading categories...' : 'Select a category'}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700 md:col-span-2">
            Description
            <textarea name="description" required rows={4} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            Daily price (PHP)
            <div className="flex overflow-hidden rounded-xl border border-slate-300 bg-white">
              <span className="flex items-center border-r border-slate-300 px-4 text-slate-500">₱</span>
              <input name="price_per_day" type="number" min="0.01" step="0.01" placeholder="500.00" required className="w-full px-4 py-3 outline-none" />
            </div>
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            Deposit (PHP)
            <div className="flex overflow-hidden rounded-xl border border-slate-300 bg-white">
              <span className="flex items-center border-r border-slate-300 px-4 text-slate-500">₱</span>
              <input name="security_deposit" type="number" min="0" step="0.01" defaultValue="0" placeholder="0.00" className="w-full px-4 py-3 outline-none" />
            </div>
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700 md:col-span-2">
            Street address
            <input name="location" required maxLength={255} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            City
            <input name="city" required maxLength={100} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            Province
            <input name="state" required maxLength={100} placeholder="e.g. Cebu" className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            Condition
            <select name="condition" defaultValue="good" required className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3">
              <option value="like_new">Like new</option>
              <option value="excellent">Excellent</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
            </select>
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            Listing image
            <input name="image1" type="file" accept="image/jpeg,image/png" required className="w-full rounded-xl border border-slate-300 px-4 py-3" />
            <span className="block text-xs font-normal text-slate-500">Max file size: 5MB (JPG/PNG)</span>
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={submitting || categoriesLoading || Boolean(categoriesError)} className="rounded-2xl bg-orange-600 px-6 py-3 font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? 'Creating listing...' : 'Create listing'}
          </button>
          <Link to="/my-listings" className="rounded-2xl border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50">
            Cancel
          </Link>
        </div>
        <p className="text-xs text-slate-500">Identity verification is required to publish a listing.</p>
      </form>
    </div>
  )
}
