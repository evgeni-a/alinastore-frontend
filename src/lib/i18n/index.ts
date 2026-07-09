import { register, init, getLocaleFromNavigator } from 'svelte-i18n';
import { browser } from '$app/environment';
import { getLocaleCookie, setLocaleCookie } from '$lib/utils/localeCookie';

export const SUPPORTED_LOCALES = ['pl', 'en', 'uk', 'ru'];

export const DEFAULT_LOCALE = 'pl';

register('en', () => import('./locales/en.json'));
register('ru', () => import('./locales/ru.json'));
register('pl', () => import('./locales/pl.json'));
register('uk', () => import('./locales/uk.json'));

function normalize(candidate: string | null | undefined): string | null {
	if (!candidate) return null;
	const short = candidate.slice(0, 2).toLowerCase();
	return SUPPORTED_LOCALES.includes(short) ? short : null;
}

let initialLocale = DEFAULT_LOCALE;
if (browser) {
	// One-time migration of the legacy localStorage preference to the cookie
	const legacy = normalize(localStorage.getItem('locale'));
	if (legacy) {
		if (!getLocaleCookie()) {
			setLocaleCookie(legacy);
		}
		localStorage.removeItem('locale');
	}

	initialLocale =
		normalize(getLocaleCookie()) ?? normalize(getLocaleFromNavigator()) ?? DEFAULT_LOCALE;
}

init({
	fallbackLocale: DEFAULT_LOCALE,
	initialLocale: initialLocale
});
