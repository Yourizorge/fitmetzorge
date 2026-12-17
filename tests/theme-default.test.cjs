/* Light theme is the default; a member's own dark choice survives login and reload. Local synthetic backend only. */
const test=require('node:test'),assert=require('node:assert/strict'),{chromium}=require('playwright');
test('light theme by default, chosen dark theme kept after reload',{timeout:120000},async()=>{
 const server=await require('./preview.cjs').start(0),browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage();await p.goto(server.url+'/');
  assert.deepEqual(await p.evaluate(()=>[state.ui.theme,document.body.classList.contains('light')]),['light',true],'logged-out screen starts light');
  await p.locator('#loginForm [name=role]').selectOption('client');await p.locator('#loginForm [name=email]').fill('a@example.test');await p.locator('#loginForm [name=password]').fill('x');await p.locator('#loginForm button[type=submit]').click();
  await p.waitForFunction(()=>state.ui.loggedIn===true);
  assert.equal(await p.evaluate(()=>state.ui.theme),'light','first login is light');
  await p.locator('#themeToggle').click();assert.equal(await p.evaluate(()=>state.ui.theme),'dark');
  await p.reload();await p.waitForFunction(()=>state.ui.loggedIn===true);
  assert.deepEqual(await p.evaluate(()=>[state.ui.theme,document.body.classList.contains('light')]),['dark',false],'chosen dark theme survives reload');
  await p.locator('#themeToggle').click();await p.reload();await p.waitForFunction(()=>state.ui.loggedIn===true);
  assert.equal(await p.evaluate(()=>state.ui.theme),'light','switching back to light is kept too');
 }finally{await browser.close();await server.close();}
});
