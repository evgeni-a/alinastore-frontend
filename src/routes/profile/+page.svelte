<script lang="ts">
	import { onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import { Card, Button, Input, Label, Alert } from 'flowbite-svelte';
	import { authenticatedFetch, type ApiError } from '$lib/utils/api';
	import { user } from '$lib/stores/auth';
	import type { ClientProfile } from '$lib/types';

	let name = $state('');
	let email = $state('');
	let phone = $state('');
	let loading = $state(true);
	let saving = $state(false);
	let error = $state<string | null>(null);
	let successMessage = $state<string | null>(null);

	onMount(async () => {
		try {
			const data = await authenticatedFetch<ClientProfile>('/client/profile');
			name = data.name ?? $user?.name ?? '';
			email = data.email;
			phone = data.phone ?? '';
		} catch {
			// Fall back to JWT claims so the form is still usable
			name = $user?.name ?? '';
			email = $user?.email ?? '';
		} finally {
			loading = false;
		}
	});

	async function updateProfile() {
		if (!name.trim()) {
			error = $_('profile.nameRequired');
			return;
		}

		const digits = phone.replace(/[\s-]/g, '');
		if (!digits) {
			error = $_('profile.phoneRequired');
			return;
		}
		if (!/^\d{9}$/.test(digits)) {
			error = $_('profile.phoneInvalid');
			return;
		}

		saving = true;
		error = null;
		successMessage = null;

		try {
			await authenticatedFetch('/client/profile', {
				method: 'PUT',
				body: JSON.stringify({ name: name.trim(), phone: digits })
			});
			phone = digits;
			successMessage = $_('profile.updateSuccess');
		} catch (err) {
			const apiError = err as ApiError;
			error = apiError.message || $_('profile.updateError');
		} finally {
			saving = false;
		}
	}

	function handleSubmit(e: Event) {
		e.preventDefault();
		updateProfile();
	}
</script>

<div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
	<h1 class="text-3xl font-bold text-gray-900 mb-8">{$_('profile.title')}</h1>

	{#if error}
		<Alert color="red" class="mb-4">
			{error}
		</Alert>
	{/if}

	{#if successMessage}
		<Alert color="green" class="mb-4">
			{successMessage}
		</Alert>
	{/if}

	{#if loading}
		<div class="text-center py-12">
			<p class="text-gray-600">{$_('common.loading')}</p>
		</div>
	{:else}
		<Card class="max-w-none">
			<form onsubmit={handleSubmit} class="space-y-6">
				<div>
					<Label for="email" class="mb-2">{$_('profile.email')}</Label>
					<Input id="email" type="email" value={email} disabled class="bg-gray-50" />
					<p class="mt-1 text-sm text-gray-500">{$_('profile.emailNote')}</p>
				</div>

				<div>
					<Label for="name" class="mb-2">{$_('profile.name')}</Label>
					<Input id="name" type="text" bind:value={name} required placeholder={$_('profile.name')} />
				</div>

				<div>
					<Label for="phone" class="mb-2">{$_('profile.phone')}</Label>
					<Input id="phone" type="tel" bind:value={phone} required placeholder="501234567" />
					<p class="mt-1 text-sm text-gray-500">{$_('profile.phoneHint')}</p>
				</div>

				<p class="text-sm text-gray-500">
					{$_('profile.privacyNotice')}
					<a href="/privacy" class="text-pink-700 underline">{$_('footer.privacy')}</a>
				</p>

				<div class="flex justify-end gap-4">
					<Button type="submit" color="primary" disabled={saving}>
						{saving ? $_('common.loading') : $_('profile.updateProfile')}
					</Button>
				</div>
			</form>
		</Card>
	{/if}
</div>
