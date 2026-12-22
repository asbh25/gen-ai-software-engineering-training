import { run } from './cli.js';

const { code, output } = run(process.argv.slice(2), process.env.EXPENSES_DIR ?? 'data');

(code === 0 ? console.log : console.error)(output);
process.exitCode = code;
