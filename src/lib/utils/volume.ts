// Pack volume handling. The API stores the pack size as a free-text SKU variant
// ("200ml", "200 ml", "0,2 l", "40 g", "5x5 ml", ...), so legacy strings are parsed here.
// A structured value (volumeMl), when the API provides one, always wins over parsing.

export interface VolumeSource {
	variant?: string | null;
	volumeMl?: number | null;
}

const ML_PER_UNIT: Record<string, number> = {
	ml: 1,
	мл: 1,
	cl: 10,
	l: 1000,
	л: 1000,
	litr: 1000,
	litre: 1000,
	liter: 1000
};

// A single "<number> <unit>" measure and nothing else: multi-part packs
// ("150 ml + 100 ml", "5x5 ml", "6 amp*2 ml") are ambiguous and are not parsed.
const SINGLE_MEASURE = /^(\d+(?:[.,]\d+)?)\s*([a-zа-яё]+)\.?$/i;

/** Parses a legacy variant string into millilitres; null when it is not a single volume. */
export function parseVolumeMl(variant: string | null | undefined): number | null {
	if (!variant) return null;
	const match = SINGLE_MEASURE.exec(variant.trim());
	if (!match) return null;
	const factor = ML_PER_UNIT[match[2].toLowerCase()];
	if (!factor) return null;
	const amount = Number(match[1].replace(',', '.'));
	if (!Number.isFinite(amount) || amount <= 0) return null;
	// Avoid float noise such as 0.2 * 1000 = 200.00000000000003
	return Math.round(amount * factor * 1000) / 1000;
}

/** Pack volume in ml: structured data first, then the legacy string. Null = not applicable. */
export function resolveVolumeMl(source: VolumeSource): number | null {
	const structured = source.volumeMl;
	if (typeof structured === 'number' && Number.isFinite(structured)) {
		return structured > 0 ? structured : null;
	}
	return parseVolumeMl(source.variant);
}

/**
 * Price per 100 ml = price of ONE pack * 100 / pack volume in ml.
 * Not rounded here: rounding happens only in the money formatter.
 * Null when the price is missing or the volume is unknown/not applicable;
 * an explicit zero price stays zero.
 */
export function pricePer100Ml(
	packPrice: number | null | undefined,
	volumeMl: number | null | undefined
): number | null {
	if (packPrice === null || packPrice === undefined || !Number.isFinite(packPrice)) return null;
	if (volumeMl === null || volumeMl === undefined || !Number.isFinite(volumeMl) || volumeMl <= 0) {
		return null;
	}
	return (packPrice * 100) / volumeMl;
}
