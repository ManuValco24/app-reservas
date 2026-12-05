CREATE TABLE `cierres` (
	`fecha` text PRIMARY KEY NOT NULL,
	`motivo` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE `bar` ADD `dias_cerrados` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `reservas` ADD `email` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `zonas` ADD `dias` text DEFAULT '0,1,2,3,4,5,6' NOT NULL;
--> statement-breakpoint
UPDATE `zonas` SET `nombre` = 'Salón' WHERE `id` = 'barra';--> statement-breakpoint
UPDATE `reservas` SET `zona` = 'Salón' WHERE `zona` = 'Barra';
