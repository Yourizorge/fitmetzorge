const test=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('crypto'),{sql}=require('./approved-period-correction.cjs');
test('approved monthly correction preserves documents/ledger, retries once and frees next monthly proposal',{timeout:60000},async()=>{
 const s=await require('./preview.cjs').start(0),d=s.database;
 try{
  const h=await require('./payments-fixture.cjs').provision(d),org=(await d.db.query('select id from fmz_accounting.organizations')).rows[0].id;
  const old=(await d.db.query("insert into fmz_accounting.agreement_versions(org_id,client_id,version,effective_from,cycle,package_id,package_label,amount_cents,sessions,enabled,origin,reason,created_by) values($1,'a',1,'2026-10-30','four_weeks','pt-basis','Personal training Basis',20000,4,true,'owner_confirmation','Synthetic original',$2) returning *",[org,d.ids.trainer])).rows[0];
  const prepare=async at=>(await d.as('trainer','select public.fmz_billing_command($1,$2,$3) r',['prepare_invoice',JSON.stringify({client_id:'a',at_date:at}),randomUUID()])).rows[0].r;
  let target;
  for(const at of ['2026-10-30','2026-11-27']){let r=await prepare(at);r=await h.cmd('draft',{id:r.id,version:r.version,data:{...r.data,customer:{name:'Fictief lid',address:'Oefenstraat 1'},gross_cents:at.endsWith('27')?30000:10000}});r=await h.cmd('final_invoice',{id:r.id,version:r.version});target=r;}
  const before=await h.snapshot(),hash=(await d.db.query('select md5(to_jsonb(r)::text) h from fmz_accounting.records r where id=$1',[target.id])).rows[0].h;
  const config={invoiceId:target.id,requestId:randomUUID(),agreementId:old.id,invoiceHash:hash,from:'2026-11-01',nextFrom:'2026-12-01',packageId:'pt-progressie',amountCents:38000,sessions:8,reason:'Synthetic explicit owner correction: November, then monthly Progressie.'};
  await d.db.exec(sql(config));await d.db.exec(sql(config));
  const after=await h.snapshot();for(const k of ['journals','lines','files','organization'])assert.deepEqual(after[k],before[k]);
  for(const r of before.records){const next=after.records.find(x=>x.id===r.id);if(r.id!==target.id)assert.deepEqual(next,r);else{assert.deepEqual(next.data.document,r.data.document);assert.equal(next.data.period_correction.from,'2026-11-01');assert.equal(next.data.gross_cents,30000);}}
  assert.equal(after.agreements.length,2);assert.equal(after.agreements[1].cycle,'calendar_month');assert.equal(after.agreements[1].amount_cents,38000);
  const F=require('../finance-model.js'),A=require('../accounting-model.js'),nov={from:'2026-11-01',to:'2026-11-30'},dec={from:'2026-12-01',to:'2026-12-31'};
  assert.equal(F.dashboard(before,dec,'2026-11-29').invoiced,30000);
  assert.equal(F.dashboard(after,nov,'2026-11-29').invoiced,40000);
  assert.equal(F.dashboard(after,dec,'2026-11-29').invoiced,0);
  for(const period of [nov,dec])for(const key of ['revenue','outputVAT','inputVAT','profit'])assert.equal(A.project(after,period.from,period.to)[key],A.project(before,period.from,period.to)[key]);
  assert.equal(F.invoicePeriodDate({...target,data:{...target.data,period_correction:{from:'2026-11-01'}}}),target.date,'Unapproved metadata cannot move a period');
  const {chromium}=require('playwright'),browser=await chromium.launch({channel:'msedge',headless:true});
  try{const p=await browser.newPage();await p.route('**/*',r=>r.request().url().startsWith(s.url+'/')?r.continue():r.abort());await p.goto(s.url);await p.locator('#loginForm [name=email]').fill('trainer@example.test');await p.locator('#loginForm [name=password]').fill('test');await p.locator('#loginForm button[type=submit]').click();await p.waitForFunction(()=>FMZAccounting.ready);await p.evaluate(()=>showView('administration'));
   const root=p.locator('#administration [data-accounting-root]');
   const month=async value=>{await root.locator('[name=periodValue]').fill(value);await root.locator('[data-acc-action=period-filter]').click();};
   await month('2026-11');assert.match(await root.locator('[data-acc-action=finance-metric][data-id=invoiced]').innerText(),/400,00/);
   await root.locator('[data-acc-action=finance-metric][data-id=invoiced]').click();const modal=p.locator('.acc-dialog');assert.match(await modal.innerText(),/Toegewezen periode: 2026-11-01 t.m 2026-11-30/);assert.match(await modal.innerText(),/originele factuurdatum: 2026-12-24/);await modal.locator('[data-acc-action=close]').click();
   await month('2026-12');assert.match(await root.locator('[data-acc-action=finance-metric][data-id=invoiced] strong').innerText(),/0,00/);
  }finally{await browser.close();}
  const proposal=(await d.as('trainer','select public.fmz_billing_proposal($1,null) r',['a'])).rows[0].r;assert.equal(proposal.period.start,'2026-12-01');assert.equal(proposal.billing.amountCents,38000);
  // No invoice was automatically made. Explicitly exercise the next draft in this local fixture only.
  assert.equal(after.records.length,before.records.length);const next=await prepare('2026-12-01');assert.equal(next.data.billing.cycle,'calendar_month');assert.equal(next.data.gross_cents,38000);assert.equal((await prepare('2026-12-20')).id,next.id);
 }finally{await s.close();}
});
