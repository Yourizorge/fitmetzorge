const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),{chromium}=require('playwright'),{unzipSync,strFromU8}=require('fflate');
test('compact owner read preserves complete paginated audit and export, without granting member access',{timeout:90000},async()=>{
 const s=await require('./preview.cjs').start(0),d=s.database,b=await chromium.launch({channel:'msedge',headless:true}),p=await b.newPage({acceptDownloads:true});
 try{
  await d.db.exec(fs.readFileSync('supabase/migrations/20261129095039_appfmz_lazy_audit_read.sql','utf8'));
  const org=(await d.db.query('select id from fmz_accounting.organizations')).rows[0].id;
  for(let i=0;i<12;i++)await d.db.query("insert into fmz_accounting.audit(org_id,actor_id,action,detail) values($1,$2,'synthetic-large-history',jsonb_build_object('sequence',$3::int,'logo',repeat('x',250000),'before',38000,'after',35000))",[org,d.ids.trainer,i]);
  const raw=(await d.db.query('select to_jsonb(a) a from fmz_accounting.audit a order by id')).rows.map(x=>x.a);
  const compact=(await d.as('trainer','select public.fmz_accounting_read() r')).rows[0].r;assert.equal(compact.audit.length,raw.length);assert(compact.audit.every(a=>a.detailDeferred&&!('detail' in a)));assert(JSON.stringify(compact).length<50000);
  const full=[];let after=0;while(full.length<raw.length){const rows=(await d.as('trainer','select public.fmz_accounting_audit_page($1,$2,5) r',[after,raw.at(-1).id])).rows[0].r;assert(rows.length);full.push(...rows);after=rows.at(-1).id;}assert.deepEqual(full,raw);
  await assert.rejects(d.as('a','select public.fmz_accounting_audit_page(0,999999,5)'));
  await assert.rejects(d.as('trainer','select public.fmz_accounting_audit_page(0,999999,6)'));
  await p.route('**/*',r=>r.request().url().startsWith(s.url+'/')?r.continue():r.abort());await p.goto(s.url);await p.locator('#loginForm [name=email]').fill('trainer@example.test');await p.locator('#loginForm [name=password]').fill('test');await p.locator('#loginForm button[type=submit]').click();await p.waitForFunction(()=>FMZAccounting.ready);
  const download=p.waitForEvent('download');await p.evaluate(()=>FMZAccounting.exportAll());const file=await download,bytes=fs.readFileSync(await file.path()),data=JSON.parse(strFromU8(unzipSync(bytes)['administratie.json']));assert.deepEqual(data.audit,raw,'Export retains every full audit byte');
  await p.evaluate(()=>{showView('administration');document.querySelector('[data-acc-page=settings]').click();});const button=p.locator('[data-acc-action=audit-detail]').first();await button.locator('xpath=ancestor::details[1]').evaluate(el=>el.open=true);await button.locator('xpath=ancestor::details[last()]').evaluate(el=>el.open=true);const entryId=await button.getAttribute('data-id');await button.click();await p.locator('[data-acc-action=audit-detail][data-id="'+entryId+'"]').waitFor({state:'detached'});
  const stored=(await d.db.query('select to_jsonb(a) a from fmz_accounting.audit a where id<=$1 order by id',[raw.at(-1).id])).rows.map(x=>x.a);assert.deepEqual(stored,raw);
 }finally{await b.close();await s.close();}
});
