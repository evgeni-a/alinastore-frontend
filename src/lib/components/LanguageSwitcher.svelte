<script lang="ts">
	import { locale } from 'svelte-i18n';
	import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from '$lib/i18n';
	import { setLocaleCookie } from '$lib/utils/localeCookie';

	let currentLocale = $derived($locale?.slice(0, 2) || DEFAULT_LOCALE);

	function switchLocale(newLocale: string) {
		$locale = newLocale;
		setLocaleCookie(newLocale);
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
