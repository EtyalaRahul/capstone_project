import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, loginUser, registerUser } from '../api/authApi'
import { getApiErrorMessage } from '../utils/apiError'
import { getToken, hasToken, removeToken, setToken } from '../utils/authStorage'

const AuthContext = createContext(null)

function mapRoleToPath(role) {
  const routeMap = {
    CUSTOMER: '/customer',
    RESTAURANT_OWNER: '/restaurant',
    DELIVERY_PARTNER: '/delivery',
    FOODIE_HUB_TEAM: '/team/restaurants',
    ADMIN: '/admin',
  }

  return routeMap[role] || '/'
}

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [token, setTokenState] = useState(getToken())
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function restoreSession() {
      if (!hasToken()) {
        if (isMounted) {
          setUser(null)
          setTokenState(null)
          setIsLoading(false)
        }
        return
      }

      try {
        const response = await getCurrentUser()
        if (!isMounted) return
        setUser(response.data)
      } catch {
        removeToken()
        if (!isMounted) return
        setUser(null)
        setTokenState(null)
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    restoreSession()

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    const handleAuthExpired = () => {
      removeToken()
      setTokenState(null)
      setUser(null)
      navigate('/login')
    }

    window.addEventListener('auth:expired', handleAuthExpired)

    return () => {
      window.removeEventListener('auth:expired', handleAuthExpired)
    }
  }, [navigate])

  const login = useCallback(async (credentials) => {
    setIsLoading(true)
    try {
      const response = await loginUser(credentials)
      const authToken = response?.data?.token

      if (!authToken) {
        throw new Error('Authentication token missing in response')
      }

      setToken(authToken)
      setTokenState(authToken)

      const me = await getCurrentUser()
      setUser(me.data)

      const targetPath = mapRoleToPath(me.data.role)
      navigate(targetPath)

      return {
        success: true,
      }
    } catch (error) {
      removeToken()
      setTokenState(null)
      setUser(null)
      return {
        success: false,
        message: getApiErrorMessage(error, 'Login failed. Please try again.'),
      }
    } finally {
      setIsLoading(false)
    }
  }, [navigate])

  const register = useCallback(async (payload) => {
    setIsLoading(true)
    try {
      const response = await registerUser(payload)
      const authToken = response?.data?.token

      if (!authToken) {
        throw new Error('Authentication token missing in response')
      }

      setToken(authToken)
      setTokenState(authToken)

      const me = await getCurrentUser()
      setUser(me.data)

      const targetPath = mapRoleToPath(me.data.role)
      navigate(targetPath)

      return {
        success: true,
      }
    } catch (error) {
      removeToken()
      setTokenState(null)
      setUser(null)
      return {
        success: false,
        message: getApiErrorMessage(error, 'Registration failed. Please try again.'),
      }
    } finally {
      setIsLoading(false)
    }
  }, [navigate])

  const logout = useCallback(() => {
    removeToken()
    setTokenState(null)
    setUser(null)
    navigate('/login')
  }, [navigate])

  const refreshUser = useCallback(async () => {
    const response = await getCurrentUser()
    setUser(response.data)
    return response.data
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, token, isLoading, login, register, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }

  return context
}
