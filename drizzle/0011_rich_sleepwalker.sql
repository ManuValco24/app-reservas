CREATE TABLE `cierres_bar` (
	`id` text PRIMARY KEY NOT NULL,
	`bar_id` text NOT NULL,
	`fecha` text NOT NULL,
	`motivo` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`bar_id`) REFERENCES `bar`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cierres_bar_fecha_idx` ON `cierres_bar` (`bar_id`,`fecha`);--> statement-breakpoint
ALTER TABLE `bar` ADD `slug` text;--> statement-breakpoint
ALTER TABLE `bar` ADD `owner_user_id` text;--> statement-breakpoint
ALTER TABLE `bar` ADD `email_aviso` text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `bar_slug_idx` ON `bar` (`slug`);--> statement-breakpoint
CREATE INDEX `bar_owner_idx` ON `bar` (`owner_user_id`);--> statement-breakpoint
ALTER TABLE `reservas` ADD `bar_id` text DEFAULT 'main' NOT NULL;--> statement-breakpoint
CREATE INDEX `reservas_bar_fecha_idx` ON `reservas` (`bar_id`,`fecha`,`hora`);--> statement-breakpoint
ALTER TABLE `zonas` ADD `bar_id` text DEFAULT 'main' NOT NULL;--> statement-breakpoint
CREATE INDEX `zonas_bar_orden_idx` ON `zonas` (`bar_id`,`orden`);--> statement-breakpoint
UPDATE bar SET slug = 'principal' WHERE id = 'main' AND slug IS NULL;
--> statement-breakpoint
INSERT OR IGNORE INTO cierres_bar (id, bar_id, fecha, motivo) SELECT 'main:' || fecha, 'main', fecha, motivo FROM cierres;
