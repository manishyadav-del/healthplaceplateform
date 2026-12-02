-- AlterTable
ALTER TABLE "HealthMeasurement" ADD COLUMN     "secondaryValue" DOUBLE PRECISION;

-- CreateIndex
CREATE INDEX "HealthMeasurement_userId_type_recordedAt_idx" ON "HealthMeasurement"("userId", "type", "recordedAt");
