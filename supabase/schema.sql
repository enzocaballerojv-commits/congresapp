-- ============================================================
-- CONGRESAPP - Schema Supabase completo
-- Ejecutar en el SQL Editor de tu proyecto Supabase
-- ============================================================

-- Extensiones
create extension if not exists "uuid-ossp";

-- ============================================================
-- SOCIEDADES Y CONGRESOS
-- ============================================================
create table if not exists sociedades (
  id uuid primary key default uuid_generate_v4(),
  nombre text not null,
  descripcion text,
  logo_url text,
  created_at timestamptz default now()
);

create table if not exists congresos (
  id uuid primary key default uuid_generate_v4(),
  sociedad_id uuid references sociedades(id) on delete cascade,
  nombre text not null,
  fecha_inicio date,
  fecha_fin date,
  lugar text,
  ciudad text,
  pais text default 'Paraguay',
  estado text default 'planificacion' check (estado in ('planificacion','activo','finalizado','cancelado')),
  presupuesto_usd numeric(12,2) default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- REUNIONES (tipo acta)
-- ============================================================
create table if not exists reuniones (
  id uuid primary key default uuid_generate_v4(),
  congreso_id uuid references congresos(id) on delete cascade,
  titulo text not null,
  fecha date not null,
  tema text,
  lugar text,
  created_at timestamptz default now()
);

create table if not exists reunion_comentarios (
  id uuid primary key default uuid_generate_v4(),
  reunion_id uuid references reuniones(id) on delete cascade,
  autor text not null,
  contenido text not null,
  es_tarea boolean default false,
  tarea_asignada_a text,
  tarea_estado text default 'pendiente' check (tarea_estado in ('pendiente','en_progreso','completada')),
  created_at timestamptz default now()
);

-- ============================================================
-- DISERTANTES
-- ============================================================
create table if not exists disertantes (
  id uuid primary key default uuid_generate_v4(),
  congreso_id uuid references congresos(id) on delete cascade,
  nombre text not null,
  apellido text not null,
  pais text,
  especialidad text,
  email text,
  telefono text,
  foto_url text,
  cv_url text,
  estado text default 'invitado' check (estado in ('invitado','pendiente_respuesta','confirmado','rechazado')),
  becado boolean default false,
  quien_cubre text check (quien_cubre in ('JV','Sociedad','Auspiciante')),
  notas text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- LOGÍSTICA (se crea automáticamente al confirmar disertante)
-- ============================================================
create table if not exists logistica (
  id uuid primary key default uuid_generate_v4(),
  disertante_id uuid references disertantes(id) on delete cascade,
  congreso_id uuid references congresos(id) on delete cascade,
  tipo text not null check (tipo in ('vuelo','hotel','transporte','otro')),
  descripcion text,
  proveedor text,
  responsable text,
  estado text default 'pendiente' check (estado in ('pendiente','en_gestion','confirmado','cancelado')),
  fecha_requerida date,
  costo_estimado numeric(10,2),
  notas text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- AUSPICIANTES
-- ============================================================
create table if not exists auspiciantes (
  id uuid primary key default uuid_generate_v4(),
  congreso_id uuid references congresos(id) on delete cascade,
  empresa text not null,
  tipo text check (tipo in ('Médico','No médico')),
  categoria text check (categoria in ('Diamante','Oro','Bronce')),
  encargado_nombre text,
  encargado_email text,
  encargado_telefono text,
  estado text default 'invitacion_enviada' check (estado in (
    'invitacion_enviada','esperando_respuesta','interesado',
    'stand_seleccionado','confirmado','facturado','pagado'
  )),
  nro_stand integer,
  monto_usd numeric(10,2),
  monto_simposio_usd numeric(10,2),
  tiene_simposio boolean default false,
  becas_cantidad integer default 0,
  notas text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- COBROS (se crea automáticamente al seleccionar stand)
-- ============================================================
create table if not exists cobros (
  id uuid primary key default uuid_generate_v4(),
  auspiciante_id uuid references auspiciantes(id) on delete cascade,
  congreso_id uuid references congresos(id) on delete cascade,
  concepto text not null,
  monto_usd numeric(10,2) not null,
  estado text default 'pendiente' check (estado in ('pendiente','facturado','pagado_parcial','pagado')),
  fecha_factura date,
  fecha_pago date,
  numero_factura text,
  notas text,
  created_at timestamptz default now()
);

-- ============================================================
-- TAREAS (central - todo genera tareas)
-- ============================================================
create table if not exists tareas (
  id uuid primary key default uuid_generate_v4(),
  congreso_id uuid references congresos(id) on delete cascade,
  titulo text not null,
  descripcion text,
  responsable text,
  estado text default 'pendiente' check (estado in ('pendiente','en_progreso','completada','cancelada')),
  prioridad text default 'media' check (prioridad in ('baja','media','alta','critica')),
  fecha_limite date,
  origen text check (origen in ('reunion','disertante','auspiciante','manual')),
  origen_id uuid,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- TRIGGERS: automatizaciones de negocio
-- ============================================================

-- 1. Al confirmar disertante → crear tareas de logística
create or replace function fn_disertante_confirmado()
returns trigger as $$
begin
  if NEW.estado = 'confirmado' and OLD.estado != 'confirmado' then
    -- Crear tarea de vuelo
    insert into logistica (disertante_id, congreso_id, tipo, descripcion, estado)
    values (NEW.id, NEW.congreso_id, 'vuelo', 'Gestionar vuelo para ' || NEW.nombre || ' ' || NEW.apellido, 'pendiente');
    -- Crear tarea de hotel
    insert into logistica (disertante_id, congreso_id, tipo, descripcion, estado)
    values (NEW.id, NEW.congreso_id, 'hotel', 'Gestionar hotel para ' || NEW.nombre || ' ' || NEW.apellido, 'pendiente');
    -- Crear tarea de transporte
    insert into logistica (disertante_id, congreso_id, tipo, descripcion, estado)
    values (NEW.id, NEW.congreso_id, 'transporte', 'Gestionar traslado para ' || NEW.nombre || ' ' || NEW.apellido, 'pendiente');
    -- Tarea general en sistema de tareas
    insert into tareas (congreso_id, titulo, descripcion, prioridad, origen, origen_id)
    values (NEW.congreso_id, 
      'Logística: ' || NEW.nombre || ' ' || NEW.apellido,
      'Disertante confirmado. Gestionar vuelo, hotel y transporte.',
      'alta', 'disertante', NEW.id);
  end if;
  return NEW;
end;
$$ language plpgsql;

create trigger trg_disertante_confirmado
  after update on disertantes
  for each row execute function fn_disertante_confirmado();

-- 2. Al seleccionar stand → crear registro de cobro
create or replace function fn_auspiciante_stand()
returns trigger as $$
begin
  if NEW.estado = 'stand_seleccionado' and OLD.estado != 'stand_seleccionado' then
    insert into cobros (auspiciante_id, congreso_id, concepto, monto_usd, estado)
    values (NEW.id, NEW.congreso_id,
      'Auspicio ' || coalesce(NEW.categoria,'') || ' - Stand #' || coalesce(NEW.nro_stand::text,''),
      coalesce(NEW.monto_usd, 0), 'pendiente');
    -- Tarea de seguimiento de cobro
    insert into tareas (congreso_id, titulo, descripcion, prioridad, origen, origen_id)
    values (NEW.congreso_id,
      'Cobro: ' || NEW.empresa,
      'Stand seleccionado. Emitir factura y gestionar pago.',
      'alta', 'auspiciante', NEW.id);
  end if;
  return NEW;
end;
$$ language plpgsql;

create trigger trg_auspiciante_stand
  after update on auspiciantes
  for each row execute function fn_auspiciante_stand();

-- 3. updated_at automático
create or replace function fn_updated_at()
returns trigger as $$
begin NEW.updated_at = now(); return NEW; end;
$$ language plpgsql;

create trigger trg_updated_congresos before update on congresos for each row execute function fn_updated_at();
create trigger trg_updated_disertantes before update on disertantes for each row execute function fn_updated_at();
create trigger trg_updated_auspiciantes before update on auspiciantes for each row execute function fn_updated_at();
create trigger trg_updated_logistica before update on logistica for each row execute function fn_updated_at();
create trigger trg_updated_tareas before update on tareas for each row execute function fn_updated_at();

-- ============================================================
-- RLS (Row Level Security) - habilitar para producción
-- ============================================================
alter table sociedades enable row level security;
alter table congresos enable row level security;
alter table reuniones enable row level security;
alter table reunion_comentarios enable row level security;
alter table disertantes enable row level security;
alter table logistica enable row level security;
alter table auspiciantes enable row level security;
alter table cobros enable row level security;
alter table tareas enable row level security;

-- Política permisiva para desarrollo (en producción: restringir por usuario)
create policy "allow_all_dev" on sociedades for all using (true) with check (true);
create policy "allow_all_dev" on congresos for all using (true) with check (true);
create policy "allow_all_dev" on reuniones for all using (true) with check (true);
create policy "allow_all_dev" on reunion_comentarios for all using (true) with check (true);
create policy "allow_all_dev" on disertantes for all using (true) with check (true);
create policy "allow_all_dev" on logistica for all using (true) with check (true);
create policy "allow_all_dev" on auspiciantes for all using (true) with check (true);
create policy "allow_all_dev" on cobros for all using (true) with check (true);
create policy "allow_all_dev" on tareas for all using (true) with check (true);

-- ============================================================
-- DATOS INICIALES DE EJEMPLO
-- ============================================================
insert into sociedades (id, nombre, descripcion) values
  ('11111111-0000-0000-0000-000000000001', 'Sociedad Paraguaya de Nutrición', 'Organización médica de nutricionistas'),
  ('11111111-0000-0000-0000-000000000002', 'Sociedad Paraguaya de Cardiología', 'Organización médica de cardiólogos');

insert into congresos (id, sociedad_id, nombre, fecha_inicio, fecha_fin, lugar, ciudad, estado) values
  ('22222222-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'JV1 - Congreso Nacional de Nutrición 2025', '2025-09-15', '2025-09-17', 'Hotel Sheraton', 'Asunción', 'activo'),
  ('22222222-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000002', 'Congreso de Cardiología 2025', '2025-11-20', '2025-11-22', 'Centro de Convenciones', 'Asunción', 'planificacion');
