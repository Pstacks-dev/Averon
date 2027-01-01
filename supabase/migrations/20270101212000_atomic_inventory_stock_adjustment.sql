create or replace function public.adjust_inventory_stock(
  target_item uuid,
  quantity_delta numeric,
  movement_kind text default 'adjustment',
  movement_note text default null
)
returns public.inventory_items
language plpgsql
security invoker
set search_path = ''
as $$
declare
  updated_item public.inventory_items;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  if quantity_delta is null or quantity_delta = 0 then
    raise exception 'Stock adjustment must be non-zero';
  end if;
  if movement_kind not in ('opening','purchase','sale','adjustment','return','job_usage') then
    raise exception 'Unsupported stock movement type';
  end if;

  update public.inventory_items
  set quantity_on_hand = quantity_on_hand + quantity_delta,
      updated_at = now()
  where id = target_item
  returning * into updated_item;

  if not found then
    raise exception 'Inventory item not found or access denied';
  end if;

  insert into public.stock_movements (
    organization_id, inventory_item_id, movement_type,
    quantity_delta, notes, created_by
  ) values (
    updated_item.organization_id, updated_item.id, movement_kind,
    quantity_delta, movement_note, (select auth.uid())
  );

  return updated_item;
end;
$$;

revoke all on function public.adjust_inventory_stock(uuid,numeric,text,text) from public, anon;
grant execute on function public.adjust_inventory_stock(uuid,numeric,text,text) to authenticated;