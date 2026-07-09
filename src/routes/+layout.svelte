<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { init, logout, user, token, isAuthenticated } from '$lib/stores/auth';
	import { cartCount, refreshCartCount } from '$lib/stores/cart';
	import LanguageSwitcher from '$lib/components/LanguageSwitcher.svelte';
	import CookieConsent from '$lib/components/CookieConsent.svelte';
	import { _, isLoading } from 'svelte-i18n';
	import '$lib/i18n';
	import '../app.css';

	let { children } = $props();

	const PUBLIC_PATHS = ['/login', '/privacy', '/cookies'];

	let currentUser = $derived($user);
	// Derive from the reactive token store, not isAuthenticated(): a plain
	// localStorage read has no reactive dependencies, so the header would not
	// appear right after the SPA login redirect (only after a full refresh)
	let isAuth = $derived($token !== null);
	let currentPath = $derived($page.url.pathname);

	let isPublicPath = $derived(
		PUBLIC_PATHS.includes(currentPath) || currentPath.startsWith('/oauth2')
	);

	let showFullHeader = $derived(
		isAuth && !currentPath.startsWith('/oauth2') && currentPath !== '/login'
	);
	// Reduced header (logo + language switcher only) for unauthenticated entry pages
	let showTrimmedHeader = $derived(
		currentPath === '/login' || currentPath === '/oauth2/access-denied'
	);

	const navLinks = [
		{ href: '/catalog', key: 'nav.catalog' },
		{ href: '/orders', key: 'nav.orders' },
		{ href: '/profile', key: 'nav.profile' }
	];

	onMount(() => {
		init();

		if (!isAuthenticated() && !isPublicPath) {
			goto('/login');
		}
	});

	// Runs on session restore (init) and right after OAuth login on this
	// layout instance — keeps the cart badge in sync without a page refresh
	$effect(() => {
		if (isAuth) {
			refreshCartCount();
		}
	});

	async function handleLogout() {
		logout();
		await goto('/login');
	}
</script>

<svelte:head>
	<link rel="icon" href="/favicon.svg" />
</svelte:head>

<div class="min-h-screen flex flex-col bg-gray-50">
	{#if (showFullHeader || showTrimmedHeader) && !$isLoading}
		<header class="bg-white shadow-sm border-b border-gray-200">
			<nav class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div class="flex flex-wrap justify-between items-center gap-y-2 py-3 sm:h-16 sm:py-0">
					<div class="flex items-center gap-6">
						<a
							href={showFullHeader ? '/catalog' : '/login'}
							class="text-xl font-semibold text-pink-700">Alina Store</a
						>
						{#if showFullHeader}
							<div class="hidden md:flex items-center gap-4">
								{#each navLinks as link (link.href)}
									<a
										href={link.href}
										class="text-sm font-medium transition-colors {currentPath === link.href
											? 'text-pink-700'
											: 'text-gray-600 hover:text-gray-900'}"
									>
										{$_(link.key)}
									</a>
								{/each}
							</div>
						{/if}
					</div>
					<div class="flex items-center gap-4">
						{#if showFullHeader}
							<a
								href="/cart"
								class="relative flex items-center text-gray-600 hover:text-gray-900"
								aria-label={$_('nav.cart')}
							>
								<svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
									<path
										stroke-linecap="round"
										stroke-linejoin="round"
										stroke-width="2"
										d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.3 4.6a1 1 0 00.9 1.4h12M16 21a1 1 0 100-2 1 1 0 000 2zm-8 0a1 1 0 100-2 1 1 0 000 2z"
									/>
								</svg>
								{#if $cartCount > 0}
									<span
										class="absolute -top-2 -right-2 bg-pink-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center"
									>
										{$cartCount}
									</span>
								{/if}
							</a>
							{#if currentUser}
								<span class="hidden sm:inline text-sm text-gray-700">{currentUser.name}</span>
							{/if}
						{/if}
						<LanguageSwitcher />
						{#if showFullHeader}
							<button
								type="button"
								class="px-3 py-1.5 text-sm font-medium rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
								onclick={handleLogout}
							>
								{$_('common.logout')}
							</button>
						{/if}
					</div>
				</div>
				{#if showFullHeader}
					<div class="flex md:hidden items-center gap-4 pb-3">
						{#each navLinks as link (link.href)}
							<a
								href={link.href}
								class="text-sm font-medium {currentPath === link.href
									? 'text-pink-700'
									: 'text-gray-600'}"
							>
								{$_(link.key)}
							</a>
						{/each}
					</div>
				{/if}
			</nav>
		</header>
	{/if}

	<main class="flex-1">
		{@render children()}
	</main>

	{#if !$isLoading}
		<footer class="bg-white border-t border-gray-200 py-4">
			<div
				class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-gray-500"
			>
				<span>Alina Store</span>
				<div class="flex gap-4">
					<a href="/privacy" class="hover:text-gray-900">{$_('footer.privacy')}</a>
					<a href="/cookies" class="hover:text-gray-900">{$_('footer.cookies')}</a>
				</div>
			</div>
		</footer>
		<CookieConsent />
	{/if}
</div>
