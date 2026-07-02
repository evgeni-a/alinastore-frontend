<script lang="ts">
	import { locale } from 'svelte-i18n';
	import { SUPPORTED_LOCALES } from '$lib/i18n';

	let currentLocale = $derived($locale?.slice(0, 2) || 'en');

	function switchLocale(newLocale: string) {
		$locale = newLocale;
		if (typeof window !== 'undefined') {
			localStorage.setItem('locale', newLocale);
		}
	}
</script>

<div class="flex gap-1">
	{#each SUPPORTED_LOCALES as localeOption (localeOption)}
		<button
			type="button"
			class="px-2 py-1 text-xs font-medium rounded-md transition-colors {currentLocale ===
			localeOption
				? 'bg-pink-600 text-white'
				: 'bg-gray-100 text-gray-700 hover:bg-gray-200'}"
			onclick={() => switchLocale(localeOption)}
		>
			{localeOption.toUpperCase()}
		</button>
	{/each}
</div>
