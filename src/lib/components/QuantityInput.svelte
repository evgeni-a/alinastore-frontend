<script lang="ts">
	import { _ } from 'svelte-i18n';

	let {
		value,
		min = 1,
		id,
		label,
		onchange
	}: {
		value: number;
		min?: number;
		id?: string;
		label?: string;
		onchange: (value: number) => void;
	} = $props();

	function set(newValue: number) {
		onchange(Math.max(min, Math.floor(newValue) || min));
	}

	const stepButton =
		'flex w-10 shrink-0 items-center justify-center text-lg font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors disabled:text-gray-400 disabled:hover:bg-gray-100';
</script>

<div
	class="inline-flex h-11 shrink-0 items-stretch overflow-hidden rounded-lg border border-gray-300 bg-white"
>
	<button
		type="button"
		aria-label={$_('common.decreaseQuantity')}
		class={stepButton}
		disabled={value <= min}
		onclick={() => set(value - 1)}
	>
		−
	</button>
	<input
		{id}
		type="number"
		inputmode="numeric"
		{min}
		{value}
		aria-label={label ?? $_('catalog.quantity')}
		class="w-11 border-0 p-1 text-center text-sm font-medium text-gray-900 focus:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
		onchange={(e) => set(parseInt((e.target as HTMLInputElement).value))}
	/>
	<button
		type="button"
		aria-label={$_('common.increaseQuantity')}
		class={stepButton}
		onclick={() => set(value + 1)}
	>
		+
	</button>
</div>
