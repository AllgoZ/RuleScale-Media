import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "note" varchar DEFAULT 'This is not a physical product. You get digital files to download.';
  ALTER TABLE "site_settings" ADD COLUMN "show_whats_app_button" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" DROP COLUMN "note";
  ALTER TABLE "site_settings" DROP COLUMN "show_whats_app_button";`)
}
