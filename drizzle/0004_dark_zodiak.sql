ALTER TABLE "category" RENAME TO "categories";--> statement-breakpoint
ALTER TABLE "posts_to_categories" DROP CONSTRAINT "posts_to_categories_category_id_category_id_fk";
--> statement-breakpoint
ALTER TABLE "posts_to_categories" ADD CONSTRAINT "posts_to_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;