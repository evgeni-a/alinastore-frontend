// API DTO types matching alinastore-api response shapes

export interface ProductImage {
	url: string;
	isPrimary: boolean;
}

export interface Sku {
	skuId: string;
	variant: string | null;
	price: number;
	recommendedPrice?: number | null;
	allowedNotPro?: boolean;
	images?: ProductImage[];
}

export interface Product {
	id: string;
	name: string;
	skus: Sku[];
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
