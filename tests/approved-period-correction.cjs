/* Operator-only, never imported by the app. Explicitly approved bookkeeping metadata
 * correction; does NOT rewrite the issued document, posting date, amount or PDF.
 * Input must come from a private read-only checkpoint. No customer constants here. */
const assert=require('node:assert/strict');
const q=v=>"'"+String(v).replaceAll("'","''")+"'";
function sql(c){
 for(const k of ['invoiceId','requestId','agreementId'])assert.match(c[k],/^[0-9a-f-]{36}$/);
 assert.match(c.invoiceHash,/^[0-9a-f]{32}$/);assert.match(c.from,/^\d{4}-\d{2}-01$/);assert.match(c.nextFrom,/^\d{4}-\d{2}-01$/);assert(c.reason.length>20);
 return `begin;set local lock_timeout='5s';set local statement_timeout='20s';
 do $op$ declare r fmz_accounting.records; before_record jsonb; old fmz_accounting.agreement_versions; v fmz_accounting.agreement_versions; owner_id uuid; catalog jsonb; correction jsonb; receipt fmz_accounting.receipts; request uuid:=${q(c.requestId)}; fingerprint text:=md5(${q(JSON.stringify(c))});
 begin
 select * into r from fmz_accounting.records where id=${q(c.invoiceId)}::uuid for update;
 if r.id is null then raise exception 'Invoice missing';end if;
 select o.owner_id into owner_id from fmz_accounting.organizations o where o.id=r.org_id for update;
 select * into receipt from fmz_accounting.receipts where org_id=r.org_id and request_id=request;
 if found then if receipt.payload_hash<>fingerprint then raise exception 'Correction request differs';end if;return;end if;
 if md5(to_jsonb(r)::text)<>${q(c.invoiceHash)} or r.status<>'posted' or r.kind<>'invoice' or r.parent_id is not null or r.data ? 'period_correction' then raise exception 'Invoice changed since checkpoint';end if;
 before_record:=to_jsonb(r);
 select * into old from fmz_accounting.agreement_versions where org_id=r.org_id and client_id=r.data->>'client_id' order by version desc limit 1;
 if old.id is distinct from ${q(c.agreementId)}::uuid or old.cycle<>'four_weeks' or not old.enabled then raise exception 'Agreement changed';end if;
 if exists(select 1 from fmz_members.contracts where org_id=r.org_id and client_id=old.client_id) then raise exception 'Signed contract requires separate review';end if;
 if ${q(c.nextFrom)}::date<>(${q(c.from)}::date+interval '1 month')::date or ${q(c.nextFrom)}::date<=old.effective_from then raise exception 'Invalid approved month';end if;
 if exists(select 1 from fmz_accounting.records x where x.org_id=r.org_id and x.id<>r.id and x.kind='invoice' and x.data->>'client_id'=old.client_id and (x.data#>>'{billing,end}')::date>=${q(c.nextFrom)}::date) then raise exception 'Another future invoice prevents correction';end if;
 catalog:=fmz_accounting.billing_catalog(${q(c.packageId)});
 if catalog->>'cents' is distinct from ${q(c.amountCents)} or catalog->>'sessions' is distinct from ${q(c.sessions)} then raise exception 'Approved catalog price differs';end if;
 correction:=jsonb_build_object('from',${q(c.from)},'through',(${q(c.nextFrom)}::date-1)::text,'cycle','calendar_month','reason',${q(c.reason)},'approved_by',owner_id,'recorded_at',now(),'request_id',request,'original_billing',r.data->'billing','original_document_unchanged',true);
 update fmz_accounting.records set data=jsonb_set(data,'{billing}',(data->'billing')||jsonb_build_object('start',${q(c.from)},'end',(${q(c.nextFrom)}::date-1)::text,'cycle','calendar_month'))||jsonb_build_object('period_correction',correction),version=version+1 where org_id=r.org_id and id=r.id returning * into r;
 if r.data->'document' is distinct from before_record#>'{data,document}' or (to_jsonb(r)-'data'-'version') is distinct from (before_record-'data'-'version') or (r.data-'billing'-'period_correction') is distinct from ((before_record->'data')-'billing'-'period_correction') then raise exception 'Unexpected financial change';end if;
 insert into fmz_accounting.agreement_versions(org_id,client_id,version,previous_id,effective_from,cycle,package_id,package_label,amount_cents,sessions,enabled,origin,reason,created_by)
 values(r.org_id,old.client_id,old.version+1,old.id,${q(c.nextFrom)},'calendar_month',catalog->>'id',catalog->>'label',(catalog->>'cents')::bigint,(catalog->>'sessions')::integer,true,'owner_confirmation',${q(c.reason)},owner_id) returning * into v;
 insert into fmz_accounting.audit(org_id,actor_id,action,request_id,detail) values(r.org_id,owner_id,'owner_approved_period_correction',request,jsonb_build_object('execution','operator after explicit owner confirmation','reason',${q(c.reason)},'invoice_before',before_record,'invoice_after',to_jsonb(r),'agreement_before',to_jsonb(old),'agreement_after',to_jsonb(v)));
 insert into fmz_accounting.receipts values(r.org_id,request,fingerprint,jsonb_build_object('invoice_id',r.id,'agreement_id',v.id),now());
 end $op$;commit;`;
}
module.exports={sql};
