import type { Product, ProductCategory, ProductTranslation, Sku } from '$lib/types';
import { resolveVolumeMl } from './volume';

export interface LocalizedProduct {
	// Name to show in the current language (falls back to the original name)
	name: string;
	purpose: string | null;
	description: string | null;
	usage: string | null;
	// Original packaging name when it differs from the shown one
	originalName: string | null;
}

function pickTranslation(
	translations: Record<string, ProductTranslation> | undefined,
	locale: string
): ProductTranslation | undefined {
	if (!translations) return undefined;
	return translations[locale] ?? translations[locale.slice(0, 2)];
}

/** Localized texts of a product; missing translations fall back to the original name. */
export function localizeProduct(
	product: { name: string; translations?: Record<string, ProductTranslation> },
	locale: string
): LocalizedProduct {
	const tr = pickTranslation(product.translations, locale);
	const name = tr?.name?.trim() || product.name;
	return {
		name,
		purpose: tr?.purpose?.trim() || null,
		description: tr?.description?.trim() || null,
		usage: tr?.usage?.trim() || null,
		originalName: name !== product.name ? product.name : null
	};
}

/** SKUs ordered by pack volume (unknown volumes last), then by price. */
export function sortedSkus(product: Product): Sku[] {
	return [...(product.skus ?? [])].sort((a, b) => {
		const va = resolveVolumeMl(a) ?? Number.POSITIVE_INFINITY;
		const vb = resolveVolumeMl(b) ?? Number.POSITIVE_INFINITY;
		return va - vb || a.price - b.price;
	});
}

/** Lowest price among the product's variants — used for sorting by price. */
export function lowestPrice(product: Product): number {
	return Math.min(...product.skus.map((sku) => sku.price));
}

/** Stable filter value of a category: its code, or the id for ad-hoc categories. */
export function categoryKey(category: ProductCategory): string {
	return category.code || category.id;
}

/** Everything a customer may type to find the product, lower-cased. */
export function searchText(product: Product): string {
	const names = Object.values(product.translations ?? {}).map((tr) => tr.name);
	return [product.name, ...names, product.brand?.name, product.line?.name]
		.filter(Boolean)
		.join(' ')
		.toLowerCase();
}

// INCI lists are written in Latin script; anything else is a descriptive ingredient list
export function looksLikeInci(text: string): boolean {
	return !/[а-яёіїєґ]/i.test(text);
}
