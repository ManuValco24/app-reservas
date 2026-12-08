// The project's Drizzle schema — the source of truth for `npm run db:generate` (A3.5). Add the app's tables
import { index, integer, uniqueIndex, sqliteTable, text } from 'drizzle-orm/sqlite-core';
// below. Event logs, telemetry and analytics streams do not belong in this database (A3.18).
export * from './schema.auth';

export const bar = sqliteTable('bar', {
  id: text().primaryKey(),
  nombre: text().notNull(),
  logoUrl: text('logo_url').notNull().default(''),
  enlaceCarta: text('enlace_carta').notNull().default(''),
  confirmacionAutomatica: integer('confirmacion_automatica', { mode: 'boolean' }).notNull().default(false),
  whatsappPhoneId: text('whatsapp_phone_id').notNull().default(''),
  whatsappUserId: text('whatsapp_user_id').notNull().default(''),
  // Días de la semana en que el bar cierra cada semana (0 = lunes … 6 = domingo), separados por comas.
  diasCerrados: text('dias_cerrados').notNull().default(''),
  // Código que hay que escribir para ver las pantallas de entrar y registrarse.
  accesoCodigo: text('acceso_codigo').notNull().default('reservas2026'),
  // Horas de antelación mínima para que un cliente reserve (0 = sin límite).
  antelacionHoras: integer('antelacion_horas').notNull().default(2),
  // Enlace propio del establecimiento (/b/<slug>), la cuenta que lo administra y el correo donde recibe los avisos.
  slug: text(),
  ownerUserId: text('owner_user_id'),
  emailAviso: text('email_aviso').notNull().default(''),
}, (t) => [uniqueIndex('bar_slug_idx').on(t.slug), index('bar_owner_idx').on(t.ownerUserId)]);

// Fechas concretas en que el bar está cerrado.
export const cierres = sqliteTable('cierres', {
  fecha: text().primaryKey(),
  motivo: text().notNull().default(''),
});

// Cierres por establecimiento (la tabla `cierres` es la antigua, solo del bar principal).
export const cierresBar = sqliteTable(
  'cierres_bar',
  {
    id: text().primaryKey(),
    barId: text('bar_id').notNull().references(() => bar.id),
    fecha: text().notNull(),
    motivo: text().notNull().default(''),
  },
  (t) => [uniqueIndex('cierres_bar_fecha_idx').on(t.barId, t.fecha)],
);

export const zonas = sqliteTable('zonas', {
  id: text().primaryKey(),
  nombre: text().notNull(),
  orden: integer().notNull().default(0),
  // Días de la semana en que la zona está abierta (0 = lunes … 6 = domingo), separados por comas.
  dias: text().notNull().default('0,1,2,3,4,5,6'),
  barId: text('bar_id').notNull().default('main'),
}, (t) => [index('zonas_bar_orden_idx').on(t.barId, t.orden)]);

// Franjas por zona; `mesas` = cuántas reservas admite esa franja.
export const horarios = sqliteTable(
  'horarios',
  {
    id: text().primaryKey(),
    zonaId: text('zona_id').notNull().references(() => zonas.id),
    hora: text().notNull(),
    mesas: integer().notNull().default(5),
    // Máximo de comensales por reserva en esa hora; 0 = abierto (elige el cliente, hasta 20).
    maxComensales: integer('max_comensales').notNull().default(0),
  },
  (t) => [index('horarios_zona_hora_idx').on(t.zonaId, t.hora)],
);

export const reservas = sqliteTable(
  'reservas',
  {
    id: text().primaryKey(),
    fecha: text().notNull(),
    hora: text().notNull(),
    comensales: integer().notNull(),
    zona: text().notNull(),
    nombreCliente: text('nombre_cliente').notNull(),
    telefono: text().notNull(),
    email: text().notNull().default(''),
    estado: text({ enum: ['pendiente', 'confirmada', 'rechazada', 'cancelada', 'caducada', 'llegada'] }).notNull().default('pendiente'),
    createdAt: text('created_at').notNull(),
    barId: text('bar_id').notNull().default('main'),
  },
  (t) => [
    index('reservas_bar_fecha_idx').on(t.barId, t.fecha, t.hora),
    index('reservas_fecha_hora_idx').on(t.fecha, t.hora),
    index('reservas_slot_idx').on(t.fecha, t.zona, t.hora),
    index('reservas_email_idx').on(t.email),
    index('reservas_telefono_idx').on(t.telefono),
  ],
);
