<script lang="ts">
	import { _, isLoading } from 'svelte-i18n';
</script>

{#if !$isLoading}
	<div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
		<h1 class="text-3xl font-bold text-gray-900 mb-6">{$_('privacy.title')}</h1>
		<div class="bg-white rounded-lg shadow p-8 space-y-6 text-gray-700">
			<p>{$_('privacy.intro')}</p>
			<div>
				<h2 class="text-xl font-semibold text-gray-900 mb-2">{$_('privacy.dataTitle')}</h2>
				<p>{$_('privacy.dataText')}</p>
			</div>
			<div>
				<h2 class="text-xl font-semibold text-gray-900 mb-2">{$_('privacy.useTitle')}</h2>
				<p>{$_('privacy.useText')}</p>
			</div>
			<div>
				<h2 class="text-xl font-semibold text-gray-900 mb-2">{$_('privacy.deleteTitle')}</h2>
				<p>{$_('privacy.deleteText')}</p>
			</div>
		</div>
	</div>
{/if}
