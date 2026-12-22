import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "demo_sites" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"html_url" varchar NOT NULL,
  	"wireframe_url" varchar,
  	"published" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "site_settings" ALTER COLUMN "contact_email" SET DEFAULT 'rulescalemedia@gmail.com';
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "demo_sites_id" integer;
  CREATE UNIQUE INDEX "demo_sites_slug_idx" ON "demo_sites" USING btree ("slug");
  CREATE INDEX "demo_sites_updated_at_idx" ON "demo_sites" USING btree ("updated_at");
  CREATE INDEX "demo_sites_created_at_idx" ON "demo_sites" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_demo_sites_fk" FOREIGN KEY ("demo_sites_id") REFERENCES "public"."demo_sites"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_demo_sites_id_idx" ON "payload_locked_documents_rels" USING btree ("demo_sites_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "demo_sites" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "demo_sites" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_demo_sites_fk";
  
  DROP INDEX "payload_locked_documents_rels_demo_sites_id_idx";
  ALTER TABLE "site_settings" ALTER COLUMN "contact_email" SET DEFAULT 'hello@rulescale.media';
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "demo_sites_id";`)
}
