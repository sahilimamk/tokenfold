CREATE TABLE `leads` (
	`id` text PRIMARY KEY NOT NULL,
	`report` text NOT NULL,
	`email` text NOT NULL,
	`company` text,
	`role` text,
	`band` text,
	`intent` text NOT NULL,
	`created` integer NOT NULL,
	`sent` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `quotas` (
	`bucket` text PRIMARY KEY NOT NULL,
	`hits` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`created` integer NOT NULL
);
