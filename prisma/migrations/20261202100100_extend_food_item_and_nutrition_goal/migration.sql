-- AlterTable
ALTER TABLE "FoodItem" ADD COLUMN     "description" TEXT,
ADD COLUMN     "referenceQuantity" DOUBLE PRECISION NOT NULL DEFAULT 100,
ADD COLUMN     "referenceUnit" TEXT NOT NULL DEFAULT 'serving',
ADD COLUMN     "servingWeightGrams" DOUBLE PRECISION,
ADD COLUMN     "source" TEXT;

-- AlterTable
ALTER TABLE "NutritionGoal" ADD COLUMN     "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "FoodItem_category_idx" ON "FoodItem"("category");
