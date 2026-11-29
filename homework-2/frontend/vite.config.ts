import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
export default defineConfig({
 plugins:[svelte()],
 resolve:{conditions:['browser']},
 server:{proxy:{'/tickets':'http://127.0.0.1:8080','/health':'http://127.0.0.1:8080'}},
 test:{environment:'jsdom',include:['src/**/*.test.ts'],setupFiles:['./src/test-setup.ts'],coverage:{provider:'v8',include:['src/App.svelte','src/api.ts'],thresholds:{lines:85.01,statements:85.01,functions:85.01},reporter:['text','html','json','json-summary']}}
});
