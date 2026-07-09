<script lang="ts">
	import { page } from '$app/stores';
	import { _, isLoading } from 'svelte-i18n';
	import { Card, Button, Input, Textarea, Checkbox, Label, Alert } from 'flowbite-svelte';
	import { publicFetch, type ApiError } from '$lib/utils/api';

	// Email is appended by the backend redirect; fall back to manual entry if absent
	const emailFromRedirect = $page.url.searchParams.get('email');
	let email = $state(emailFromRedirect ?? '');
	let phone = $state('');
	let message = $state('');
	let gdprConsent = $state(false);
	let policyConsent = $state(false);
	let cookieConsent = $state(false);
	let sending = $state(false);
	let sent = $state(false);
	let error = $state<string | null>(null);

	let canSubmit = $derived(
		!sending &&
			email.trim() !== '' &&
			phone.trim() !== '' &&
			gdprConsent &&
			policyConsent &&
			cookieConsent
	);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!canSubmit) return;
		sending = true;
		error = null;
		try {
			await publicFetch('/public/access-request', {
				method: 'POST',
				body: JSON.stringify({
					email: email.trim(),
					phone: phone.trim(),
					message: message.trim(),
					gdprConsent,
					policyConsent,
					cookieConsent
				})
			});
			sent = true;
			// Cookie consent was explicitly given, no need to show the banner again
			localStorage.setItem('cookiesAccepted', 'true');
		} catch (err) {
			const apiError = err as ApiError;
			error = apiError.status === 429 ? 'rateLimited' : 'requestError';
		} finally {
			sending = false;
		}
	}
</script>

{#if $isLoading}
	<div class="flex items-center justify-center min-h-screen">
		<div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
	</div>
{:else}
<div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
	<Card class="text-center max-w-none">
		<div class="mb-6">
			<svg
				class="mx-auto h-24 w-24 text-red-400"
				fill="none"
				viewBox="0 0 24 24"
				stroke="currentColor"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="2"
					d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
				/>
			</svg>
		</div>

		<h1 class="text-3xl font-bold text-gray-900 mb-4">
			{$_('accessDenied.title')}
		</h1>

		<p class="text-lg text-gray-600 mb-6">
			{$_('accessDenied.message')}
		</p>

		<div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
			<p class="text-yellow-800">
				{$_('accessDenied.contactAdmin')}
			</p>
		</div>

		<div class="mt-8">
			<a href="/login" class="text-blue-600 hover:underline">
				{$_('accessDenied.backToLogin')}
			</a>
		</div>
	</Card>

	<Card class="max-w-none">
		<h2 class="text-xl font-semibold text-gray-900 mb-4">
			{$_('accessDenied.requestTitle')}
		</h2>

		{#if sent}
			<Alert color="green">
				{$_('accessDenied.requestSent')}
			</Alert>
		{:else}
			<form class="space-y-4 text-left" onsubmit={submit}>
				<div>
					<Label for="access-email" class="mb-1">{$_('accessDenied.emailLabel')}</Label>
					<Input
						id="access-email"
						type="email"
						bind:value={email}
						readonly={emailFromRedirect !== null}
						required
					/>
				</div>

				<div>
					<Label for="access-phone" class="mb-1">{$_('accessDenied.phoneLabel')}</Label>
					<Input id="access-phone" type="tel" bind:value={phone} required />
				</div>

				<div>
					<Label for="access-message" class="mb-1">{$_('accessDenied.messageLabel')}</Label>
					<Textarea id="access-message" rows={3} bind:value={message} class="w-full" />
				</div>

				<div class="space-y-2">
					<Checkbox bind:checked={gdprConsent} required>
						<span class="text-sm text-gray-700">
							{$_('accessDenied.consentGdpr')}
							<a href="/privacy" target="_blank" class="text-blue-600 underline">
								{$_('accessDenied.consentLinkPrivacy')}
							</a>
						</span>
					</Checkbox>
					<Checkbox bind:checked={policyConsent} required>
						<span class="text-sm text-gray-700">
							{$_('accessDenied.consentPolicy')}
							<a href="/privacy" target="_blank" class="text-blue-600 underline">
								{$_('accessDenied.consentLinkPrivacy')}
							</a>
						</span>
					</Checkbox>
					<Checkbox bind:checked={cookieConsent} required>
						<span class="text-sm text-gray-700">
							{$_('accessDenied.consentCookies')}
							<a href="/cookies" target="_blank" class="text-blue-600 underline">
								{$_('accessDenied.consentLinkCookies')}
							</a>
						</span>
					</Checkbox>
				</div>

				{#if error}
					<Alert color="red">
						{$_(`accessDenied.${error}`)}
					</Alert>
				{/if}

				<Button type="submit" disabled={!canSubmit}>
					{$_('accessDenied.submitRequest')}
				</Button>
			</form>
		{/if}
	</Card>
</div>
{/if}
