-- AlterTable
ALTER TABLE "HydrationGoal" ADD COLUMN     "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "WaterIntake_userId_beverageType_date_idx" ON "WaterIntake"("userId", "beverageType", "date");
