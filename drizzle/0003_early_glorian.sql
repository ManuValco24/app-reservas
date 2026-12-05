CREATE TABLE `bar` (
	`id` text PRIMARY KEY NOT NULL,
	`nombre` text NOT NULL,
	`logo_url` text DEFAULT '' NOT NULL,
	`enlace_carta` text DEFAULT '' NOT NULL,
	`confirmacion_automatica` integer DEFAULT false NOT NULL,
	`whatsapp_phone_id` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `horarios` (
	`id` text PRIMARY KEY NOT NULL,
	`zona_id` text NOT NULL,
	`hora` text NOT NULL,
	`mesas` integer DEFAULT 5 NOT NULL,
	FOREIGN KEY (`zona_id`) REFERENCES `zonas`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `horarios_zona_hora_idx` ON `horarios` (`zona_id`,`hora`);--> statement-breakpoint
CREATE TABLE `reservas` (
	`id` text PRIMARY KEY NOT NULL,
	`fecha` text NOT NULL,
	`hora` text NOT NULL,
	`comensales` integer NOT NULL,
	`zona` text NOT NULL,
	`nombre_cliente` text NOT NULL,
	`telefono` text NOT NULL,
	`estado` text DEFAULT 'pendiente' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reservas_fecha_hora_idx` ON `reservas` (`fecha`,`hora`);--> statement-breakpoint
CREATE INDEX `reservas_slot_idx` ON `reservas` (`fecha`,`zona`,`hora`);--> statement-breakpoint
CREATE TABLE `zonas` (
	`id` text PRIMARY KEY NOT NULL,
	`nombre` text NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL
);
