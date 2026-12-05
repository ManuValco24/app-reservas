// The project's Drizzle schema — the source of truth for `npm run db:generate` (A3.5). Add the app's tables
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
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
});

export const zonas = sqliteTable('zonas', {
  id: text().primaryKey(),
  nombre: text().notNull(),
  orden: integer().notNull().default(0),
});

// Franjas por zona; `mesas` = cuántas reservas admite esa franja.
export const horarios = sqliteTable(
  'horarios',
  {
    id: text().primaryKey(),
    zonaId: text('zona_id').notNull().references(() => zonas.id),
    hora: text().notNull(),
    mesas: integer().notNull().default(5),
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
    estado: text({ enum: ['pendiente', 'confirmada', 'rechazada'] }).notNull().default('pendiente'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('reservas_fecha_hora_idx').on(t.fecha, t.hora),
    index('reservas_slot_idx').on(t.fecha, t.zona, t.hora),
  ],
);
