<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { isAuthenticated } from '$lib/stores/auth';

	// The catalog is the home page for signed-in users
	onMount(() => {
		goto(isAuthenticated() ? '/catalog' : '/login', { replaceState: true });
	});
</script>

<div class="flex items-center justify-center min-h-screen">
	<div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
</div>
