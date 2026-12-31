-- ⚠️ This permanently deletes ALL orders and order items. Cannot be undone.
-- Make sure you actually want a clean slate before running this.

-- 1. Delete order items first (they reference orders via foreign key)
delete from order_items;

-- 2. Delete all orders
delete from orders;

-- 3. Reset whatever sequence generates order_number, so the next order
--    starts back at MC-0000001. This handles it automatically whether
--    order_number is a native serial/identity column or a separate sequence.
do $$
declare
  seq_name text;
begin
  -- Try the standard way first (works if order_number is serial/identity)
  select pg_get_serial_sequence('orders', 'order_number') into seq_name;

  -- Fall back to the common naming convention if the above found nothing
  if seq_name is null then
    seq_name := 'orders_order_number_seq';
  end if;

  execute format('alter sequence if exists %s restart with 1', seq_name);
end $$;

-- 4. Verify — should show 0 rows
select count(*) as remaining_orders from orders;
