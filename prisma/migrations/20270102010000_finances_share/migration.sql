-- CreateTable
CREATE TABLE "finances_share" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "partnerName" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finances_share_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finances_share_rule" (
    "id" TEXT NOT NULL,
    "shareId" TEXT NOT NULL,
    "categoryId" TEXT,
    "labelKey" TEXT,
    "shared" BOOLEAN NOT NULL DEFAULT true,
    "since" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "finances_share_rule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finances_share_repayment" (
    "id" TEXT NOT NULL,
    "shareId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "dueCents" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "finances_share_repayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finances_share_settlement" (
    "transactionId" TEXT NOT NULL,
    "repaymentId" TEXT NOT NULL,

    CONSTRAINT "finances_share_settlement_pkey" PRIMARY KEY ("transactionId")
);

-- CreateIndex
CREATE UNIQUE INDEX "finances_share_userId_key" ON "finances_share"("userId");

-- CreateIndex
CREATE INDEX "finances_share_rule_categoryId_idx" ON "finances_share_rule"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "finances_share_rule_shareId_categoryId_key" ON "finances_share_rule"("shareId", "categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "finances_share_rule_shareId_labelKey_key" ON "finances_share_rule"("shareId", "labelKey");

-- CreateIndex
CREATE INDEX "finances_share_repayment_shareId_date_idx" ON "finances_share_repayment"("shareId", "date");

-- CreateIndex
CREATE INDEX "finances_share_settlement_repaymentId_idx" ON "finances_share_settlement"("repaymentId");

-- AddForeignKey
ALTER TABLE "finances_share" ADD CONSTRAINT "finances_share_userId_fkey" FOREIGN KEY ("userId") REFERENCES "account_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finances_share_rule" ADD CONSTRAINT "finances_share_rule_shareId_fkey" FOREIGN KEY ("shareId") REFERENCES "finances_share"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finances_share_rule" ADD CONSTRAINT "finances_share_rule_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "finances_category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finances_share_repayment" ADD CONSTRAINT "finances_share_repayment_shareId_fkey" FOREIGN KEY ("shareId") REFERENCES "finances_share"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finances_share_settlement" ADD CONSTRAINT "finances_share_settlement_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "finances_transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finances_share_settlement" ADD CONSTRAINT "finances_share_settlement_repaymentId_fkey" FOREIGN KEY ("repaymentId") REFERENCES "finances_share_repayment"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Business rules Prisma cannot express (hand-written CHECK constraints).
ALTER TABLE "finances_share_rule" ADD CONSTRAINT "finances_share_rule_target_check" CHECK (("categoryId" IS NULL) <> ("labelKey" IS NULL));
ALTER TABLE "finances_share_repayment" ADD CONSTRAINT "finances_share_repayment_amount_check" CHECK ("amountCents" > 0 AND "dueCents" >= 0);
