import { Inject, Injectable } from '@nestjs/common';
import { DATABASE_CONNECTION } from 'src/database/database-connection';
import * as schema from './schema';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { CategoriesService } from 'src/categories/categories.service';

@Injectable()
export class PostsService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly database: NodePgDatabase<typeof schema>,
    private readonly categoriesService: CategoriesService,
  ) {}

  async getPosts() {
    return this.database.query.posts.findMany({
      with: { user: true, postsToCategories: true },
    });
  }

  async getPost(id: number) {
    return this.database.query.posts.findFirst({
      with: { user: true, postsToCategories: true },
      where: eq(schema.posts.id, id),
    });
  }

  async createPosts(post: typeof schema.posts.$inferInsert, category?: string) {
    await this.database.transaction(async (tx) => {
      const createdPost = await tx
        .insert(schema.posts)
        .values(post)
        .returning({ id: schema.posts.id });

      if (category) {
        const categoryId = await this.categoriesService.createCategory(
          {
            name: category,
          },
          tx,
        );

        await this.categoriesService.addToPost(
          {
            postId: createdPost[0].id,
            categoryId: categoryId,
          },
          tx,
        );
      }
    });
  }
}
