do $$
declare fk record; column_list text; index_name text;
begin
 for fk in
  select con.conrelid,con.conname,con.conkey,rel.relname
  from pg_constraint con join pg_class rel on rel.oid=con.conrelid
  join pg_namespace ns on ns.oid=rel.relnamespace
  where con.contype='f' and ns.nspname='public'
 loop
  select string_agg(format('%I',att.attname),', ' order by key_column.ordinality) into column_list
  from unnest(fk.conkey) with ordinality as key_column(attnum,ordinality)
  join pg_attribute att on att.attrelid=fk.conrelid and att.attnum=key_column.attnum;
  index_name:=left('idx_'||fk.relname||'_'||fk.conname,63);
  execute format('create index if not exists %I on %s (%s)',index_name,fk.conrelid::regclass,column_list);
 end loop;
end $$;
