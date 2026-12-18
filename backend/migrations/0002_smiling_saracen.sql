ALTER TABLE "audit_events" DROP CONSTRAINT "audit_events_entity_check";--> statement-breakpoint
DROP INDEX "audit_events_customer_created_at_idx";--> statement-breakpoint
DROP INDEX "audit_events_quote_created_at_idx";--> statement-breakpoint
ALTER TABLE "audit_events" ADD COLUMN "entity_id" uuid;--> statement-breakpoint
UPDATE "audit_events" SET "entity_id" = COALESCE("customer_id", "quote_id");--> statement-breakpoint
CREATE INDEX "audit_events_entity_created_at_idx" ON "audit_events" USING btree ("entity_type","entity_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_events_user_created_at_idx" ON "audit_events" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_entity_check" CHECK ("audit_events"."entity_type" IN ('customer', 'quote') AND "audit_events"."entity_id" IS NOT NULL);