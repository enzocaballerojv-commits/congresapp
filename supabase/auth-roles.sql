-- ============================================================
-- CONGRESAPP - Sistema de Roles y Permisos
-- Ejecutar en Supabase SQL Editor DESPUÉS del schema principal
-- ============================================================

-- Tabla de perfiles de usuario (extiende auth.users de Supabase)
create table if not exists user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nombre text not null,
  rol text not null default 'sociedad' check (rol in ('master','asistente','sociedad','logistica')),
  activo boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Trigger para crear perfil automáticamente al registrar usuario
create or replace function fn_create_user_profile()
returns trigger as $$
begin
  insert into user_profiles (id, email, nombre, rol)
  values (NEW.id, NEW.email, coalesce(NEW.raw_user_meta_data->>'nombre', split_part(NEW.email,'@',1)), 
          coalesce(NEW.raw_user_meta_data->>'rol', 'sociedad'));
  return NEW;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_create_user_profile on auth.users;
create trigger trg_create_user_profile
  after insert on auth.users
  for each row execute function fn_create_user_profile();

-- updated_at automático
create trigger trg_updated_user_profiles 
  before update on user_profiles 
  for each row execute function fn_updated_at();

-- RLS en user_profiles
alter table user_profiles enable row level security;

-- Cualquier usuario autenticado puede ver su propio perfil
create policy "users_see_own_profile" on user_profiles
  for select using (auth.uid() = id);

-- Solo master puede ver todos los perfiles
create policy "master_sees_all_profiles" on user_profiles
  for all using (
    exists (
      select 1 from user_profiles 
      where id = auth.uid() and rol = 'master'
    )
  );

-- ============================================================
-- FUNCIÓN HELPER: obtener rol del usuario actual
-- ============================================================
create or replace function get_my_rol()
returns text as $$
  select rol from user_profiles where id = auth.uid();
$$ language sql security definer stable;

-- ============================================================
-- ACTUALIZAR POLÍTICAS RLS CON CONTROL POR ROL
-- ============================================================

-- Eliminar políticas permisivas de desarrollo
drop policy if exists "allow_all_dev" on sociedades;
drop policy if exists "allow_all_dev" on congresos;
drop policy if exists "allow_all_dev" on reuniones;
drop policy if exists "allow_all_dev" on reunion_comentarios;
drop policy if exists "allow_all_dev" on disertantes;
drop policy if exists "allow_all_dev" on logistica;
drop policy if exists "allow_all_dev" on auspiciantes;
drop policy if exists "allow_all_dev" on cobros;
drop policy if exists "allow_all_dev" on tareas;

-- ── SOCIEDADES ──────────────────────────────────────────────
-- Todos los roles autenticados pueden ver
create policy "auth_read_sociedades" on sociedades
  for select using (auth.role() = 'authenticated');
-- Solo master y asistente pueden modificar
create policy "edit_sociedades" on sociedades
  for all using (get_my_rol() in ('master','asistente'));

-- ── CONGRESOS ───────────────────────────────────────────────
create policy "auth_read_congresos" on congresos
  for select using (auth.role() = 'authenticated');
create policy "edit_congresos" on congresos
  for all using (get_my_rol() in ('master','asistente'));

-- ── REUNIONES ───────────────────────────────────────────────
-- Solo master y asistente ven reuniones (contienen info interna)
create policy "auth_read_reuniones" on reuniones
  for select using (get_my_rol() in ('master','asistente'));
create policy "edit_reuniones" on reuniones
  for all using (get_my_rol() in ('master','asistente'));

create policy "auth_read_comentarios" on reunion_comentarios
  for select using (get_my_rol() in ('master','asistente'));
create policy "edit_comentarios" on reunion_comentarios
  for all using (get_my_rol() in ('master','asistente'));

-- ── DISERTANTES ─────────────────────────────────────────────
-- Todos ven disertantes
create policy "auth_read_disertantes" on disertantes
  for select using (auth.role() = 'authenticated');
-- Master, asistente y logística pueden editar
create policy "edit_disertantes" on disertantes
  for all using (get_my_rol() in ('master','asistente','logistica'));

-- ── LOGÍSTICA ───────────────────────────────────────────────
-- Todos ven logística
create policy "auth_read_logistica" on logistica
  for select using (auth.role() = 'authenticated');
-- Master, asistente y logística pueden editar
create policy "edit_logistica" on logistica
  for all using (get_my_rol() in ('master','asistente','logistica'));

-- ── AUSPICIANTES ────────────────────────────────────────────
-- Todos ven auspiciantes
create policy "auth_read_auspiciantes" on auspiciantes
  for select using (auth.role() = 'authenticated');
-- Solo master y asistente pueden editar
create policy "edit_auspiciantes" on auspiciantes
  for all using (get_my_rol() in ('master','asistente'));

-- ── COBROS ──────────────────────────────────────────────────
-- SOLO master ve cobros (información financiera sensible)
create policy "master_read_cobros" on cobros
  for select using (get_my_rol() = 'master');
create policy "master_edit_cobros" on cobros
  for all using (get_my_rol() = 'master');

-- ── TAREAS ──────────────────────────────────────────────────
-- Master, asistente y logística ven tareas
create policy "auth_read_tareas" on tareas
  for select using (get_my_rol() in ('master','asistente','logistica'));
-- Master y asistente pueden editar
create policy "edit_tareas" on tareas
  for all using (get_my_rol() in ('master','asistente'));
-- Logística puede actualizar sus propias tareas
create policy "logistica_edit_tareas" on tareas
  for update using (get_my_rol() = 'logistica' and origen = 'disertante');

-- ============================================================
-- CREAR USUARIO MASTER INICIAL
-- (Reemplazá con tu email real antes de ejecutar)
-- ============================================================
-- IMPORTANTE: Después de ejecutar este script, creá tu usuario master
-- desde Supabase Auth → Users → "Invite user" con tu email,
-- luego ejecutá esto para darle rol master:
--
-- update user_profiles set rol = 'master' where email = 'TU_EMAIL@gmail.com';
