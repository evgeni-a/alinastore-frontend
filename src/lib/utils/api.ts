import { get } from 'svelte/store';
import { token } from '$lib/stores/auth';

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

	console.log('[API] Request:', `${API_BASE}${endpoint}`);
	console.log('[API] Token present:', !!currentToken);

	if (!currentToken) {
		throw new Error('No authentication token available');
	}

	const headers = new Headers(options.headers);
	headers.set('Authorization', `Bearer ${currentToken}`);
	headers.set('Content-Type', 'application/json');

	const response = await fetch(`${API_BASE}${endpoint}`, {
		...options,
		headers
	});

	console.log('[API] Response status:', response.status);
	console.log('[API] Response content-type:', response.headers.get('content-type'));

	if (!response.ok) {
		const errorText = await response.text().catch(() => 'Unknown error');
		console.log('[API] Error response:', errorText);
		const error: ApiError = {
			message: errorText,
			status: response.status
		};
		throw error;
	}

	// Handle empty responses (e.g., 204 No Content)
	const contentType = response.headers.get('content-type');
	if (!contentType || !contentType.includes('application/json')) {
		console.log('[API] Non-JSON response, returning empty object');
		return {} as T;
	}

	const data = await response.json();
	console.log('[API] Response data:', data);
	return data;
}
