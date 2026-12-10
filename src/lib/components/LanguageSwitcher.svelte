<script lang="ts">
	import { locale, _ } from 'svelte-i18n';
	import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from '$lib/i18n';
	import { setLocaleCookie } from '$lib/utils/localeCookie';
	import Menu from './Menu.svelte';

	// Language names are shown in their own language, regardless of the current one
	const LOCALE_NAMES: Record<string, string> = {
		pl: 'Polski',
		en: 'English',
		uk: 'Українська',
		ru: 'Русский'
	};

	let currentLocale = $derived($locale?.slice(0, 2) || DEFAULT_LOCALE);

	// Switching only changes the UI language: the user stays on the current page
	function switchLocale(newLocale: string) {
		$locale = newLocale;
		setLocaleCookie(newLocale);
	}
</script>

<Menu
	id="language-menu"
	label={$_('nav.language', {
		values: { name: LOCALE_NAMES[currentLocale] ?? currentLocale }
	})}
	buttonClass="inline-flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600"
	panelClass="w-44"
>
	{#snippet trigger(open)}
		<span aria-hidden="true">{currentLocale.toUpperCase()}</span>
		<svg
			class="h-4 w-4 text-gray-500 transition-transform {open ? 'rotate-180' : ''}"
			viewBox="0 0 20 20"
			fill="currentColor"
			aria-hidden="true"
		>
			<path
				fill-rule="evenodd"
				d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
				clip-rule="evenodd"
			/>
		</svg>
	{/snippet}
	{#snippet children(close)}
		{#each SUPPORTED_LOCALES as option (option)}
			<button
				type="button"
				role="menuitemradio"
				aria-checked={currentLocale === option}
				lang={option}
				class="flex min-h-11 w-full items-center justify-between gap-3 px-4 text-left text-sm hover:bg-gray-50 focus:bg-gray-100 focus:outline-none {currentLocale ===
				option
					? 'font-semibold text-pink-700'
					: 'text-gray-800'}"
				onclick={() => {
					switchLocale(option);
					close();
				}}
			>
				{LOCALE_NAMES[option] ?? option.toUpperCase()}
				{#if currentLocale === option}
					<svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
						<path
							fill-rule="evenodd"
							d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4l3.8 3.79 6.8-6.8a1 1 0 011.4 0z"
							clip-rule="evenodd"
						/>
					</svg>
				{/if}
			</button>
		{/each}
	{/snippet}
</Menu>
