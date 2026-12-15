CREATE TABLE `records` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`editor` text NOT NULL,
	`changed` integer NOT NULL
);
