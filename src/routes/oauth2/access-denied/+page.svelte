<script lang="ts">
	import { _, isLoading } from 'svelte-i18n';
	import { Card } from 'flowbite-svelte';
</script>

{#if $isLoading}
	<div class="flex items-center justify-center min-h-screen">
		<div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
	</div>
{:else}
<div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
	<Card class="text-center">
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
			<a
				href="/login"
				class="text-blue-600 hover:underline"
			>
				{$_('accessDenied.backToLogin')}
			</a>
		</div>
	</Card>
</div>
{/if}
