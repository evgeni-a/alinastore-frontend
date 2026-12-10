import { defineConfig } from '@playwright/test';

// UI tests run the production build of the frontend against a mocked API (see e2e/mockApi.ts),
// so they need neither the backend nor Google OAuth and can run in CI.
// The static build is used instead of `vite dev`: on-demand compilation of the dev server
// made the first page loads slow and the tests flaky.
const PORT = 3033;

export default defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.e2e.ts',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: `http://localhost:${PORT}`,
		browserName: 'chromium',
		locale: 'pl-PL',
		trace: 'retain-on-failure'
	},
	webServer: {
		command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
		url: `http://localhost:${PORT}/login`,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	}
});
