const LOCALE_COOKIE = 'locale';
// 1 year
const MAX_AGE_SECONDS = 31536000;

export function getLocaleCookie(): string | null {
	if (typeof document === 'undefined') return null;
	const match = document.cookie.match(/(?:^|;\s*)locale=([^;]+)/);
	return match ? decodeURIComponent(match[1]) : null;
}

export function setLocaleCookie(locale: string): void {
	if (typeof document === 'undefined') return;
	document.cookie = `${LOCALE_COOKIE}=${encodeURIComponent(locale)}; path=/; max-age=${MAX_AGE_SECONDS}; SameSite=Lax`;
}
