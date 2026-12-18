ALTER TABLE "quotes" DROP CONSTRAINT "quotes_vehicle_id_vehicles_id_fk";
--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_id_customer_id_unique" UNIQUE("id","customer_id");--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_vehicle_customer_fk" FOREIGN KEY ("vehicle_id","customer_id") REFERENCES "public"."vehicles"("id","customer_id") ON DELETE cascade ON UPDATE no action;