import React, { createContext, useContext, useState, useEffect } from 'react'
import {
  signup as signupAPI,
  login as loginAPI,
  logout as logoutAPI,
  getCurrentUser,
  verifyEmail as verifyEmailAPI,
  resendVerificationCode as resendVerificationCodeAPI,
} from '../api/client'

const AuthContext = createContext(null)

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [viewMode, setViewMode] = useState('renter')

  useEffect(() => {
    fetchCurrentUser()
  }, [])

  async function fetchCurrentUser() {
    try {
      setLoading(true)
      const data = await getCurrentUser()
      setUser(data.user)
      if (data.user?.can_list_items) {
        setViewMode('owner')
      } else {
        setViewMode('renter')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function signup(email, username, firstName, lastName, password, passwordConfirm) {
    try {
      setLoading(true)
      setError(null)
      const data = await signupAPI({
        email,
        username,
        first_name: firstName,
        last_name: lastName,
        password,
        password_confirm: passwordConfirm,
      })
      return data
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  async function verifyEmail(email, otpCode) {
    try {
      setLoading(true)
      setError(null)
      const data = await verifyEmailAPI({
        email,
        otp_code: otpCode,
      })
      setUser(data.user)
      setViewMode(data.user?.can_list_items ? 'owner' : 'renter')
      return data
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  async function resendVerificationCode(email) {
    try {
      setLoading(true)
      setError(null)
      return await resendVerificationCodeAPI({ email })
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  async function login(email, password) {
    try {
      setLoading(true)
      setError(null)
      const data = await loginAPI({ email, password })
      setUser(data.user)
      setViewMode(data.user?.can_list_items ? 'owner' : 'renter')
      return data
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  async function logout() {
    setError(null)
    setLoading(true)

    try {
      await logoutAPI().catch(() => undefined)
    } finally {
      setUser(null)
      setViewMode('renter')
      setLoading(false)
      window.location.assign('/')
    }
  }

  const isVerified = Boolean(user?.is_verified)
  const canRent = Boolean(user?.is_identity_verified)
  const canListItems = Boolean(user?.is_identity_verified && user?.is_payout_connected)

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        signup,
        verifyEmail,
        resendVerificationCode,
        login,
        logout,
        fetchCurrentUser,
        viewMode,
        setViewMode,
        isVerified,
        canRent,
        canListItems,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

const useAuth = () => useContext(AuthContext)

export { AuthProvider, useAuth }
