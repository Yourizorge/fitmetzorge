/* "Doelen bewerken" on the member list opens that member's profile on the Coaching tab with a usable goal form. Local synthetic backend only. */
const test=require('node:test'),assert=require('node:assert/strict'),{chromium}=require('playwright');
test('Doelen bewerken opens the member profile with a visible, editable goal form that survives Verversen',{timeout:120000},async()=>{
 const server=await require('./preview.cjs').start(0),browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}});await p.route('**/*',r=>r.request().url().startsWith(server.url)?r.continue():r.abort());await p.goto(server.url+'/');
  await p.locator('#loginForm [name=role]').selectOption('trainer');await p.locator('#loginForm [name=email]').fill('trainer@example.test');await p.locator('#loginForm [name=password]').fill('x');await p.locator('#loginForm button[type=submit]').click();
  await p.waitForFunction(()=>state.ui.loggedIn===true&&document.body.classList.contains('fmz-trainer-layout'));
  await p.evaluate(()=>showView('clients'));const button=p.locator('[data-edit-goals="a"]').first();await button.waitFor({state:'visible'});await button.click();
  const goal=p.locator('#goalForm [name=goal]');await goal.waitFor({state:'visible',timeout:10000});
  assert.equal(await p.evaluate(()=>[FMZMembers.profileOpen,document.body.dataset.activeProfileTab,state.ui.selectedClientId].join('|')),'true|coaching|a');
  await p.locator('#refreshWorkspace').click();await p.waitForFunction(()=>!document.querySelector('#refreshWorkspace').disabled);await p.waitForTimeout(1500);
  assert.equal(await p.evaluate(()=>[FMZMembers.profileOpen,document.body.dataset.activeProfileTab].join('|')),'true|coaching','Verversen keeps the open member profile');
  await goal.fill('Synthetisch doel');assert.equal(await goal.inputValue(),'Synthetisch doel');
 }finally{await browser.close();await server.close();}
});
