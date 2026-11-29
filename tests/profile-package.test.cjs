const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),{chromium}=require('playwright');
const migration='supabase/migrations/20261129090624_appfmz_profile_package_change.sql';
const login=async p=>{await p.locator('#loginForm [name=email]').fill('trainer@example.test');await p.locator('#loginForm [name=password]').fill('test');await p.locator('#loginForm button[type=submit]').click();await p.waitForFunction(()=>FMZAccounting.ready);};
const open=async(p,id='a')=>{await p.locator('#globalSearch').fill(id+'@example');await p.locator('[data-search-member='+id+']').click();await p.locator('.members-profile-head [data-member-action=edit]').click();await p.locator('[data-profile-package-edit]').click();await p.locator('[data-billing-form]').waitFor();};
test('package change: actual profile, confirmation, catalogue, ordered versions, lost response, owner rights, history and relogin',{timeout:180000},async()=>{
 const s=await require('./preview.cjs').start(0),folder='tests/artifacts/logo-package';fs.mkdirSync(folder,{recursive:true});
 try{
  await s.database.db.exec(fs.readFileSync(migration,'utf8')); // migration is idempotent
  for(const channel of ['msedge','chrome']){
   const b=await chromium.launch(channel==='chrome'?{executablePath:process.env.FMZ_CHROME_EXECUTABLE||require('path').join(require('os').tmpdir(),'appfmz-chrome-test/chrome-win64/chrome.exe'),headless:true}:{channel,headless:true}),p=await b.newPage({viewport:{width:1440,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   try{
    await p.route('**/*',r=>r.request().url().startsWith(s.url+'/')?r.continue():r.abort());await p.goto(s.url);await login(p);
    if(channel==='msedge')await require('./billing-fixture.cjs').monthly(s,p,'pt-basis');
    await open(p);const f=p.locator('[data-billing-form]');assert.equal(await f.locator('[name=cycle]').inputValue(),'calendar_month');assert(await f.locator('[name=cycle]').isDisabled());assert.match(await f.innerText(),/500,00.*8 trainingen/);
    const saved=await p.evaluate(()=>JSON.stringify(FMZAccounting.snapshot));
    for(const theme of ['dark','light']){await p.evaluate(theme=>{if(state.ui.theme!==theme)document.getElementById('themeToggle').click();},theme);await p.screenshot({path:folder+'/'+channel+'-'+theme+'.png'});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
    await p.locator('[data-billing-close]').click();assert.equal(await p.evaluate(()=>JSON.stringify(FMZAccounting.snapshot)),saved);
    if(channel==='chrome'){assert.match(await p.locator('[data-profile-package-summary]').innerText(),/Progressie/);continue;}
    await p.locator('[data-profile-package-edit]').click();await f.locator('[name=package_id]').selectOption('pt-progressie');const from=await f.locator('[name=effective_from]').inputValue();
    await f.locator('[name=effective_from]').fill('');await f.locator('[type=submit]').click();assert(await f.isVisible());await f.locator('[name=effective_from]').fill(from.slice(0,8)+'02');await f.locator('[name=reason]').fill('Synthetische pakketwijziging');await f.locator('[name=confirmed]').check();await f.locator('[type=submit]').click();await p.waitForFunction(()=>document.querySelector('[data-billing-status]')?.textContent.includes('Niet opgeslagen'));
    await f.locator('[name=effective_from]').fill(from);await f.locator('[name=confirmed]').check();let lost=false;const requests=[];
    await p.route('**/__test__/rpc',async r=>{const v=r.request().postDataJSON();if(v.name==='fmz_member_package_command'){requests.push(v.params);if(!lost){lost=true;await r.fetch();return r.abort();}}return r.continue();});
    await f.locator('[type=submit]').click();await p.waitForFunction(()=>document.querySelector('[data-billing-status]')?.textContent.includes('Uitkomst nog niet bevestigd'));await f.locator('[type=submit]').click();await f.waitFor({state:'detached'});assert.equal(requests.length,2);assert.equal(requests[0].request_id,requests[1].request_id);await p.unroute('**/__test__/rpc');
    assert.match(await p.locator('[data-profile-package-summary]').innerText(),/Gepland:.*Progressie/);await p.reload();await p.waitForFunction(()=>FMZAccounting.ready);await p.locator('#logoutButton').click();await login(p);await open(p);await p.locator('.acc-dialog details summary').click();assert.match(await p.locator('.acc-dialog').innerText(),/Synthetische pakketwijziging/);assert.match(await p.locator('.acc-dialog').innerText(),/Vastgelegd:/);await p.locator('[data-billing-close]').click();
    const before=JSON.parse(saved),after=await p.evaluate(()=>FMZAccounting.snapshot);for(const key of ['records','journals','lines','files'])assert.deepEqual(after[key],before[key],key+' unchanged');assert.equal(after.agreements.length,2);assert.equal(after.agreements[1].amount_cents,38000);assert.equal(after.agreements[1].cycle,'calendar_month');
    const base={...requests[0].payload,expected_version:2,effective_from:from.slice(0,4)+'-12-01'};
    await assert.rejects(s.database.as('a','select public.fmz_member_package_catalog()'),/owner|bevoegd|eigenaar/i);
    await assert.rejects(s.database.as('a','select public.fmz_member_package_command($1,$2,$3)',['save_agreement',JSON.stringify(base),crypto.randomUUID()]));
    for(const patch of [{catalog_version:999},{client_id:'not-owned'},{expected_version:0},{cycle:'four_weeks'}])await assert.rejects(s.database.as('trainer','select public.fmz_member_package_command($1,$2,$3)',['save_agreement',JSON.stringify({...base,...patch}),crypto.randomUUID()]));
    assert.equal((await s.database.db.query('select count(*)::int n from fmz_accounting.agreement_versions')).rows[0].n,2);assert.deepEqual(errors,[]);
   }finally{await b.close();}
  }
 }finally{await s.close();}
});
