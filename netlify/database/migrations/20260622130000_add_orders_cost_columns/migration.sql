ALTER TABLE "orders" ADD COLUMN "cost_per_unit" integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "total_cost" integer DEFAULT 0 NOT NULL;
