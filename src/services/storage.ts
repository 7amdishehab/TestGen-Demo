import { STORAGE_KEYS } from '../constants/storageKeys'

export function getItem(key: string): string | null {
    try {
        return window.localStorage.getItem(key)
    } catch {
        return null
    }
}

export function setItem(key: string, value: string): void {
    try {
        window.localStorage.setItem(key, value)
    } catch {
        // ignore storage errors (e.g. privacy mode)
    }
}

export function removeItem(key: string): void {
    try {
        window.localStorage.removeItem(key)
    } catch {
        // ignore
    }
}

export function getStoredAuthToken(): string | null {
    if (typeof window === 'undefined') return null

    const localToken = getItem(STORAGE_KEYS.authToken)
    if (localToken) return localToken

    const cookieToken = document.cookie
        .split('; ')
        .find((cookie) => cookie.startsWith(`${STORAGE_KEYS.authToken}=`))
        ?.split('=')[1]

    return cookieToken ? decodeURIComponent(cookieToken) : null
}

export function setStoredAuthToken(token: string): void {
    setItem(STORAGE_KEYS.authToken, token)
    document.cookie = `${STORAGE_KEYS.authToken}=${encodeURIComponent(token)}; path=/; SameSite=Lax`
}

export function clearStoredAuthToken(): void {
    removeItem(STORAGE_KEYS.authToken)
    document.cookie = `${STORAGE_KEYS.authToken}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`
}
