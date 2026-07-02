import { register, init, getLocaleFromNavigator } from 'svelte-i18n';
import { browser } from '$app/environment';

export const SUPPORTED_LOCALES = ['pl', 'en', 'uk', 'ru'];

register('en', () => import('./locales/en.json'));
register('ru', () => import('./locales/ru.json'));
register('pl', () => import('./locales/pl.json'));
register('uk', () => import('./locales/uk.json'));

function normalize(candidate: string | null | undefined): string | null {
	if (!candidate) return null;
	const short = candidate.slice(0, 2).toLowerCase();
	return SUPPORTED_LOCALES.includes(short) ? short : null;
}

let initialLocale = 'en';
if (browser) {
	initialLocale =
		normalize(localStorage.getItem('locale')) ?? normalize(getLocaleFromNavigator()) ?? 'en';
}

init({
	fallbackLocale: 'en',
	initialLocale: initialLocale
});
