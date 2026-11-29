-- Only new package choices use the active catalog; existing price snapshots remain immutable.
begin;
create or replace function fmz_accounting.billing_catalog(pid text) returns jsonb language sql stable security definer set search_path='' as $$
 select case when pid='benvitaal' then jsonb_build_object('id','benvitaal','label','Benvitaal — kosteloos','cents',0,'sessions',0,'recurring',false,'catalog_version',1)
 else (select snapshot||jsonb_build_object('catalog_version',version) from fmz_members.catalog_versions where package_id=pid and active) end
$$;
revoke all on function fmz_accounting.billing_catalog(text) from public,anon,authenticated;
create or replace function fmz_accounting.member_package_catalog() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform fmz_accounting.owner_org();
 return (select coalesce(jsonb_agg(fmz_accounting.billing_catalog(package_id) order by package_id),'[]'::jsonb) from fmz_members.catalog_versions where active)||jsonb_build_array(fmz_accounting.billing_catalog('benvitaal'));
end $$;
create or replace function fmz_accounting.member_package_command(action text,payload jsonb,request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare org uuid; previous fmz_accounting.agreement_versions; catalog jsonb;
begin
 org:=fmz_accounting.owner_org();
 if action is distinct from 'save_agreement' then raise exception 'Onbekende pakketactie' using errcode='42501';end if;
 perform 1 from fmz_accounting.organizations where id=org for update;
 -- Existing command verifies the exact request hash before returning its prior result.
 if exists(select 1 from fmz_accounting.receipts r where r.org_id=org and r.request_id=member_package_command.request_id) then return fmz_accounting.billing_command(action,payload,request_id);end if;
 select * into previous from fmz_accounting.agreement_versions where org_id=org and client_id=payload->>'client_id' order by version desc limit 1;
 catalog:=fmz_accounting.billing_catalog(payload->>'package_id');
 if catalog is null or catalog->>'catalog_version' is distinct from payload->>'catalog_version' then raise exception 'Pakket gewijzigd of niet meer actief. Ververs en controleer opnieuw.' using errcode='PT409';end if;
 if exists(select 1 from fmz_members.contracts where org_id=org and client_id=payload->>'client_id') then raise exception 'Ondertekende overeenkomst: beoordeel eerst welke contractaanvulling nodig is. Er is niets gewijzigd.' using errcode='42501';end if;
 if (catalog->>'recurring')::boolean and previous.cycle in ('calendar_month','four_weeks') and payload->>'cycle' is distinct from previous.cycle then raise exception 'Behoud de bestaande betaalfrequentie bij een pakketwijziging' using errcode='22023';end if;
 if payload->>'package_id'='benvitaal' and (payload->>'enabled' is distinct from 'false' or payload->>'cycle' is distinct from 'none') then raise exception 'Benvitaal heeft geen kosten of facturatie' using errcode='22023';end if;
 if length(trim(coalesce(payload->>'reason','')))=0 then raise exception 'Vul de reden van de pakketwijziging in' using errcode='22023';end if;
 return fmz_accounting.billing_command(action,payload,request_id);
end $$;
create or replace function public.fmz_member_package_catalog() returns jsonb language sql stable security invoker set search_path='' as $$select fmz_accounting.member_package_catalog()$$;
create or replace function public.fmz_member_package_command(action text,payload jsonb,request_id uuid) returns jsonb language sql security invoker set search_path='' as $$select fmz_accounting.member_package_command(action,payload,request_id)$$;
revoke all on function fmz_accounting.member_package_catalog(),fmz_accounting.member_package_command(text,jsonb,uuid) from public,anon;
grant execute on function fmz_accounting.member_package_catalog(),fmz_accounting.member_package_command(text,jsonb,uuid) to authenticated;
revoke all on function public.fmz_member_package_catalog(),public.fmz_member_package_command(text,jsonb,uuid) from public,anon;
grant execute on function public.fmz_member_package_catalog(),public.fmz_member_package_command(text,jsonb,uuid) to authenticated;
-- The member's own profile must show the effective agreement, not a future version.
do $$declare definition text; old text:='v.client_id=cid order by v.effective_from desc,v.version desc limit 1'; replacement text:='v.client_id=cid and v.effective_from<=current_date order by v.effective_from desc,v.version desc limit 1';begin
 definition:=pg_get_functiondef('fmz_members.read_before_release_gate(text,jsonb)'::regprocedure);
 if position(old in definition)>0 then execute replace(definition,old,replacement);
 elsif position(replacement in definition)=0 then raise exception 'Unexpected member read definition';end if;
end$$;
-- A historical posted document remains viewable after a separately audited period
-- correction. Validate overlaps for NEW periods; never reinterpret an issued PDF.
do $$declare definition text; lookup text:=$s$  select * into r from fmz_accounting.records where org_id=oid and kind='invoice' and source_key='billing:'||client_id||':'||(p->>'start')||':'||(p->>'end');$s$;
 old text:=$s$  if exists(select 1 from fmz_accounting.agreement_versions where org_id=oid and agreement_versions.client_id=billing_proposal.client_id and effective_from>(p->>'start')::date and effective_from<=(p->>'end')::date) then raise exception 'Afspraakversies overlappen deze periode; controleer vóór factureren' using errcode='PT409';end if;$s$;
 replacement text;
begin
 definition:=replace(pg_get_functiondef('fmz_accounting.billing_proposal(text,date)'::regprocedure),E'\r\n',E'\n');
 replacement:=lookup||E'\n'||replace(old,'if exists(','if r.status is distinct from ''posted'' and exists(');
 if position(old||E'\n'||lookup in definition)>0 then execute replace(definition,old||E'\n'||lookup,replacement);
 elsif position(replacement in definition)=0 then raise exception 'Unexpected billing proposal definition';end if;
end$$;
commit;
