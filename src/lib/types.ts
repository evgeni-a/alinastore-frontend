// API DTO types matching alinastore-api response shapes

export interface ProductImage {
	url: string;
	isPrimary: boolean;
}

export interface Sku {
	skuId: string;
	// Free-text pack size ("200ml", "40 g", "5x5 ml"); see utils/volume.ts
	variant: string | null;
	// Structured pack volume in ml; preferred over parsing `variant` when the API provides it
	volumeMl?: number | null;
	price: number;
	recommendedPrice?: number | null;
	allowedNotPro?: boolean;
	images?: ProductImage[];
	skuCode?: string | null;
	// True when the price is the customer's own (client group) price, not the default one
	personalPrice?: boolean;
}

export interface NamedRef {
	id: string;
	name: string;
}

export interface ProductCategory {
	id: string;
	name: string;
	// Stable code used for translated labels (productTypes.<code>); null for ad-hoc categories
	code?: string | null;
}

export interface ProductTranslation {
	name: string;
	purpose?: string | null;
	description?: string | null;
	usage?: string | null;
}

export interface Product {
	id: string;
	// Original name as printed on the packaging
	name: string;
	skus: Sku[];
	brand?: NamedRef | null;
	line?: NamedRef | null;
	categories?: ProductCategory[];
	// Keyed by locale code
	translations?: Record<string, ProductTranslation>;
	currency?: string;
	// Only present in the product details response
	description?: string | null;
	ingredients?: string | null;
}

export type OrderStatus = 'DRAFT' | 'NEW' | 'SUBMITTED' | 'PROCESSING' | 'COMPLETED' | 'CANCELLED';

export interface OrderItem {
	id: string;
	skuId: string;
	productName: string;
	variant: string | null;
	quantity: number;
	price: number;
	total: number;
}

export interface Order {
	id: string;
	userId: string;
	status: OrderStatus;
	total: number;
	submittedAt: string | null;
	items: OrderItem[];
	currency?: string;
}

export type ReorderLineStatus = 'AVAILABLE' | 'PRICE_CHANGED' | 'UNAVAILABLE';

export interface ReorderLine {
	skuId: string;
	productId: string;
	productName: string;
	variant: string | null;
	quantity: number;
	originalPrice: number;
	// null = cannot be ordered today
	currentPrice: number | null;
	personalPrice: boolean;
	cartQuantity: number;
	status: ReorderLineStatus;
	translations?: Record<string, ProductTranslation>;
}

export interface ReorderPreview {
	orderId: string;
	currency: string;
	lines: ReorderLine[];
	total: number;
}

export interface ReorderResult {
	cart: Order;
	addedLines: number;
	skippedLines: number;
}

export interface OrderConfirmation {
	orderId: string;
	message: string;
}

export interface ClientProfile {
	name: string | null;
	email: string;
	phone: string | null;
	privacyAccepted: boolean;
}

export function primaryImage(sku: Sku): string | null {
	const images = sku.images ?? [];
	if (images.length === 0) return null;
	return (images.find((img) => img.isPrimary) ?? images[0]).url;
}
