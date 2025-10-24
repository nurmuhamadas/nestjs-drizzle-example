import { Inject, Injectable } from '@nestjs/common';
import { DATABASE_CONNECTION } from 'src/database/database-connection';
import * as schema from './schema';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';

@Injectable()
export class PostsService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly database: NodePgDatabase<typeof schema>,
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

  async createPosts(post: typeof schema.posts.$inferInsert) {
    await this.database.insert(schema.posts).values(post);
  }
}
