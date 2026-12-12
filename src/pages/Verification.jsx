import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCurrentUser, submitIdentityVerification } from '../api/client'

const FIELD_LABELS = {
  id_type: 'ID type',
  document: 'ID document',
  detail: 'Verification',
}

function getErrorMessages(error) {
  const data = error.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return [error.message || 'Unable to submit your verification. Please try again.']
  }

  return Object.entries(data).flatMap(([field, value]) => {
    const label = FIELD_LABELS[field] || field
    const messages = Array.isArray(value) ? value : [value]
    return messages.map((message) => (field === 'detail' ? String(message) : `${label}: ${message}`))
  })
}

export default function Verification() {
  const [submitting, setSubmitting] = useState(false)
  const [verificationStatus, setVerificationStatus] = useState(null)
  const [statusLoading, setStatusLoading] = useState(true)
  const [statusError, setStatusError] = useState('')
  const [errors, setErrors] = useState([])

  useEffect(() => {
    let active = true

    async function loadVerificationStatus() {
      try {
        const result = await getCurrentUser()
        if (active) {
          setVerificationStatus(
            result.user?.identity_verification_status
              || (result.user?.is_identity_verified ? 'approved' : 'not_submitted'),
          )
        }
      } catch (error) {
        if (active) {
          setStatusError(error.message || 'Unable to load your verification status.')
        }
      } finally {
        if (active) setStatusLoading(false)
      }
    }

    loadVerificationStatus()
    return () => { active = false }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setErrors([])

    try {
      const result = await submitIdentityVerification(new FormData(event.currentTarget))
      setVerificationStatus(result.status)
    } catch (error) {
      setErrors(getErrorMessages(error))
    } finally {
      setSubmitting(false)
    }
  }

  const identityVerified = verificationStatus === 'approved'
  const pendingReview = verificationStatus === 'pending'

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-600">Account verification</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">Verify your identity</h1>
        <p className="mt-3 text-slate-600">
          Upload a clear image of a valid government-issued ID. An administrator will review your submission.
        </p>
      </div>

      {statusLoading ? (
        <div role="status" className="rounded-3xl border border-slate-200 bg-white p-8 text-slate-600">
          Checking your verification status...
        </div>
      ) : statusError ? (
        <div role="alert" className="rounded-3xl border border-red-200 bg-red-50 p-8 text-red-700">
          {statusError} Refresh the page to try again.
        </div>
      ) : identityVerified ? (
        <div role="status" className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8 text-emerald-800">
          <h2 className="text-xl font-semibold">Identity verified</h2>
          <p className="mt-2">Your identity has been approved. You can now rent and list items.</p>
        </div>
      ) : pendingReview ? (
        <div role="status" className="rounded-3xl border border-amber-200 bg-amber-50 p-8 text-amber-900">
          <h2 className="text-xl font-semibold">Pending Admin Review</h2>
          <p className="mt-2">Your ID was submitted successfully. We’ll update your account after the review.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          {verificationStatus === 'rejected' && (
            <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Your previous submission was not approved. Please check your ID image and submit again.
            </div>
          )}
          {errors.length > 0 && (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-semibold">We couldn’t submit your verification:</p>
              <ul className="mt-2 list-inside list-disc">
                {errors.map((error, index) => <li key={`${error}-${index}`}>{error}</li>)}
              </ul>
            </div>
          )}

          <label className="block space-y-2 text-sm font-medium text-slate-700">
            ID type
            <select
              name="id_type"
              required
              defaultValue=""
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3"
            >
              <option value="" disabled>Select your ID type</option>
              <option value="passport">Passport</option>
              <option value="driver_license">Driver's license</option>
              <option value="national_id">National ID</option>
            </select>
          </label>

          <label className="block space-y-2 text-sm font-medium text-slate-700">
            ID document image
            <input
              name="document"
              type="file"
              accept="image/jpeg,image/png"
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
            <span className="block text-xs font-normal text-slate-500">
              Max file size: 5MB (JPG/PNG). Use a clear, legible image showing the full document.
            </span>
          </label>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-2xl bg-orange-600 px-6 py-3 font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit for review'}
            </button>
            <Link
              to="/"
              className="rounded-2xl border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
          </div>
        </form>
      )}
    </div>
  )
}
