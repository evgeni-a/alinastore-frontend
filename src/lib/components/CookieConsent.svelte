<script lang="ts">
	import { onMount } from 'svelte';
	import { _ } from 'svelte-i18n';

	const CONSENT_KEY = 'cookiesAccepted';

	let visible = $state(false);

	onMount(() => {
		visible = localStorage.getItem(CONSENT_KEY) !== 'true';
	});

	function accept() {
		localStorage.setItem(CONSENT_KEY, 'true');
		visible = false;
	}
</script>

{#if visible}
	<div class="fixed bottom-0 inset-x-0 z-50 bg-gray-900 text-white px-4 py-4 shadow-lg">
		<div
			class="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6"
		>
			<p class="text-sm flex-1">{$_('cookieConsent.message')}</p>
			<div class="flex items-center gap-4">
				<a href="/cookies" class="text-sm underline text-gray-300 hover:text-white">
					{$_('cookieConsent.learnMore')}
				</a>
				<button
					type="button"
					class="px-4 py-2 text-sm font-medium rounded-md bg-pink-600 hover:bg-pink-700 transition-colors"
					onclick={accept}
				>
					{$_('cookieConsent.accept')}
				</button>
			</div>
		</div>
	</div>
{/if}
