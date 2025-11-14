import React, { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen bg-gray-900">
    <div className="text-center">
      <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-white">Loading your session...</p>
    </div>
  </div>
)

const ProtectedRoute = () => {
  const { user, loading, authReady } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [initialLoad, setInitialLoad] = useState(true)

  // Handle initial auth state
  useEffect(() => {
    if (authReady) {
      // Small delay to prevent flash of loading state
      const timer = setTimeout(() => setInitialLoad(false), 300)
      return () => clearTimeout(timer)
    }
  }, [authReady])

  // Redirect to login if not authenticated
  useEffect(() => {
    if (authReady && !loading && !user) {
      console.log('[ProtectedRoute] No user found, redirecting to login')
      navigate('/login', { 
        replace: true, 
        state: { 
          from: location,
          message: 'Please sign in to continue'
        } 
      })
    }
  }, [user, loading, authReady, navigate, location])

  // Show loading state while checking auth
  if (loading || !authReady || initialLoad) {
    return <LoadingSpinner />
  }

  // If we have a user, render the protected route
  if (user) {
    return <Outlet />
  }

  // Fallback to loading state while redirecting
  return <LoadingSpinner />
}

export default ProtectedRoute
