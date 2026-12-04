import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./e2e',fullyParallel:false,workers:1,
 use:{baseURL:'http://127.0.0.1:5173',headless:true,viewport:{width:1440,height:1100},launchOptions:{executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}},
 webServer:{command:'npm run dev',url:'http://127.0.0.1:5173',reuseExistingServer:true},
});
