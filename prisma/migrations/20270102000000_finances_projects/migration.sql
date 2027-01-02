-- Catégories modifiables et projets (« Noël 2026 ») : une dépense garde sa catégorie et peut être rangée dans un projet.
-- Purely additive: no existing operation or category is changed, only the new "defaultKey" column is filled.
-- AlterTable
ALTER TABLE "finances_category" ADD COLUMN     "defaultKey" TEXT;

-- AlterTable
ALTER TABLE "finances_transaction" ADD COLUMN     "projectId" TEXT;

-- CreateTable
CREATE TABLE "finances_project" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#64748b',
    "icon" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finances_project_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "finances_project_userId_name_key" ON "finances_project"("userId", "name");

-- CreateIndex
CREATE INDEX "finances_transaction_projectId_idx" ON "finances_transaction"("projectId");

-- AddForeignKey
ALTER TABLE "finances_project" ADD CONSTRAINT "finances_project_userId_fkey" FOREIGN KEY ("userId") REFERENCES "account_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finances_transaction" ADD CONSTRAINT "finances_transaction_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "finances_project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Default categories keep being recognised by the imports once renamed in the app.
UPDATE "finances_category" AS c SET "defaultKey" = d."key"
FROM (VALUES
    ('APPORTS', 'Apports', 'INCOME'),
    ('TICKETS_RESTAURANT', 'Tickets restaurant', 'INCOME'),
    ('CHARGES_FIXES', 'Charges fixes', 'EXPENSE'),
    ('LOGEMENT', 'Logement, charges, assurances', 'EXPENSE'),
    ('ABONNEMENTS', 'Abonnements', 'EXPENSE'),
    ('CREDITS', 'Crédits, impôts, frais bancaires', 'EXPENSE'),
    ('COURSES', 'Courses, alimentation, repas travail', 'EXPENSE'),
    ('SORTIES', 'Sorties, bar, restaurant, loisirs', 'EXPENSE'),
    ('DEPLACEMENTS', 'Voiture, déplacement, parking', 'EXPENSE'),
    ('AUTRES', 'Autres dépenses', 'EXPENSE')
) AS d("key", "name", "kind")
WHERE c."name" = d."name" AND c."kind"::text = d."kind";

-- Business rules Prisma cannot express (hand-written)
-- A transfer between two accounts costs nothing: it never belongs to a project.
ALTER TABLE "finances_transaction" ADD CONSTRAINT "finances_transaction_project_check" CHECK ("type" <> 'TRANSFER' OR "projectId" IS NULL);

-- Subcategories are one level deep and share the kind (expense / income) of their parent.
CREATE FUNCTION "finances_category_depth"() RETURNS trigger AS $$
BEGIN
  IF NEW."parentId" IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM "finances_category"
      WHERE "id" = NEW."parentId" AND "id" <> NEW."id" AND "parentId" IS NULL AND "kind" = NEW."kind" AND "userId" = NEW."userId"
    ) THEN
      RAISE EXCEPTION 'finances_category_depth: invalid parent category' USING ERRCODE = 'check_violation';
    END IF;
    IF EXISTS (SELECT 1 FROM "finances_category" WHERE "parentId" = NEW."id") THEN
      RAISE EXCEPTION 'finances_category_depth: a category with subcategories cannot become one' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "finances_category_depth_check"
  BEFORE INSERT OR UPDATE OF "parentId", "kind" ON "finances_category"
  FOR EACH ROW EXECUTE FUNCTION "finances_category_depth"();
