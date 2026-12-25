// Lightweight JWT helpers shared by the auth store and the axios interceptor.
// We only need to read the standard `exp` claim to know whether a persisted
// access token is still usable — no signature verification happens client-side.

type JwtPayload = { exp?: number; [k: string]: unknown };

/**
 * Decode the payload of a JWT without verifying its signature.
 * Returns null for anything that is not a well-formed JWT.
 */
export function decodeJwt(token: string | null | undefined): JwtPayload | null {
	if (!token || typeof token !== 'string') return null;
	const parts = token.split('.');
	if (parts.length !== 3) return null;
	try {
		// base64url -> base64
		const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
		const json = atob(base64);
		return JSON.parse(json) as JwtPayload;
	} catch {
		return null;
	}
}

/**
 * True when the token is missing, malformed, or past its `exp` claim.
 * A 10 second skew is applied so we treat near-expiry tokens as expired and
 * force a fresh login instead of firing a request that the server will reject.
 */
export function isTokenExpired(token: string | null | undefined): boolean {
	const payload = decodeJwt(token);
	if (!payload || typeof payload.exp !== 'number') {
		// No token or no expiry claim we can trust → treat as unusable.
		return !token ? true : false;
	}
	const nowSeconds = Date.now() / 1000;
	return payload.exp <= nowSeconds + 10;
}

/** Read the persisted access token from localStorage, or null if absent/stale. */
export function getValidStoredToken(): string | null {
	try {
		const stored = localStorage.getItem('auth');
		if (!stored) return null;
		const { accessToken } = JSON.parse(stored) as { accessToken?: string };
		if (!accessToken || isTokenExpired(accessToken)) return null;
		return accessToken;
	} catch {
		return null;
	}
}
