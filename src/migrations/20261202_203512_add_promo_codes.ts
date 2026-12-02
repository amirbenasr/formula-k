import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_promo_codes_prize" AS ENUM('pct10', 'freeMask', 'pct20');
  CREATE TYPE "public"."enum_promo_codes_status" AS ENUM('issued', 'redeemed', 'void');
  CREATE TABLE "promo_codes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"prize" "enum_promo_codes_prize" NOT NULL,
  	"phone" varchar NOT NULL,
  	"instagram" varchar,
  	"campaign" varchar DEFAULT 'tag-and-glow' NOT NULL,
  	"status" "enum_promo_codes_status" DEFAULT 'issued' NOT NULL,
  	"valid_from" timestamp(3) with time zone NOT NULL,
  	"valid_until" timestamp(3) with time zone NOT NULL,
  	"order_id" integer,
  	"redeemed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "orders" ADD COLUMN "promo_code" varchar;
  ALTER TABLE "orders" ADD COLUMN "promo_reward" varchar;
  ALTER TABLE "orders" ADD COLUMN "promo_discount" numeric;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "promo_codes_id" integer;
  ALTER TABLE "promo_codes" ADD CONSTRAINT "promo_codes_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "promo_codes_code_idx" ON "promo_codes" USING btree ("code");
  CREATE INDEX "promo_codes_prize_idx" ON "promo_codes" USING btree ("prize");
  CREATE INDEX "promo_codes_campaign_idx" ON "promo_codes" USING btree ("campaign");
  CREATE INDEX "promo_codes_status_idx" ON "promo_codes" USING btree ("status");
  CREATE INDEX "promo_codes_order_idx" ON "promo_codes" USING btree ("order_id");
  CREATE INDEX "promo_codes_updated_at_idx" ON "promo_codes" USING btree ("updated_at");
  CREATE INDEX "promo_codes_created_at_idx" ON "promo_codes" USING btree ("created_at");
  CREATE UNIQUE INDEX "phone_campaign_idx" ON "promo_codes" USING btree ("phone","campaign");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_promo_codes_fk" FOREIGN KEY ("promo_codes_id") REFERENCES "public"."promo_codes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "orders_promo_code_idx" ON "orders" USING btree ("promo_code");
  CREATE INDEX "payload_locked_documents_rels_promo_codes_id_idx" ON "payload_locked_documents_rels" USING btree ("promo_codes_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "promo_codes" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "promo_codes" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_promo_codes_fk";
  
  DROP INDEX "orders_promo_code_idx";
  DROP INDEX "payload_locked_documents_rels_promo_codes_id_idx";
  ALTER TABLE "orders" DROP COLUMN "promo_code";
  ALTER TABLE "orders" DROP COLUMN "promo_reward";
  ALTER TABLE "orders" DROP COLUMN "promo_discount";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "promo_codes_id";
  DROP TYPE "public"."enum_promo_codes_prize";
  DROP TYPE "public"."enum_promo_codes_status";`)
}
