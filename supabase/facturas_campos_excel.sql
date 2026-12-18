-- 18/12/2026: campos de las plantillas «Registro de facturas recibidas/emitidas» del Drive que faltaban en la app.
--   num_registro:   solo recibidas: nº de registro correlativo de la app (FACR_001, FACR_002…), el «Nº factura» del Excel
--   tipo_operacion: Compra interior, Venta interior, Adquisición intracomunitaria… (desplegable de la hoja «Listas»)
--   categoria:      solo recibidas: Bienes corrientes, Gastos o Bienes de inversión
--   estado_pago:    Pendiente, Pagada/Cobrada, Vencida o Anulada (si el banco la da por pagada, en el Excel sale pagada)
--   fecha_pago:     fecha de pago (recibidas) o de cobro (emitidas), DD/MM/AAAA
alter table public.facturas add column if not exists num_registro text not null default '';
alter table public.facturas add column if not exists tipo_operacion text not null default '';
alter table public.facturas add column if not exists categoria text not null default '';
alter table public.facturas add column if not exists estado_pago text not null default '';
alter table public.facturas add column if not exists fecha_pago text not null default '';
