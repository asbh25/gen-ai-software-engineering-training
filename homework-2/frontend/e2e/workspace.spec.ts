import {test,expect} from '@playwright/test';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

test('real API lifecycle, classified import, filters, and responsive workspace',async({page,request})=>{
 const subject='Browser lifecycle login '+Date.now();
 const current=await request.get('/tickets');expect(current.ok()).toBeTruthy();
 // The caller must start a separate disposable test database; never clear an existing inbox.
 await page.goto('/');await expect(page.getByRole('heading',{name:'Ticket inbox'})).toBeVisible();
 await page.getByRole('button',{name:'＋ New ticket'}).click();
 for(const [label,value] of Object.entries({'Customer ID':'browser-test','Customer name':'Browser Agent','Email':'browser@example.com','Subject':subject,'Description':'I cannot login to my account today.'})){await page.getByLabel(label,{exact:true}).fill(value);}
 await page.getByRole('button',{name:'Save ticket'}).click();await expect(page.getByText('Ticket saved.',{exact:true})).toBeVisible();
 await expect(page.getByText('LAST AUTOMATIC CLASSIFICATION')).toBeVisible();
 await page.getByRole('button',{name:'Edit ticket',exact:true}).click();await page.getByRole('combobox',{name:'Ticket status',exact:true}).selectOption('resolved');await page.getByRole('combobox',{name:'Ticket priority',exact:true}).selectOption('high');await page.getByLabel('Assigned to',{exact:true}).fill('agent-alex');await page.getByRole('button',{name:'Save ticket'}).click();await expect(page.getByText('Manual override active.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Auto-classify',exact:true}).click();await expect(page.getByText('Classification complete.',{exact:true})).toBeVisible();
 await page.getByRole('combobox',{name:'File format',exact:true}).selectOption('json');await page.getByLabel('Ticket file',{exact:true}).setInputFiles(path.resolve('../demo/sample_tickets.json'));await page.getByRole('button',{name:'Import tickets ↗',exact:true}).click();await expect(page.getByText('20 total · 20 imported · 0 failed',{exact:true})).toBeVisible();
 await page.screenshot({path:'../docs/screenshots/ui.png',fullPage:true});
 await page.getByRole('combobox',{name:'Category',exact:true}).selectOption('account_access');await page.getByRole('combobox',{name:'Priority',exact:true}).selectOption('urgent');await page.getByRole('button',{name:'Apply filters',exact:true}).click();await expect(page.getByRole('button',{name:/Can't access my login/}).first()).toBeVisible();
 await page.getByRole('combobox',{name:'Category',exact:true}).selectOption('');await page.getByRole('combobox',{name:'Priority',exact:true}).selectOption('');await page.getByRole('button',{name:'Apply filters',exact:true}).click();
 await page.getByRole('button').filter({has:page.getByRole('heading',{name:subject,exact:true})}).click();await page.getByRole('button',{name:'Delete ticket',exact:true}).click();await expect(page.getByText('Ticket deleted.',{exact:true})).toBeVisible();
 await page.setViewportSize({width:375,height:812});await expect(page.getByRole('heading',{name:'Ticket inbox'})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);await page.screenshot({path:'../docs/screenshots/ui-mobile.png',fullPage:true});
});

test('coverage evidence screenshot',async({page})=>{
 await page.goto(pathToFileURL(path.resolve('../docs/verification.html')).href);
 await expect(page.getByText('Go statements (including startup)',{exact:true})).toBeVisible();
 await page.screenshot({path:'../docs/screenshots/test_coverage.png',fullPage:true});
});
