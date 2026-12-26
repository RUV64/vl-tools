/**
 * Официальный линтер каталога Obsidian (eslint-plugin-obsidianmd).
 *
 * «Scanner-equivalent» конфигурация из документации плагина
 * (docs/configuration.md → «Community plugin scanner configuration»).
 * Воспроизводит проверку каталога Obsidian при ревью плагинов.
 *
 * Запускать из корня проекта: `pnpm run lint:obsidian`.
 * Это не замена oxlint (`pnpm run lint`) — наборы правил разные.
 */
import { defineConfig, globalIgnores } from 'eslint/config';
import obsidianmd from 'eslint-plugin-obsidianmd';

export default defineConfig([
	{
		languageOptions: {
			parserOptions: {
				projectService: true,
			},
		},
	},

	...obsidianmd.configs.recommended,

	{
		files: ['**/*.{ts,cts,mts,tsx,js,cjs,mjs,jsx}'],
		rules: {
			// Security — keep as errors
			'no-eval': 'error',
			'no-unsanitized/method': 'error',
			'no-unsanitized/property': 'error',
			'obsidianmd/regex-lookbehind': 'error',
			'obsidianmd/no-forbidden-elements': 'error',

			// Covered by TypeScript or too noisy
			'no-undef': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off',
			'@typescript-eslint/no-base-to-string': 'off',
			'import/no-unresolved': 'off',

			// Стабильные id команд не меняем
			'obsidianmd/commands/no-command-in-command-id': 'off',
			'obsidianmd/commands/no-plugin-id-in-command-id': 'off',
		},
	},

	{
		files: ['**/*.{js,cjs,mjs,jsx}'],
		rules: { 'no-implied-eval': 'error' },
	},
	{
		files: ['**/*.{ts,cts,mts,tsx}'],
		rules: { '@typescript-eslint/no-implied-eval': 'error' },
	},

	{
		files: ['manifest.json'],
		rules: { 'obsidianmd/validate-manifest': 'off' },
	},
	{
		files: ['LICENSE', 'LICENSE.md', 'LICENSE.txt'],
		rules: { 'obsidianmd/validate-license': 'off' },
	},

	{
		linterOptions: {
			reportUnusedDisableDirectives: 'off',
			reportUnusedInlineConfigs: 'off',
		},
	},

	globalIgnores([
		'main.js',
		'**/*.min.js',
		'build.js',
		'deploy.js',
		'**/{dist,build,out,release}/**/*.{js,cjs,mjs,jsx}',
		'node_modules',
		'dist',
		'build',
		'pkg',
		'coverage',
		'test-vault',
		'.obsidian',
		'**/.obsidian/**',
		'**/*.test.*',
		'**/*.tests.*',
		'**/*.spec.*',
		'**/*.specs.*',
		'**/test/**',
		'**/tests/**',
		'**/__tests__/**',
		'**/mocks/**',
		'**/__mocks__/**',
		'**/*.cjs',
		'**/*.mjs',
		'**/*.cts',
		'**/*.mts',
		'.tmp',
		'**/scripts/**',
		'**/docs/**',
		'**/locales/**',
		'.pnpm-store',
		'**/testUtils**',
	]),
]);
