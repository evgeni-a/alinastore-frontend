import { get } from 'svelte/store';
import { locale } from 'svelte-i18n';

// Prices are always in PLN (the store operates in Warsaw)
export function formatPrice(value: number): string {
	const currentLocale = get(locale) || 'en';
	return new Intl.NumberFormat(currentLocale, {
		style: 'currency',
		currency: 'PLN'
	}).format(value);
}

export function formatDate(isoDate: string): string {
	const currentLocale = get(locale) || 'en';
	return new Intl.DateTimeFormat(currentLocale, {
		dateStyle: 'medium',
		timeStyle: 'short'
	}).format(new Date(isoDate));
}
