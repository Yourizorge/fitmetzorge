-- Read-path only. Keep every audit/detail/document byte in its original table.
begin;
create or replace function fmz_accounting.ui_snapshot() returns jsonb language plpgsql security definer set search_path='' as $$
declare oid uuid;
begin
 oid:=fmz_accounting.owner_org();
 return jsonb_build_object(
 'organization',(select to_jsonb(o)-'test_marker' from fmz_accounting.organizations o where id=oid),
 'accounts',(select coalesce(jsonb_agg(to_jsonb(a) order by code),'[]') from fmz_accounting.accounts a where org_id=oid),
 'records',(select coalesce(jsonb_agg(to_jsonb(r) order by date,created_at,id),'[]') from fmz_accounting.records r where org_id=oid),
 'journals',(select coalesce(jsonb_agg(to_jsonb(j) order by date,created_at,id),'[]') from fmz_accounting.journals j where org_id=oid),
 'lines',(select coalesce(jsonb_agg(to_jsonb(l) order by journal_id,line_no),'[]') from fmz_accounting.lines l where org_id=oid),
 'files',(select coalesce(jsonb_agg(to_jsonb(f) order by created_at,id),'[]') from fmz_accounting.files f where org_id=oid),
 'audit',(select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'org_id',a.org_id,'at',a.at,'actor_id',a.actor_id,'action',a.action,'request_id',a.request_id,'detailDeferred',true) order by id),'[]') from fmz_accounting.audit a where org_id=oid),
 'agreements',(select coalesce(jsonb_agg(to_jsonb(v)||coalesce((select jsonb_build_object('central_snapshot',s.snapshot) from fmz_accounting.central_agreement_snapshots s where s.org_id=v.org_id and s.agreement_id=v.id),'{}'::jsonb) order by client_id,version),'[]') from fmz_accounting.agreement_versions v where org_id=oid));
end $$;
create or replace function fmz_accounting.audit_page(after_id bigint,through_id bigint,page_size integer default 5) returns jsonb language plpgsql security definer set search_path='' as $$
declare oid uuid;
begin
 oid:=fmz_accounting.owner_org();
 if after_id is null or after_id<0 or through_id is null or through_id<after_id or page_size is null or page_size<1 or page_size>5 then raise exception 'Ongeldige geschiedenisselectie' using errcode='22023';end if;
 return (select coalesce(jsonb_agg(to_jsonb(a) order by id),'[]') from (select * from fmz_accounting.audit where org_id=oid and id>after_id and id<=through_id order by id limit page_size) a);
end $$;
create or replace function public.fmz_accounting_read() returns jsonb language sql security invoker set search_path='' as $$select fmz_accounting.ui_snapshot()$$;
create or replace function public.fmz_accounting_audit_page(after_id bigint,through_id bigint,page_size integer default 5) returns jsonb language sql security invoker set search_path='' as $$select fmz_accounting.audit_page(after_id,through_id,page_size)$$;
revoke all on function fmz_accounting.ui_snapshot(),fmz_accounting.audit_page(bigint,bigint,integer),public.fmz_accounting_audit_page(bigint,bigint,integer) from public,anon;
grant execute on function fmz_accounting.ui_snapshot(),fmz_accounting.audit_page(bigint,bigint,integer),public.fmz_accounting_audit_page(bigint,bigint,integer) to authenticated;
commit;
