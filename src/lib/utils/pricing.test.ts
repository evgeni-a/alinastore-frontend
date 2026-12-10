import { describe, expect, it } from 'vitest';
import { parseVolumeMl, pricePer100Ml, resolveVolumeMl } from './volume';
import { formatMoney, formatPackSize, formatPricePer100Ml, formatVolume, MISSING } from './format';

const NBSP = ' ';

describe('parseVolumeMl (legacy variant strings)', () => {
	it.each([
		['200ml', 200],
		['200 ml', 200],
		['200 ML', 200],
		['0,2 l', 200],
		['0.2l', 200],
		['1 l', 1000],
		['1000ml', 1000],
		['9ml', 9],
		['50 мл', 50]
	])('%s → %d ml', (variant, expected) => {
		expect(parseVolumeMl(variant)).toBe(expected);
	});

	it.each([
		['40 g'],
		['200gr'],
		['1 szt'],
		['2 pcs'],
		['Monodose'],
		['5x5 ml'],
		['150 ml + 100 ml'],
		['6 amp*2 ml + 2*15 ml'],
		['0 ml'],
		[''],
		[null],
		[undefined]
	])('%s → not a single volume', (variant) => {
		expect(parseVolumeMl(variant)).toBeNull();
	});
});

describe('resolveVolumeMl', () => {
	it('prefers structured data over the legacy string', () => {
		expect(resolveVolumeMl({ volumeMl: 250, variant: '200ml' })).toBe(250);
	});
	it('treats a structured zero as "no applicable volume" instead of parsing the label', () => {
		expect(resolveVolumeMl({ volumeMl: 0, variant: '200ml' })).toBeNull();
	});
	it('falls back to the legacy string', () => {
		expect(resolveVolumeMl({ volumeMl: null, variant: '0,2 l' })).toBe(200);
	});
});

describe('pricePer100Ml', () => {
	it('milk 200 ml at 120.50 → 60.25', () => {
		expect(pricePer100Ml(120.5, 200)).toBeCloseTo(60.25, 10);
	});
	it('toner 200 ml at 120.00 → 60.00', () => {
		expect(pricePer100Ml(120, 200)).toBeCloseTo(60, 10);
	});
	it('emulsion 50 ml at 160.00 → 320.00', () => {
		expect(pricePer100Ml(160, 50)).toBeCloseTo(320, 10);
	});
	it('uses the price the customer actually pays (personal price)', () => {
		expect(pricePer100Ml(99, 200)).toBeCloseTo(49.5, 10);
	});
	it('does not round the raw value', () => {
		expect(pricePer100Ml(100, 30)).toBeCloseTo(333.3333333, 6);
	});
	it('litres are converted before the calculation', () => {
		expect(pricePer100Ml(300, resolveVolumeMl({ variant: '1 l' }))).toBeCloseTo(30, 10);
	});
	it('is hidden for grams, pieces, unknown and zero volume', () => {
		expect(pricePer100Ml(100, resolveVolumeMl({ variant: '40 g' }))).toBeNull();
		expect(pricePer100Ml(100, resolveVolumeMl({ variant: '10 szt' }))).toBeNull();
		expect(pricePer100Ml(100, resolveVolumeMl({ variant: '5x5 ml' }))).toBeNull();
		expect(pricePer100Ml(100, null)).toBeNull();
		expect(pricePer100Ml(100, 0)).toBeNull();
	});
	it('distinguishes a missing price from an explicit zero', () => {
		expect(pricePer100Ml(null, 200)).toBeNull();
		expect(pricePer100Ml(undefined, 200)).toBeNull();
		expect(pricePer100Ml(0, 200)).toBe(0);
	});
});

describe('formatting', () => {
	it('formats Polish money and volume with non-breaking spaces', () => {
		expect(formatMoney(120.5, 'PLN', 'pl')).toBe(`120,50${NBSP}zł`);
		expect(formatMoney(1234.5, 'PLN', 'pl')).toBe(`1234,50${NBSP}zł`);
		expect(formatVolume(200, 'pl')).toBe(`200${NBSP}ml`);
	});
	it('takes the currency from the data', () => {
		expect(formatMoney(10, 'EUR', 'pl')).toBe(`10,00${NBSP}€`);
	});
	it('uses the format of the other locales', () => {
		expect(formatMoney(120.5, 'PLN', 'en')).toBe(`zł${NBSP}120.50`);
		expect(formatMoney(120.5, 'PLN', 'ru')).toBe(`120,50${NBSP}zł`);
		expect(formatVolume(200, 'ru')).toBe(`200${NBSP}мл`);
		expect(formatVolume(200, 'uk')).toBe(`200${NBSP}мл`);
	});
	it('renders a missing price as a dash and an explicit zero as zero', () => {
		expect(formatMoney(null, 'PLN', 'pl')).toBe(MISSING);
		expect(formatMoney(undefined, 'PLN', 'pl')).toBe(MISSING);
		expect(formatMoney(0, 'PLN', 'pl')).toBe(`0,00${NBSP}zł`);
	});
	it('normalises legacy pack sizes', () => {
		expect(formatPackSize({ variant: '200ml' }, 'pl')).toBe(`200${NBSP}ml`);
		expect(formatPackSize({ variant: '0,2 l' }, 'pl')).toBe(`200${NBSP}ml`);
		expect(formatPackSize({ variant: '40g' }, 'pl')).toBe(`40${NBSP}g`);
		expect(formatPackSize({ variant: '1 szt' }, 'pl')).toBe(`1${NBSP}szt`);
		expect(formatPackSize({ variant: null }, 'pl')).toBeNull();
	});
	it('formats the three reference per-100-ml prices for pl', () => {
		const per100 = `${NBSP}/${NBSP}100${NBSP}ml`;
		expect(formatPricePer100Ml(120.5, { variant: '200 ml' }, 'PLN', 'pl')).toBe(
			`60,25${NBSP}zł${per100}`
		);
		expect(formatPricePer100Ml(120, { variant: '200ml' }, 'PLN', 'pl')).toBe(
			`60,00${NBSP}zł${per100}`
		);
		expect(formatPricePer100Ml(160, { variant: '50 ml' }, 'PLN', 'pl')).toBe(
			`320,00${NBSP}zł${per100}`
		);
	});
	it('hides the per-100-ml line when it does not apply', () => {
		expect(formatPricePer100Ml(100, { variant: '40 g' }, 'PLN', 'pl')).toBeNull();
		expect(formatPricePer100Ml(null, { variant: '200 ml' }, 'PLN', 'pl')).toBeNull();
	});
});
