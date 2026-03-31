# CongresApp 🏥
Sistema de gestión integral para organizadoras de congresos médicos.
Reemplaza completamente el uso de Excel con una app web moderna.

---

## 🗂 Estructura del proyecto

```
congresapp/
├── src/
│   ├── app/                    # Rutas Next.js App Router
│   │   ├── layout.tsx          # Layout global con sidebar
│   │   ├── page.tsx            # Redirect → /dashboard
│   │   ├── dashboard/          # Dashboard inteligente
│   │   ├── reuniones/          # Módulo de reuniones / actas
│   │   ├── disertantes/        # Módulo de disertantes (kanban)
│   │   ├── logistica/          # Logística automática
│   │   ├── auspiciantes/       # Pipeline de auspiciantes
│   │   ├── cobros/             # Gestión de cobros
│   │   └── tareas/             # Sistema de tareas
│   ├── components/
│   │   ├── ui/index.tsx        # Componentes UI reutilizables
│   │   ├── Sidebar.tsx         # Navegación lateral
│   │   ├── KanbanBoard.tsx     # Tablero kanban drag & drop
│   │   └── modules/            # Módulos de cada sección
│   ├── hooks/useData.ts        # Todos los hooks de Supabase
│   ├── store/app.store.ts      # Estado global (Zustand)
│   ├── lib/
│   │   ├── supabase.ts         # Cliente Supabase
│   │   └── utils.ts            # Utilidades y configuración de estados
│   └── types/index.ts          # Tipos TypeScript globales
├── supabase/
│   └── schema.sql              # Schema completo + triggers + datos de ejemplo
├── .env.example                # Variables de entorno (copiar a .env.local)
└── README.md
```

---

## 🚀 Cómo correrlo (paso a paso)

### 1. Crear el proyecto Supabase

