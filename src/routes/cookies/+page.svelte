<script lang="ts">
	import { _, isLoading } from 'svelte-i18n';

	const items = ['item1', 'item2', 'item3'];
</script>

{#if !$isLoading}
	<div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
		<h1 class="text-3xl font-bold text-gray-900 mb-6">{$_('cookiePolicy.title')}</h1>
		<div class="bg-white rounded-lg shadow p-8 space-y-6 text-gray-700">
			<p>{$_('cookiePolicy.intro')}</p>

			<div class="overflow-x-auto">
				<table class="w-full text-sm border border-gray-200">
					<thead class="bg-gray-50">
						<tr>
							<th class="px-4 py-2 text-left font-semibold text-gray-900 border-b">
								{$_('cookiePolicy.tableName')}
							</th>
							<th class="px-4 py-2 text-left font-semibold text-gray-900 border-b">
								{$_('cookiePolicy.tablePurpose')}
							</th>
							<th class="px-4 py-2 text-left font-semibold text-gray-900 border-b">
								{$_('cookiePolicy.tableDuration')}
							</th>
						</tr>
					</thead>
					<tbody>
						{#each items as item (item)}
							<tr class="border-b last:border-b-0">
								<td class="px-4 py-2 font-mono text-xs">{$_(`cookiePolicy.${item}Name`)}</td>
								<td class="px-4 py-2">{$_(`cookiePolicy.${item}Purpose`)}</td>
								<td class="px-4 py-2">{$_(`cookiePolicy.${item}Duration`)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			<p class="text-sm text-gray-500">{$_('cookiePolicy.googleNote')}</p>

			<div>
				<h2 class="text-xl font-semibold text-gray-900 mb-2">{$_('cookiePolicy.browserTitle')}</h2>
				<p>{$_('cookiePolicy.browserText')}</p>
			</div>

			<p>{$_('cookiePolicy.outro')}</p>
		</div>
	</div>
{/if}
