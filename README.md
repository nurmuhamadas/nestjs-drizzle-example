# NestJS Drizzle Sample

[![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-000000?style=for-the-badge&logo=drizzle&logoColor=white)](https://orm.drizzle.team/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)

This is a minimalist example demonstrating the integration of Drizzle ORM with NestJS. It provides a simple REST API for managing users, posts, and categories using PostgreSQL, showcasing basic CRUD operations, relationships, and transactions.

## Introduction

This application illustrates how to use Drizzle ORM in a NestJS project to interact with a PostgreSQL database. It includes three main entities:

- **Users**: Basic user information with email and password.
- **Posts**: Blog-like posts associated with users, including content and publication status.
- **Categories**: Tags or categories that can be assigned to posts via a many-to-many relationship.

The project emphasizes simplicity and educational value, focusing on Drizzle's type-safe queries, schema definitions, and integration with NestJS modules.

## Setup

### Prerequisites

- Node.js (v18 or higher)
- pnpm (or npm/yarn)
- Docker (for PostgreSQL)

### Installation

1. Clone the repository:

   ```bash
   git clone <repository-url>
   cd nestjs-drizzle-sample
   ```

2. Install dependencies:

   ```bash
   pnpm install
   ```

   Key dependencies include:
   - `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`: NestJS framework
   - `drizzle-orm`: ORM for database operations
   - `pg`: PostgreSQL driver
   - `drizzle-kit`: For migrations (dev dependency)

3. Set up environment variables:

   ```bash
   cp .env.example .env
   ```

   Update `.env` with your database URL:

   ```
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/nestjs-drizzle
   ```

4. Start PostgreSQL with Docker:

   ```bash
   docker-compose up -d
   ```

5. Run database migrations:
   ```bash
   pnpm run db:generate
   pnpm run db:migrate
   ```

## Project Structure

The project follows a modular NestJS structure:

- `src/main.ts`: Application bootstrap.
- `src/app.module.ts`: Main module importing database and feature modules.
- `src/database/`: Database configuration and connection setup.
- `src/users/`: Users module with controller, service, and schema.
- `src/posts/`: Posts module with controller, service, and schema.
- `src/categories/`: Categories module with controller, service, and schema.
- `drizzle/`: Generated migration files.

Example from `src/main.ts`:

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

## CRUD Operations

The application provides basic CRUD operations through REST endpoints, using Drizzle for database interactions.

### Users

- **GET /users**: Retrieve all users with related posts and profiles.
- **POST /users**: Create a new user.
- **POST /users/profile**: Create a user profile.

Example service method from `src/users/users.service.ts`:

```typescript
async getUsers() {
  return this.database.query.users.findMany({
    with: { posts: true, profile: true },
  });
}
```

### Posts

- **GET /posts**: Retrieve all posts with user and categories.
- **GET /posts/:id**: Retrieve a specific post.
- **POST /posts**: Create a new post, optionally with a category.

Example from `src/posts/posts.service.ts`:

```typescript
async getPosts() {
  return this.database.query.posts.findMany({
    with: { user: true, postsToCategories: true },
  });
}
```

### Categories

- **GET /categories**: Retrieve all categories with associated posts.
- **POST /categories**: Create a new category.
- **POST /categories/post**: Add a category to a post.

Example from `src/categories/categories.service.ts`:

```typescript
async getCategories() {
  return this.database.query.categories.findMany({
    with: { postsToCategories: true },
  });
}
```

## Relations

Drizzle allows defining relationships in schema files for type-safe queries.

### Schema Definitions

From `src/users/schema.ts`:

```typescript
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').unique(),
  password: text('password'),
});

export const userRelations = relations(users, ({ many, one }) => ({
  posts: many(posts),
  profile: one(profile),
}));
```

From `src/posts/schema.ts`:

```typescript
export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  content: text('title'),
  published: boolean('published').default(false),
  timestamp: timestamp('timestamp').defaultNow(),
  userId: integer('user_id').references(() => users.id),
});

export const postRelations = relations(posts, ({ one, many }) => ({
  user: one(users, {
    fields: [posts.userId],
    references: [users.id],
  }),
  postsToCategories: many(postsToCategories),
}));
```

From `src/categories/schema.ts` (many-to-many):

```typescript
export const postsToCategories = pgTable(
  'posts_to_categories',
  {
    postId: integer('post_id')
      .notNull()
      .references(() => posts.id),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.postId, t.categoryId] }),
  }),
);
```

### Querying Relations

Use `with` in queries to fetch related data, as shown in the CRUD examples above.

## Transactions

Drizzle supports transactions for atomic operations, useful for maintaining data consistency.

Example from `src/posts/posts.service.ts` when creating a post with a category:

```typescript
async createPosts(post: typeof schema.posts.$inferInsert, category?: string) {
  await this.database.transaction(async (tx) => {
    const createdPost = await tx
      .insert(schema.posts)
      .values(post)
      .returning({ id: schema.posts.id });

    if (category) {
      const categoryId = await this.categoriesService.createCategory(
        { name: category },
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
```

This ensures that post creation and category association happen atomically.

## Other Essential Features

### Migrations

Drizzle Kit generates SQL migrations from schema changes. Configuration in `drizzle.config.ts`:

```typescript
export default defineConfig({
  schema: './src/**/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

Run migrations with `pnpm run db:migrate` to apply changes to the database.

### Query Building

Drizzle provides a fluent API for building queries, including filters like `eq`:

```typescript
import { eq } from 'drizzle-orm';

async getPost(id: number) {
  return this.database.query.posts.findFirst({
    with: { user: true, postsToCategories: true },
    where: eq(schema.posts.id, id),
  });
}
```

### Error Handling

NestJS handles errors through exceptions. Drizzle queries may throw errors for invalid data or constraints, which can be caught and handled in services or controllers.

This example focuses on core Drizzle features in a NestJS context, providing a foundation for more complex applications.