1. Ir a [https://supabase.com](https://supabase.com) y crear una cuenta gratuita
2. Crear un nuevo proyecto (elegí la región más cercana, ej: South America)
3. Esperar que el proyecto se inicialice (~2 min)
4. Ir a **Settings → API** y copiar:
   - `Project URL`
   - `anon public` key

### 2. Ejecutar el schema en Supabase

1. En tu proyecto Supabase, ir a **SQL Editor**
2. Hacer clic en **"New query"**
3. Copiar y pegar el contenido completo de `supabase/schema.sql`
4. Hacer clic en **"Run"** (o Ctrl+Enter)
5. Verificar que se crearon las tablas en **Table Editor**

Esto creará automáticamente:
- Todas las tablas (sociedades, congresos, disertantes, logistica, auspiciantes, cobros, tareas, reuniones)
- Los triggers de automatización
- Las políticas de seguridad (RLS)
- Datos de ejemplo para empezar

### 3. Configurar variables de entorno

```bash
cp .env.example .env.local
```

Editar `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://TU_PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_aqui
```

### 4. Instalar dependencias y correr

```bash
# Con npm
npm install
npm run dev

# Con yarn
yarn install
yarn dev

# Con pnpm
pnpm install
pnpm dev
```

5. Abrir [http://localhost:3000](http://localhost:3000)

**Requisitos:** Node.js 18+ instalado

---

## 🧩 Módulos y funcionalidades

### Dashboard
- KPIs en tiempo real: disertantes, auspiciantes, montos, tareas
- Alertas automáticas: tareas vencidas, disertantes sin respuesta, logística pendiente
- Gráfico de estado de disertantes (donut)
- Pipeline de auspiciantes (barras)
- Resumen financiero: pendiente / facturado / cobrado

### Reuniones / Actas
- Crear reuniones con fecha, tema y lugar
- Sistema de comentarios tipo log (historial completo)
- Marcar comentarios como tareas asignadas
- Estado de tareas: pendiente / completada
- Expandir/colapsar cada reunión

### Disertantes
- Vista **Kanban** (drag & drop entre estados) y **Tabla**
- Estados: Invitado → Pendiente respuesta → Confirmado → Rechazado
- Al **confirmar** un disertante: se crean **automáticamente** 3 ítems de logística (vuelo, hotel, transporte) y una tarea
- Campos: nombre, país, especialidad, email, teléfono, becado, quién cubre

### Logística
- Se genera automáticamente (nunca se carga manualmente si el flujo es correcto)
- Agrupada por disertante
- Estados por ítem: Pendiente → En gestión → Confirmado
- Campos: proveedor, responsable, fecha, costo estimado

### Auspiciantes
- Vista **Kanban de pipeline** (7 etapas) y **Tabla**
- Pipeline: Invitación enviada → Esperando → Interesado → Stand seleccionado → Confirmado → Facturado → Pagado
- Al pasar a **Stand seleccionado**: se crea **automáticamente** un registro de cobro y una tarea de seguimiento
- Filtro visual de progreso del pipeline

### Cobros
- Generados automáticamente desde el módulo de Auspiciantes
- Estados: Pendiente → Facturado → Pago parcial → Pagado
- Barra de progreso financiero (% cobrado)
- Campos: nro. factura, fecha factura, fecha pago

### Tareas
- Vista **Lista** (agrupada por prioridad) y **Kanban**
- Prioridades: Baja, Media, Alta, Crítica
- Checkmark rápido para completar sin abrir el modal
- Tareas con origen: manual / disertante / auspiciante / reunión
- Filtro por prioridad
- Indicador de tareas vencidas (en rojo)

---

## ⚡ Automatizaciones implementadas

| Evento | Automatización |
|--------|---------------|
| Disertante → Confirmado | Se crean 3 ítems de logística (vuelo, hotel, transporte) + 1 tarea |
| Auspiciante → Stand seleccionado | Se crea 1 registro de cobro + 1 tarea de seguimiento |
| Cambios en filas | `updated_at` se actualiza automáticamente |

Estas automatizaciones viven en **triggers de PostgreSQL** en Supabase, no en el frontend. Funcionan aunque uses la app desde múltiples dispositivos o accedas directo a la base de datos.

---

## 🔒 Seguridad (para producción)

El schema actual tiene políticas RLS permisivas (`allow_all_dev`). Para producción:

1. Activar autenticación en Supabase (Auth → Email/Password)
2. Reemplazar las políticas RLS con reglas por usuario:
```sql
-- Ejemplo: solo el usuario autenticado ve sus datos
create policy "user_sees_own" on congresos
  for all using (auth.uid() = user_id);
```

---

## 📈 Cómo escalarlo

### Agregar autenticación
```bash
npm install @supabase/auth-helpers-nextjs
```
Usar `createServerComponentClient` en los layouts y proteger rutas.

### Agregar más congresos
El sistema ya soporta múltiples congresos. Solo crear nuevas filas en la tabla `congresos` con diferentes `sociedad_id`.

### Duplicar un congreso (bonus)
```sql
-- Función para duplicar congreso (copiar estructura sin datos)
create or replace function duplicar_congreso(origen_id uuid, nuevo_nombre text)
returns uuid as $$
declare nuevo_id uuid;
begin
  insert into congresos (sociedad_id, nombre, lugar, ciudad, pais, estado, presupuesto_usd)
  select sociedad_id, nuevo_nombre, lugar, ciudad, pais, 'planificacion', presupuesto_usd
  from congresos where id = origen_id
  returning id into nuevo_id;
  return nuevo_id;
end;
$$ language plpgsql;
```

### Notificaciones por email
Usar **Supabase Edge Functions** + Resend:
```typescript
// supabase/functions/notify-tarea/index.ts
// Se dispara cuando una tarea pasa a "critica"
```

### Exportar a Excel
Agregar en cualquier módulo:
```typescript
import * as XLSX from 'xlsx';
const ws = XLSX.utils.json_to_sheet(data);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Datos');
XLSX.writeFile(wb, 'export.xlsx');
```

### Deploy en producción
```bash
# Vercel (recomendado - gratis)
npm install -g vercel
vercel

# O conectar el repo de GitHub a vercel.com
# Las variables de entorno se configuran en el dashboard de Vercel
```

---

## 🛠 Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | Next.js 14 (App Router) + TypeScript |
| Estilos | Tailwind CSS |
| Base de datos | Supabase (PostgreSQL) |
| Estado global | Zustand |
| Gráficos | Recharts |
| UI Components | Radix UI (primitivos) |
| Notificaciones | React Hot Toast |
| Drag & Drop | Implementación nativa (sin librería extra) |

---

## 📞 Soporte

Si algo no funciona:
1. Verificar que las variables en `.env.local` sean correctas
2. Verificar que el schema SQL se ejecutó sin errores en Supabase
3. Ver la consola del navegador (F12) para errores de red
4. Verificar que las políticas RLS de Supabase permitan las operaciones
