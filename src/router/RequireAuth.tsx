import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ROUTES } from '../constants/routes'
import { useAuth } from '../hooks/useAuth'
import { getStoredAuthToken } from '../services/storage'

export function RequireAuth() {
    const { isAuthenticated } = useAuth()
    const location = useLocation()
    const hasToken = Boolean(getStoredAuthToken())

    if (!isAuthenticated && !hasToken) {
        return (
            <Navigate
                to={ROUTES.signIn}
                replace
                state={{ from: location.pathname }}
            />
        )
    }

    return <Outlet />
}
