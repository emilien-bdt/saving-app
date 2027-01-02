-- CreateEnum
CREATE TYPE "RepasRecipeType" AS ENUM ('STARTER', 'MAIN', 'DESSERT', 'OTHER');

-- CreateEnum
CREATE TYPE "RepasRecipeDifficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');

-- CreateEnum
CREATE TYPE "RepasRecipeUnit" AS ENUM ('PIECE', 'G', 'ML', 'TBSP', 'TSP', 'PINCH');

-- AlterTable
ALTER TABLE "repas_dish" ADD COLUMN     "recipeId" TEXT;

-- CreateTable
CREATE TABLE "repas_recipe" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" "RepasRecipeType" NOT NULL DEFAULT 'MAIN',
    "difficulty" "RepasRecipeDifficulty" NOT NULL DEFAULT 'EASY',
    "servings" INTEGER NOT NULL,
    "prepMinutes" INTEGER,
    "cookMinutes" INTEGER,
    "vegetarian" BOOLEAN NOT NULL DEFAULT false,
    "glutenFree" BOOLEAN NOT NULL DEFAULT false,
    "lactoseFree" BOOLEAN NOT NULL DEFAULT false,
    "steps" TEXT[],
    "shared" BOOLEAN NOT NULL DEFAULT false,
    "publicToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repas_recipe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repas_recipe_ingredient" (
    "id" TEXT NOT NULL,
    "recipeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "amount" DECIMAL(9,2),
    "unit" "RepasRecipeUnit" NOT NULL DEFAULT 'PIECE',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "repas_recipe_ingredient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repas_recipe_photo" (
    "recipeId" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repas_recipe_photo_pkey" PRIMARY KEY ("recipeId")
);

-- CreateTable
CREATE TABLE "repas_recipe_favorite" (
    "userId" TEXT NOT NULL,
    "recipeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "repas_recipe_favorite_pkey" PRIMARY KEY ("userId","recipeId")
);

-- CreateIndex
CREATE UNIQUE INDEX "repas_recipe_publicToken_key" ON "repas_recipe"("publicToken");

-- CreateIndex
CREATE INDEX "repas_recipe_authorId_idx" ON "repas_recipe"("authorId");

-- CreateIndex
CREATE INDEX "repas_recipe_ingredient_recipeId_idx" ON "repas_recipe_ingredient"("recipeId");

-- CreateIndex
CREATE INDEX "repas_recipe_favorite_recipeId_idx" ON "repas_recipe_favorite"("recipeId");

-- CreateIndex
CREATE INDEX "repas_dish_recipeId_idx" ON "repas_dish"("recipeId");

-- AddForeignKey
ALTER TABLE "repas_dish" ADD CONSTRAINT "repas_dish_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "repas_recipe"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repas_recipe" ADD CONSTRAINT "repas_recipe_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "account_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repas_recipe_ingredient" ADD CONSTRAINT "repas_recipe_ingredient_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "repas_recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repas_recipe_photo" ADD CONSTRAINT "repas_recipe_photo_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "repas_recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repas_recipe_favorite" ADD CONSTRAINT "repas_recipe_favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "account_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repas_recipe_favorite" ADD CONSTRAINT "repas_recipe_favorite_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "repas_recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Business rules Prisma cannot express (hand-written CHECK constraints).
ALTER TABLE "repas_recipe" ADD CONSTRAINT "repas_recipe_title_check" CHECK (char_length(btrim("title")) BETWEEN 1 AND 120);
ALTER TABLE "repas_recipe" ADD CONSTRAINT "repas_recipe_servings_check" CHECK ("servings" BETWEEN 1 AND 50);
ALTER TABLE "repas_recipe" ADD CONSTRAINT "repas_recipe_minutes_check" CHECK (("prepMinutes" IS NULL OR "prepMinutes" BETWEEN 0 AND 6000) AND ("cookMinutes" IS NULL OR "cookMinutes" BETWEEN 0 AND 6000));
ALTER TABLE "repas_recipe_ingredient" ADD CONSTRAINT "repas_recipe_ingredient_name_check" CHECK (char_length(btrim("name")) BETWEEN 1 AND 80);
ALTER TABLE "repas_recipe_ingredient" ADD CONSTRAINT "repas_recipe_ingredient_amount_check" CHECK ("amount" IS NULL OR "amount" > 0);
ALTER TABLE "repas_recipe_photo" ADD CONSTRAINT "repas_recipe_photo_mime_check" CHECK ("mimeType" IN ('image/jpeg', 'image/png', 'image/webp'));
ALTER TABLE "repas_recipe_photo" ADD CONSTRAINT "repas_recipe_photo_size_check" CHECK (octet_length("data") BETWEEN 1 AND 3145728);
