-- 01/12/2026: nº de factura del proveedor en las facturas recibidas (gastos).
-- En gastos, "ref" es el concepto; el número de la factura va en num_factura.
alter table public.facturas add column if not exists num_factura text not null default '';
