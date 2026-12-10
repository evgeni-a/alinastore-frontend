<script lang="ts">
	import type { Snippet } from 'svelte';
	import { tick } from 'svelte';

	// Accessible dropdown menu: the trigger toggles it, arrow keys move between items,
	// Escape closes it and returns focus to the trigger, clicking outside closes it.
	let {
		id,
		label,
		buttonClass = '',
		panelClass = 'w-56',
		trigger,
		children
	}: {
		id: string;
		label: string;
		buttonClass?: string;
		panelClass?: string;
		trigger: Snippet<[boolean]>;
		children: Snippet<[() => void]>;
	} = $props();

	let open = $state(false);
	let root: HTMLDivElement | undefined = $state();
	let button: HTMLButtonElement | undefined = $state();
	let panel: HTMLDivElement | undefined = $state();

	function items(): HTMLElement[] {
		return Array.from(panel?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
	}

	async function openMenu(focusLast = false) {
		open = true;
		await tick();
		const all = items();
		// Start on the current choice (e.g. the active language) when there is one
		const current = all.find((el) => el.getAttribute('aria-checked') === 'true');
		(focusLast ? all[all.length - 1] : (current ?? all[0]))?.focus();
	}

	function close(returnFocus = false) {
		if (!open) return;
		open = false;
		if (returnFocus) button?.focus();
	}

	function onButtonKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			openMenu(event.key === 'ArrowUp');
		}
	}

	function onPanelKeydown(event: KeyboardEvent) {
		const all = items();
		const index = all.indexOf(document.activeElement as HTMLElement);
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			all[(index + 1) % all.length]?.focus();
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			all[(index - 1 + all.length) % all.length]?.focus();
		} else if (event.key === 'Home') {
			event.preventDefault();
			all[0]?.focus();
		} else if (event.key === 'End') {
			event.preventDefault();
			all[all.length - 1]?.focus();
		} else if (event.key === 'Tab') {
			// Let focus move on naturally, but do not leave the menu hanging open
			close();
		}
	}

	function onWindowKeydown(event: KeyboardEvent) {
		if (open && event.key === 'Escape') {
			event.preventDefault();
			close(true);
		}
	}

	function onWindowPointerdown(event: PointerEvent) {
		if (open && root && !root.contains(event.target as Node)) close();
	}
</script>

<svelte:window onkeydown={onWindowKeydown} onpointerdown={onWindowPointerdown} />

<div class="relative" bind:this={root}>
	<button
		bind:this={button}
		type="button"
		class={buttonClass}
		aria-haspopup="menu"
		aria-expanded={open}
		aria-controls={id}
		aria-label={label}
		onclick={() => (open ? close() : openMenu())}
		onkeydown={onButtonKeydown}
	>
		{@render trigger(open)}
	</button>
	{#if open}
		<div
			bind:this={panel}
			{id}
			role="menu"
			tabindex="-1"
			aria-label={label}
			class="absolute right-0 top-full z-50 mt-2 rounded-xl border border-gray-200 bg-white py-1.5 shadow-lg focus:outline-none {panelClass}"
			onkeydown={onPanelKeydown}
		>
			{@render children(() => close(true))}
		</div>
	{/if}
</div>
