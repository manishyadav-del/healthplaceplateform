-- CreateTable
CREATE TABLE "SleepGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "targetMinutes" INTEGER NOT NULL DEFAULT 480,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SleepGoal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SleepGoal_userId_key" ON "SleepGoal"("userId");

-- CreateIndex
CREATE INDEX "SleepGoal_userId_idx" ON "SleepGoal"("userId");

-- CreateIndex
CREATE INDEX "SleepRecord_userId_bedtime_idx" ON "SleepRecord"("userId", "bedtime");

-- AddForeignKey
ALTER TABLE "SleepGoal" ADD CONSTRAINT "SleepGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
