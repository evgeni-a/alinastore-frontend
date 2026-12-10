<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { init, logout, user, token, isAuthenticated } from '$lib/stores/auth';
	import { cartCount, refreshCartCount } from '$lib/stores/cart';
	import LanguageSwitcher from '$lib/components/LanguageSwitcher.svelte';
	import Menu from '$lib/components/Menu.svelte';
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

	// Directly reachable on desktop; the mobile menu additionally holds profile and logout
	const primaryLinks = [
		{ href: '/catalog', key: 'nav.catalog' },
		{ href: '/orders', key: 'nav.orders' }
	];
	const mobileLinks = [...primaryLinks, { href: '/profile', key: 'nav.profile' }];

	function isActive(href: string): boolean {
		if (href === '/catalog') return currentPath === href || currentPath.startsWith('/product/');
		return currentPath === href;
	}

	const iconButton =
		'inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600';
	const menuItem =
		'flex min-h-11 w-full items-center px-4 text-left text-sm hover:bg-gray-50 focus:bg-gray-100 focus:outline-none';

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
		<header class="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
			<nav
				class="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 lg:px-8"
				aria-label={$_('nav.mainNavigation')}
			>
				<div class="flex min-w-0 items-center gap-6">
					<a
						href={showFullHeader ? '/catalog' : '/login'}
						class="whitespace-nowrap text-lg font-semibold text-pink-700 sm:text-xl">Alina Store</a
					>
					{#if showFullHeader}
						<div class="hidden items-center gap-5 md:flex">
							{#each primaryLinks as link (link.href)}
								<a
									href={link.href}
									aria-current={isActive(link.href) ? 'page' : undefined}
									class="text-sm font-medium transition-colors {isActive(link.href)
										? 'text-pink-700'
										: 'text-gray-600 hover:text-gray-900'}"
								>
									{$_(link.key)}
								</a>
							{/each}
						</div>
					{/if}
				</div>
				<div class="flex shrink-0 items-center gap-0.5 sm:gap-2">
					<LanguageSwitcher />
					{#if showFullHeader}
						<a
							href="/cart"
							class="relative {iconButton}"
							aria-label={$_('nav.cartWithCount', { values: { count: $cartCount } })}
							aria-current={currentPath === '/cart' ? 'page' : undefined}
						>
							<svg
								class="h-6 w-6"
								fill="none"
								viewBox="0 0 24 24"
								stroke="currentColor"
								aria-hidden="true"
							>
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									stroke-width="2"
									d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.3 4.6a1 1 0 00.9 1.4h12M16 21a1 1 0 100-2 1 1 0 000 2zm-8 0a1 1 0 100-2 1 1 0 000 2z"
								/>
							</svg>
							{#if $cartCount > 0}
								<span
									data-testid="cart-count"
									class="absolute right-0 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-pink-600 px-1 text-xs font-bold leading-none text-white"
									aria-hidden="true"
								>
									{$cartCount > 99 ? '99+' : $cartCount}
								</span>
							{/if}
						</a>

						<!-- Desktop: account menu with profile and logout -->
						<div class="hidden md:block">
							<Menu
								id="user-menu"
								label={$_('nav.account')}
								buttonClass="inline-flex h-11 max-w-56 items-center gap-2 rounded-lg px-2 text-sm font-medium text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600"
							>
								{#snippet trigger()}
									<svg
										class="h-6 w-6 shrink-0 text-gray-500"
										fill="none"
										viewBox="0 0 24 24"
										stroke="currentColor"
										aria-hidden="true"
									>
										<path
											stroke-linecap="round"
											stroke-linejoin="round"
											stroke-width="2"
											d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
										/>
									</svg>
									<span class="truncate">{currentUser?.name || $_('nav.account')}</span>
								{/snippet}
								{#snippet children(close)}
									<a
										href="/profile"
										role="menuitem"
										class="{menuItem} text-gray-800"
										onclick={close}>{$_('nav.profile')}</a
									>
									<button
										type="button"
										role="menuitem"
										class="{menuItem} text-gray-800"
										onclick={() => {
											close();
											handleLogout();
										}}>{$_('common.logout')}</button
									>
								{/snippet}
							</Menu>
						</div>

						<!-- Mobile: everything in one menu -->
						<div class="md:hidden">
							<Menu id="mobile-menu" label={$_('nav.menu')} buttonClass={iconButton} panelClass="w-64">
								{#snippet trigger(open)}
									<svg
										class="h-6 w-6"
										fill="none"
										viewBox="0 0 24 24"
										stroke="currentColor"
										aria-hidden="true"
									>
										<path
											stroke-linecap="round"
											stroke-linejoin="round"
											stroke-width="2"
											d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'}
										/>
									</svg>
								{/snippet}
								{#snippet children(close)}
									{#if currentUser?.name}
										<p class="truncate border-b border-gray-100 px-4 pb-2 pt-1 text-xs text-gray-500">
											{currentUser.name}
										</p>
									{/if}
									{#each mobileLinks as link (link.href)}
										<a
											href={link.href}
											role="menuitem"
											aria-current={isActive(link.href) ? 'page' : undefined}
											class="{menuItem} {isActive(link.href)
												? 'font-semibold text-pink-700'
												: 'text-gray-800'}"
											onclick={close}>{$_(link.key)}</a
										>
									{/each}
									<button
										type="button"
										role="menuitem"
										class="{menuItem} border-t border-gray-100 text-gray-800"
										onclick={() => {
											close();
											handleLogout();
										}}>{$_('common.logout')}</button
									>
								{/snippet}
							</Menu>
						</div>
					{/if}
				</div>
			</nav>
		</header>
	{/if}

	<main class="flex-1">
		<!-- Pages call $_() right away: rendering them before the locale messages are loaded
		     throws in svelte-i18n and leaves a blank page (seen on direct loads of /orders, /cart) -->
		{#if $isLoading}
			<div class="flex justify-center py-16" aria-busy="true">
				<div class="h-10 w-10 animate-spin rounded-full border-b-2 border-pink-600"></div>
			</div>
		{:else}
			{@render children()}
		{/if}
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
