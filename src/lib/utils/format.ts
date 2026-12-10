import { derived } from 'svelte/store';
import { locale } from 'svelte-i18n';
import { pricePer100Ml, resolveVolumeMl, type VolumeSource } from './volume';

const NBSP = ' ';
const DEFAULT_LOCALE = 'pl';
// Used only when an API response carries no currency (the store currency comes from the backend)
export const FALLBACK_CURRENCY = 'PLN';
export const MISSING = '—';

/**
 * Money in the given locale, e.g. "120,50 zł" for pl. A missing price is NOT zero:
 * null/undefined render as a dash, while an explicit 0 renders as "0,00 zł".
 */
export function formatMoney(
	value: number | null | undefined,
	currency: string | null | undefined,
	loc: string
): string {
	if (value === null || value === undefined || !Number.isFinite(Number(value))) return MISSING;
	return new Intl.NumberFormat(loc, {
		style: 'currency',
		currency: currency || FALLBACK_CURRENCY,
		currencyDisplay: 'narrowSymbol'
	})
		.format(Number(value))
		.replace(/\s/g, NBSP);
}

/** Volume in ml with a non-breaking space, e.g. "200 ml" (pl), "200 мл" (ru). */
export function formatVolume(volumeMl: number, loc: string): string {
	const parts = new Intl.NumberFormat(loc, {
		style: 'unit',
		unit: 'milliliter',
		maximumFractionDigits: 1
	}).formatToParts(volumeMl);
	const unit = parts.find((p) => p.type === 'unit')?.value ?? 'ml';
	const amount = parts
		.filter((p) => p.type !== 'unit' && p.type !== 'literal')
		.map((p) => p.value)
		.join('')
		.replace(/\s/g, NBSP);
	return `${amount}${NBSP}${unit}`;
}

/**
 * Pack size label for a SKU / order item. Volumes are normalised ("200ml", "0,2 l" → "200 ml");
 * anything else (grams, pieces, sets) is shown as stored, with non-breaking spaces.
 */
export function formatPackSize(source: VolumeSource, loc: string): string | null {
	const ml = resolveVolumeMl(source);
	if (ml !== null) return formatVolume(ml, loc);
	const raw = source.variant?.trim();
	if (!raw) return null;
	return raw.replace(/(\d)\s*(?=[a-zа-яё])/gi, `$1${NBSP}`).replace(/ /g, NBSP);
}

/** "60,25 zł / 100 ml", or null when a per-100-ml price does not apply to this pack. */
export function formatPricePer100Ml(
	packPrice: number | null | undefined,
	source: VolumeSource,
	currency: string | null | undefined,
	loc: string
): string | null {
	const perHundred = pricePer100Ml(packPrice, resolveVolumeMl(source));
	if (perHundred === null) return null;
	return `${formatMoney(perHundred, currency, loc)}${NBSP}/${NBSP}${formatVolume(100, loc)}`;
}

export function formatDateTime(isoDate: string, loc: string): string {
	return new Intl.DateTimeFormat(loc, { dateStyle: 'medium', timeStyle: 'short' }).format(
		new Date(isoDate)
	);
}

export function formatDay(isoDate: string, loc: string): string {
	return new Intl.DateTimeFormat(loc, { dateStyle: 'long' }).format(new Date(isoDate));
}

/**
 * Locale-bound formatters as a store, so that prices and volumes re-render
 * when the language is switched: {$fmt.money(sku.price, product.currency)}.
 */
export const fmt = derived(locale, ($locale) => {
	const loc = $locale || DEFAULT_LOCALE;
	return {
		locale: loc,
		money: (value: number | null | undefined, currency?: string | null) =>
			formatMoney(value, currency, loc),
		volume: (volumeMl: number) => formatVolume(volumeMl, loc),
		packSize: (source: VolumeSource) => formatPackSize(source, loc),
		per100Ml: (
			packPrice: number | null | undefined,
			source: VolumeSource,
			currency?: string | null
		) => formatPricePer100Ml(packPrice, source, currency, loc),
		dateTime: (isoDate: string) => formatDateTime(isoDate, loc),
		day: (isoDate: string) => formatDay(isoDate, loc)
	};
});
