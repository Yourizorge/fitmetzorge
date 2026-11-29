const test=require('node:test'),assert=require('node:assert/strict'),{chromium}=require('playwright');
test('profile opens with delayed, failed or forbidden accounting; no false invoice status and no input loss',{timeout:90000},async()=>{
 const s=await require('./preview.cjs').start(0),d=s.database,b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const org=(await d.db.query('select id from fmz_accounting.organizations')).rows[0].id;
  await d.db.query("insert into fmz_accounting.agreement_versions(org_id,client_id,version,effective_from,cycle,package_id,package_label,amount_cents,sessions,enabled,origin,reason,created_by) values($1,'a',1,date_trunc('month',current_date),'calendar_month','pt-progressie','Personal training Progressie',38000,8,true,'owner_confirmation','Synthetic agreement',$2)",[org,d.ids.trainer]);
  for(const mode of ['delayed','failed','forbidden']){
   const p=await b.newPage();let release,blocked=true;const gate=new Promise(r=>release=r);
   try{
    await p.route('**/*',async r=>{if(!r.request().url().startsWith(s.url+'/'))return r.abort();if(r.request().url().endsWith('/__test__/rpc')&&r.request().postDataJSON().name==='fmz_accounting_read'&&blocked){if(mode==='delayed')await gate;else return r.fulfill({status:400,contentType:'application/json',body:JSON.stringify({data:null,error:{code:mode==='forbidden'?'42501':'P0001',message:'Synthetic unavailable accounting'}})});}return r.continue();});
    await p.goto(s.url);await p.locator('#loginForm [name=email]').fill('trainer@example.test');await p.locator('#loginForm [name=password]').fill('test');await p.locator('#loginForm button[type=submit]').click();await p.waitForFunction(()=>onlineReady);
    await p.evaluate(()=>FMZMembers.openProfile('a'));
    assert(await p.locator('.members-profile-head').isVisible(),mode+': profile must render independently of accounting');assert.doesNotMatch(await p.locator('[data-members-message]').innerText(),/Cannot read|records/);
    await p.locator('[data-profile-tab=financien]').click();assert.match(await p.locator('#member-panel-financien').innerText(),/Factuurgegevens.*niet beschikbaar/);assert.doesNotMatch(await p.locator('#member-panel-financien').innerText(),/Nog geen factuur|Geen facturen|Openstaand:.*0,00/);
    await p.locator('.members-profile-head [data-member-action=edit]').click();const input=p.locator('[data-edit] [name=firstName]');await input.fill('Nog niet opgeslagen');await input.focus();blocked=false;release();await p.evaluate(()=>FMZAccounting.init());await p.waitForFunction(()=>FMZAccounting.ready);assert.equal(await input.inputValue(),'Nog niet opgeslagen');assert(await input.evaluate(e=>e===document.activeElement));
    p.on('dialog',x=>x.accept());await p.locator('[data-member-action=back]').click();await p.locator('[data-profile-tab=financien]').click();assert.doesNotMatch(await p.locator('#member-panel-financien').innerText(),/Factuurgegevens.*niet beschikbaar/);
   }finally{release();await p.close();}
  }
 }finally{await b.close();await s.close();}
});
