import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_addresses_country" ADD VALUE 'TN' BEFORE 'US';
  CREATE TABLE "products_how_to_use" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"step" varchar
  );
  
  CREATE TABLE "_products_v_version_how_to_use" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"step" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "products" ADD COLUMN "tagline" varchar;
  ALTER TABLE "products" ADD COLUMN "search_keywords" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_tagline" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_search_keywords" varchar;
  ALTER TABLE "products_how_to_use" ADD CONSTRAINT "products_how_to_use_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_how_to_use" ADD CONSTRAINT "_products_v_version_how_to_use_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "products_how_to_use_order_idx" ON "products_how_to_use" USING btree ("_order");
  CREATE INDEX "products_how_to_use_parent_id_idx" ON "products_how_to_use" USING btree ("_parent_id");
  CREATE INDEX "_products_v_version_how_to_use_order_idx" ON "_products_v_version_how_to_use" USING btree ("_order");
  CREATE INDEX "_products_v_version_how_to_use_parent_id_idx" ON "_products_v_version_how_to_use" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "products_how_to_use" CASCADE;
  DROP TABLE "_products_v_version_how_to_use" CASCADE;
  ALTER TABLE "addresses" ALTER COLUMN "country" SET DATA TYPE text;
  DROP TYPE "public"."enum_addresses_country";
  CREATE TYPE "public"."enum_addresses_country" AS ENUM('US', 'GB', 'CA', 'AU', 'AT', 'BE', 'BR', 'BG', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HK', 'HU', 'IN', 'IE', 'IT', 'JP', 'LV', 'LT', 'LU', 'MY', 'MT', 'MX', 'NL', 'NZ', 'NO', 'PL', 'PT', 'RO', 'SG', 'SK', 'SI', 'ES', 'SE', 'CH');
  ALTER TABLE "addresses" ALTER COLUMN "country" SET DATA TYPE "public"."enum_addresses_country" USING "country"::"public"."enum_addresses_country";
  ALTER TABLE "products" DROP COLUMN "tagline";
  ALTER TABLE "products" DROP COLUMN "search_keywords";
  ALTER TABLE "_products_v" DROP COLUMN "version_tagline";
  ALTER TABLE "_products_v" DROP COLUMN "version_search_keywords";`)
}
