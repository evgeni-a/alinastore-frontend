<script lang="ts">
	import { _ } from 'svelte-i18n';

	let {
		value,
		min = 1,
		id,
		onchange
	}: {
		value: number;
		min?: number;
		id?: string;
		onchange: (value: number) => void;
	} = $props();

	function set(newValue: number) {
		onchange(Math.max(min, Math.floor(newValue) || min));
	}
</script>

<div class="inline-flex items-stretch rounded-lg border border-gray-300 overflow-hidden bg-white">
	<button
		type="button"
		aria-label={$_('common.decreaseQuantity')}
		class="px-3 text-gray-700 bg-gray-100 hover:bg-gray-200 font-semibold transition-colors"
		onclick={() => set(value - 1)}
	>
		−
	</button>
	<input
		{id}
		type="number"
		{min}
		{value}
		class="w-12 border-0 p-1 text-center text-sm focus:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
		onchange={(e) => set(parseInt((e.target as HTMLInputElement).value))}
	/>
	<button
		type="button"
		aria-label={$_('common.increaseQuantity')}
		class="px-3 text-gray-700 bg-gray-100 hover:bg-gray-200 font-semibold transition-colors"
		onclick={() => set(value + 1)}
	>
		+
	</button>
</div>
