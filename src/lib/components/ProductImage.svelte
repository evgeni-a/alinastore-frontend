<script lang="ts">
	import { _ } from 'svelte-i18n';

	// One solid photo area for every product. Use it with a square frame: the square studio
	// shots then fill it edge to edge, while tall bottles, low jars and tubes are fitted whole
	// (object-contain, no cropping or distortion). The soft tint plus multiply blending merges
	// white/transparent photo backgrounds into the frame and keeps white packaging visible.
	let {
		src,
		alt,
		class: frameClass = '',
		eager = false
	}: {
		src: string | null;
		alt: string;
		class?: string;
		eager?: boolean;
	} = $props();

	let failedSrc = $state<string | null>(null);
	// Square studio shots bring their own margins and fill the frame; tightly cropped
	// tall/wide packshots get breathing room so they do not touch the edges
	let tightCrop = $state(false);

	function onload(event: Event) {
		const img = event.currentTarget as HTMLImageElement;
		const ratio = img.naturalWidth / img.naturalHeight;
		tightCrop = ratio < 0.9 || ratio > 1.1;
	}
	let showImage = $derived(src !== null && failedSrc !== src);
</script>

<div class="relative overflow-hidden bg-[#f1edea] {frameClass}">
	{#if showImage}
		<img
			{src}
			{alt}
			loading={eager ? 'eager' : 'lazy'}
			decoding="async"
			class="absolute inset-0 h-full w-full object-contain mix-blend-multiply {tightCrop
				? 'p-[7%]'
				: ''}"
			{onload}
			onerror={() => (failedSrc = src)}
		/>
	{:else}
		<div
			class="absolute inset-0 flex items-center justify-center text-[#cdbfb8]"
			role="img"
			aria-label={$_('catalog.noImage')}
		>
			<svg class="h-10 w-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="1.5"
					d="M9 3h6v3l1.5 2.5V19a2 2 0 01-2 2h-5a2 2 0 01-2-2V8.5L9 6V3zM7.5 12h9"
				/>
			</svg>
		</div>
	{/if}
</div>
