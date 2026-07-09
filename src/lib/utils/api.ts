import { get } from 'svelte/store';
import { goto } from '$app/navigation';
import { token, logout } from '$lib/stores/auth';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export interface ApiError {
	message: string;
	status: number;
}

export async function authenticatedFetch<T>(
	endpoint: string,
	options: RequestInit = {}
): Promise<T> {
	const currentToken = get(token);

	if (!currentToken) {
		throw { message: 'No authentication token available', status: 401 } satisfies ApiError;
	}

	const headers = new Headers(options.headers);
	headers.set('Authorization', `Bearer ${currentToken}`);
	headers.set('Content-Type', 'application/json');

	const response = await fetch(`${API_BASE}${endpoint}`, {
		...options,
		headers
	});

	if (response.status === 401) {
		// Token expired or revoked: drop the session and go back to login
		logout();
		await goto('/login');
		throw { message: 'Session expired', status: 401 } satisfies ApiError;
	}

	if (!response.ok) {
		const errorText = await response.text().catch(() => 'Unknown error');
		throw { message: errorText, status: response.status } satisfies ApiError;
	}

	// Handle empty responses (e.g., 204 No Content)
	const contentType = response.headers.get('content-type');
	if (!contentType || !contentType.includes('application/json')) {
		return {} as T;
	}

	return response.json();
}

// For endpoints under /api/public that are reachable without a JWT
// (e.g. the access request form on the access-denied page)
export async function publicFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
	const headers = new Headers(options.headers);
	headers.set('Content-Type', 'application/json');

	const response = await fetch(`${API_BASE}${endpoint}`, {
		...options,
		headers
	});

	if (!response.ok) {
		const errorText = await response.text().catch(() => 'Unknown error');
		throw { message: errorText, status: response.status } satisfies ApiError;
	}

	const contentType = response.headers.get('content-type');
	if (!contentType || !contentType.includes('application/json')) {
		return {} as T;
	}

	return response.json();
}
