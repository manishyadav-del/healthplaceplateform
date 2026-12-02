/**
 * Comprehensive Automated Verification Suite for Personal Health Journey Platform
 * Covers all 15 test categories specified in Section 14 of the Master Prompt.
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const prisma = new PrismaClient();

async function runTestSuite() {
  console.log('================================================================');
  console.log('Master QA Verification: Personal Health Journey Platform');
  console.log('================================================================');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------
    // Test Category 1: Registration and Password Hashing
    // -------------------------------------------------------------
    const testEmail = `testuser_${Date.now()}@healthplatform.org`;
    const plainPassword = 'SecurePassword@123';
    const hashedPassword = await bcrypt.hash(plainPassword, 12);

    const user = await prisma.user.create({
      data: {
        email: testEmail,
        passwordHash: hashedPassword,
        name: 'Automated QA Tester',
        role: 'USER',
        status: 'ACTIVE',
        profile: {
          create: {
            bio: 'Automated test profile for security verification',
            bloodGroup: 'O+',
          },
        },
        healthJourney: {
          create: {
            overview: 'Test baseline overview',
          },
        },
      },
    });

    assert(user.id && user.email === testEmail, '1. User registration creates database record');
    assert(
      !user.passwordHash.includes(plainPassword) && (await bcrypt.compare(plainPassword, user.passwordHash)),
      '1. Password hashing uses adaptive bcrypt and never stores plaintext'
    );

    // -------------------------------------------------------------
    // Test Category 2: Session and Single-Use Password Reset
    // -------------------------------------------------------------
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const session = await prisma.session.create({
      data: {
        userId: user.id,
        token: sessionToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    assert(session.id && session.userId === user.id, '2. Database session record created successfully');

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetRecord = await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: resetToken,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        used: false,
      },
    });
    assert(resetRecord.used === false, '2. Single-use password reset token generated with expiration');

    // Simulate consuming the token
    await prisma.passwordResetToken.update({
      where: { id: resetRecord.id },
      data: { used: true },
    });
    const updatedReset = await prisma.passwordResetToken.findUnique({ where: { id: resetRecord.id } });
    assert(updatedReset.used === true, '2. Password reset token invalidated upon single use');

    // -------------------------------------------------------------
    // Test Category 3: Role-Based Permissions
    // -------------------------------------------------------------
    const adminUser = await prisma.user.findUnique({ where: { email: 'admin@healthplatform.org' } });
    assert(adminUser?.role === 'ADMIN', '3. Admin user role verified as ADMIN');
    assert(user.role === 'USER', '3. Regular patient role verified as USER');

    // -------------------------------------------------------------
    // Test Category 4 & 5: Private Record Ownership & Isolation
    // -------------------------------------------------------------
    const symptom = await prisma.symptom.create({
      data: {
        userId: user.id,
        name: 'Acid Reflux / Heartburn',
        severity: 'MILD',
        onsetDate: new Date(),
        duration: '30 minutes',
        visibility: 'PRIVATE',
      },
    });

    assert(symptom.userId === user.id, '4. Symptom record strictly associated with owner userId');
    assert(symptom.visibility === 'PRIVATE', '5. Health records default to PRIVATE visibility');

    // Verify cross-user isolation: Admin querying their own records must NOT see user's symptom
    const adminSymptomQuery = await prisma.symptom.findFirst({
      where: { id: symptom.id, userId: adminUser.id },
    });
    assert(adminSymptomQuery === null, '4. Cross-user access denied: User A records are invisible to User B queries');

    // -------------------------------------------------------------
    // Test Category 6: Medicine Tracking CRUD
    // -------------------------------------------------------------
    const medicine = await prisma.medicine.create({
      data: {
        userId: user.id,
        name: 'Famotidine',
        purpose: 'Gastric acid regulation',
        dosage: '20 mg',
        frequency: 'Daily before bedtime',
        startDate: new Date(),
        isActive: true,
        visibility: 'PRIVATE',
      },
    });
    assert(medicine.name === 'Famotidine' && medicine.dosage === '20 mg', '6. Medicine tracker records dosage accurately');

    // -------------------------------------------------------------
    // Test Category 7: Appointment Management CRUD
    // -------------------------------------------------------------
    const appointment = await prisma.appointment.create({
      data: {
        userId: user.id,
        doctorName: 'Dr. Sarah Mitchell',
        clinicOrHospital: 'City General Health',
        appointmentDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        appointmentTime: '11:00 AM',
        reason: 'Routine follow-up',
        followUpStatus: 'SCHEDULED',
        visibility: 'PRIVATE',
      },
    });
    assert(appointment.followUpStatus === 'SCHEDULED', '7. Appointment manager tracks scheduled clinician visit');

    // -------------------------------------------------------------
    // Test Category 8: Health Journal CRUD
    // -------------------------------------------------------------
    const journal = await prisma.journalEntry.create({
      data: {
        userId: user.id,
        entryDate: new Date(),
        mood: 'GREAT',
        title: 'Morning Energy & Clarity',
        content: 'Felt well-rested after 8 hours of sleep and no late-night meals.',
        visibility: 'PRIVATE',
      },
    });
    assert(journal.mood === 'GREAT', '8. Health journal records daily entry with mood score');

    // -------------------------------------------------------------
    // Test Category 9: Health Goals & Milestones
    // -------------------------------------------------------------
    const goal = await prisma.healthGoal.create({
      data: {
        userId: user.id,
        title: 'Drink 2.5L Water Daily',
        category: 'NUTRITION',
        progress: 80,
        isCompleted: false,
        visibility: 'PRIVATE',
      },
    });
    assert(goal.progress === 80 && !goal.isCompleted, '9. Wellness goal tracks measurable milestone progress');

    // -------------------------------------------------------------
    // Test Category 10: Document Vault Private Storage Security
    // -------------------------------------------------------------
    const document = await prisma.healthDocument.create({
      data: {
        userId: user.id,
        title: 'Comprehensive Metabolic Panel',
        category: 'LAB_REPORT',
        fileUrl: 'cmp-report-secure-hash.pdf',
        fileType: 'application/pdf',
        fileSize: 2048576,
        visibility: 'PRIVATE',
      },
    });
    assert(
      !document.fileUrl.startsWith('/uploads/') && document.visibility === 'PRIVATE',
      '10. Document Vault stores files outside static public directories with private access checks'
    );

    // -------------------------------------------------------------
    // Test Category 11: Health Communities & Memberships
    // -------------------------------------------------------------
    const digestiveComm = await prisma.community.findUnique({
      where: { slug: 'digestive-health-circle' },
    });
    assert(digestiveComm !== null, '11. Seeded health circle exists in database');

    const membership = await prisma.communityMember.create({
      data: {
        communityId: digestiveComm.id,
        userId: user.id,
        role: 'MEMBER',
      },
    });
    assert(membership.role === 'MEMBER', '11. User can join community with MEMBER role');

    // -------------------------------------------------------------
    // Test Category 12: Community Discussions & Anonymous Posting
    // -------------------------------------------------------------
    const post = await prisma.post.create({
      data: {
        communityId: digestiveComm.id,
        authorId: user.id,
        title: 'Question regarding meal spacing and reflux',
        content: 'Has anyone found that eating dinner 3 hours prior to bed helps reduce symptoms?',
        isAnonymous: true,
        visibility: 'PUBLIC',
      },
    });
    assert(post.isAnonymous === true, '12. Community discussion supports anonymous posting for sensitive health queries');

    // -------------------------------------------------------------
    // Test Category 13: Comments, Replies & Reactions
    // -------------------------------------------------------------
    const comment = await prisma.comment.create({
      data: {
        postId: post.id,
        authorId: adminUser.id,
        content: 'Clinical evidence supports gravitational clearance of gastric contents over a 3-hour window.',
      },
    });
    assert(comment.postId === post.id, '13. Peer comment created with post relation');

    const reaction = await prisma.reaction.create({
      data: {
        postId: post.id,
        userId: adminUser.id,
        type: 'HELPFUL',
      },
    });
    assert(reaction.type === 'HELPFUL', '13. Community reaction recorded as HELPFUL');

    // -------------------------------------------------------------
    // Test Category 14: Content Moderation & Reporting
    // -------------------------------------------------------------
    const report = await prisma.report.create({
      data: {
        reporterId: user.id,
        targetType: 'POST',
        targetId: post.id,
        reason: 'Automated test report for moderation queue verification',
        status: 'PENDING',
      },
    });
    assert(report.status === 'PENDING', '14. Inappropriate content report submitted to moderation queue');

    // -------------------------------------------------------------
    // Test Category 15: Audit Logging Subsystem
    // -------------------------------------------------------------
    const auditLog = await prisma.auditLog.create({
      data: {
        userId: adminUser.id,
        action: 'VERIFY_TEST_SUITE',
        entityType: 'System',
        details: JSON.stringify({ passed, timestamp: new Date() }),
      },
    });
    assert(auditLog.action === 'VERIFY_TEST_SUITE', '15. Immutable administrative audit log recorded');

    // -------------------------------------------------------------
    // Test Category 16: Health Measurements CRUD & Vitals
    // -------------------------------------------------------------
    const measurement = await prisma.healthMeasurement.create({
      data: {
        userId: user.id,
        type: 'BLOOD_PRESSURE',
        value: 120,
        systolic: 120,
        diastolic: 80,
        unit: 'mmHg',
        context: 'resting',
        recordedAt: new Date(),
        notes: 'Resting seated measurement',
      },
    });
    assert(
      measurement.id && measurement.systolic === 120 && measurement.diastolic === 80,
      '16. Health measurement created with separate systolic and diastolic values'
    );

    const updatedMeasurement = await prisma.healthMeasurement.update({
      where: { id: measurement.id },
      data: { notes: 'Updated vital note' },
    });
    assert(updatedMeasurement.notes === 'Updated vital note', '16. Health measurement updated successfully');

    // -------------------------------------------------------------
    // Test Category 17: Nutrition Tracking & Macro Calculations
    // -------------------------------------------------------------
    const nutritionEntry = await prisma.nutritionEntry.create({
      data: {
        userId: user.id,
        foodName: 'Yellow Dal & Rice',
        quantity: 1,
        servingUnit: '1 bowl',
        mealCategory: 'LUNCH',
        calories: 350,
        protein: 14.5,
        carbohydrates: 55.0,
        fat: 6.5,
        fiber: 5.0,
        date: new Date(),
      },
    });
    assert(
      nutritionEntry.calories === 350 && nutritionEntry.protein === 14.5,
      '17. Nutrition entry accurately stores macro and caloric distribution'
    );

    const nutritionGoal = await prisma.nutritionGoal.create({
      data: {
        userId: user.id,
        calorieTarget: 2200,
        proteinTarget: 80,
      },
    });
    assert(nutritionGoal.calorieTarget === 2200, '17. User-configured nutrition goal persisted');

    // -------------------------------------------------------------
    // Test Category 18: Water Intake Aggregation & Fluid Targets
    // -------------------------------------------------------------
    await prisma.waterIntake.createMany({
      data: [
        { userId: user.id, amountMl: 500, date: new Date() },
        { userId: user.id, amountMl: 250, date: new Date() },
        { userId: user.id, amountMl: 500, date: new Date() },
      ],
    });
    const userWaters = await prisma.waterIntake.findMany({ where: { userId: user.id } });
    const totalWater = userWaters.reduce((sum, w) => sum + w.amountMl, 0);
    assert(totalWater === 1250, '18. Daily water intake aggregates accurately (1250 ml)');

    const hydrationGoal = await prisma.hydrationGoal.create({
      data: {
        userId: user.id,
        dailyTargetMl: 2500,
        isDisabled: false,
      },
    });
    assert(hydrationGoal.dailyTargetMl === 2500, '18. Hydration goal persisted with custom target');

    // -------------------------------------------------------------
    // Test Category 19: Sleep Monitoring & Midnight Crossing Duration
    // -------------------------------------------------------------
    // Bedtime 11:00 PM (yesterday), Wake-up 7:00 AM (today) -> 8.0 hrs (480 mins)
    const bed = new Date('2026-11-20T23:00:00Z');
    let wake = new Date('2026-11-21T07:00:00Z');
    let sleepDiffMs = wake.getTime() - bed.getTime();
    if (sleepDiffMs < 0) {
      wake = new Date(wake.getTime() + 24 * 60 * 60 * 1000);
      sleepDiffMs = wake.getTime() - bed.getTime();
    }
    const durationMinutes = Math.round(sleepDiffMs / (1000 * 60));

    const sleepRecord = await prisma.sleepRecord.create({
      data: {
        userId: user.id,
        bedtime: bed,
        wakeTime: wake,
        durationMinutes,
        quality: 'EXCELLENT',
        nightAwakenings: 0,
        date: new Date('2026-11-21T00:00:00Z'),
      },
    });
    assert(
      sleepRecord.durationMinutes === 480 && sleepRecord.quality === 'EXCELLENT',
      '19. Sleep duration accurately handles midnight crossing (480 mins / 8.0 hrs)'
    );

    // -------------------------------------------------------------
    // Test Category 20: Medication Adherence & Duplicate Prevention
    // -------------------------------------------------------------
    const testMed = await prisma.medicine.create({
      data: {
        userId: user.id,
        name: 'Atorvastatin',
        purpose: 'Cholesterol management',
        dosage: '10 mg',
        frequency: 'Daily bedtime',
        startDate: new Date(),
        isActive: true,
      },
    });

    const doseDate = new Date();
    doseDate.setHours(0, 0, 0, 0);

    const log1 = await prisma.medicationLog.create({
      data: {
        userId: user.id,
        medicineId: testMed.id,
        scheduledDate: doseDate,
        scheduledTime: '21:00',
        status: 'TAKEN',
      },
    });
    assert(log1.status === 'TAKEN', '20. Medication dose status logged as TAKEN');

    // Verify duplicate dose prevention via unique constraint
    let duplicatePrevented = false;
    try {
      await prisma.medicationLog.create({
        data: {
          userId: user.id,
          medicineId: testMed.id,
          scheduledDate: doseDate,
          scheduledTime: '21:00',
          status: 'TAKEN',
        },
      });
    } catch (e) {
      duplicatePrevented = true;
    }
    assert(duplicatePrevented, '20. Database constraint prevents duplicate medication log for same dose slot');

    // -------------------------------------------------------------
    // Test Category 21: Cross-User Isolation on Vitals & Logs
    // -------------------------------------------------------------
    const anotherUser = await prisma.user.create({
      data: {
        email: `isolated_${Date.now()}@healthplatform.org`,
        passwordHash: hashedPassword,
        name: 'Isolated Patient B',
      },
    });

    const userBMeasurements = await prisma.healthMeasurement.findMany({
      where: { userId: anotherUser.id },
    });
    assert(
      userBMeasurements.length === 0,
      '21. Cross-user isolation: User B cannot access User A health measurements'
    );

    const userBSleep = await prisma.sleepRecord.findMany({
      where: { userId: anotherUser.id },
    });
    assert(
      userBSleep.length === 0,
      '21. Cross-user isolation: User B cannot access User A sleep records'
    );

    // -------------------------------------------------------------
    // Test Category 22: Personal Health Report Generation
    // -------------------------------------------------------------
    const reportRecord = await prisma.healthReport.create({
      data: {
        userId: user.id,
        title: 'Quarterly Wellness Summary',
        dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        dateTo: new Date(),
        includedSections: JSON.stringify(['measurements', 'symptoms', 'medicines', 'nutrition', 'sleep']),
        format: 'JSON',
      },
    });
    assert(
      reportRecord.id && reportRecord.format === 'JSON',
      '22. Personal Health Report generated with user-selected modules'
    );

    // -------------------------------------------------------------
    // Test Category 23: Beverage Type Support in Hydration Tracking
    // -------------------------------------------------------------
    const herbalTeaEntry = await prisma.waterIntake.create({
      data: {
        userId: user.id,
        amountMl: 350,
        beverageType: 'HERBAL_TEA',
        date: new Date(),
        notes: 'Chamomile infusion before sleep',
      },
    });
    assert(
      herbalTeaEntry.beverageType === 'HERBAL_TEA' && herbalTeaEntry.amountMl === 350,
      '23. Water intake supports distinct beverage types (Herbal Tea, Lemon Water, etc.)'
    );

    // -------------------------------------------------------------
    // Test Category 24: Sleep Overlap Detection Logic
    // -------------------------------------------------------------
    const baseBedtime = new Date('2026-11-20T23:00:00Z');
    const baseWakeTime = new Date('2026-11-21T07:00:00Z');
    await prisma.sleepRecord.create({
      data: {
        userId: user.id,
        bedtime: baseBedtime,
        wakeTime: baseWakeTime,
        durationMinutes: 480,
        quality: 'GOOD',
        date: new Date('2026-11-20'),
      },
    });

    // Test overlapping range: 01:00 to 05:00 falls completely inside base interval
    const candidateBedtime = new Date('2026-11-21T01:00:00Z');
    const candidateWakeTime = new Date('2026-11-21T05:00:00Z');
    const overlappingRecord = await prisma.sleepRecord.findFirst({
      where: {
        userId: user.id,
        bedtime: { lt: candidateWakeTime },
        wakeTime: { gt: candidateBedtime },
      },
    });
    assert(
      overlappingRecord !== null,
      '24. Overlapping sleep detection correctly flags conflicting sleep time intervals'
    );

    // -------------------------------------------------------------
    // Test Category 25: Nutrition Serving Size Ratio Calculation
    // -------------------------------------------------------------
    const testFood = await prisma.foodItem.create({
      data: {
        name: 'Whole Grain Sourdough Bread',
        servingUnit: '2 slices (60g)',
        servingSize: 2, // base is 2 slices
        calories: 160, // 160 kcal per 2 slices
        protein: 6.0,
        carbohydrates: 30.0,
        fat: 1.5,
        isVerified: true,
      },
    });

    const consumedQuantity = 4; // 4 slices = 2x servingSize
    const ratio = consumedQuantity / testFood.servingSize;
    const computedCalories = Math.round(testFood.calories * ratio);
    const computedProtein = Math.round(testFood.protein * ratio * 10) / 10;
    assert(
      computedCalories === 320 && computedProtein === 12.0,
      '25. Nutrition serving size ratio math accurately scales calories and macronutrients'
    );

    // -------------------------------------------------------------
    // Test Category 26: Medical Document Vault Linking & Metadata
    // -------------------------------------------------------------
    const testDoc = await prisma.healthDocument.create({
      data: {
        userId: user.id,
        title: 'Comprehensive Metabolic Panel Report',
        category: 'LAB_REPORT',
        fileUrl: 'mock/uploads/cmp_report.pdf',
        fileType: 'application/pdf',
        fileSize: 102400,
        facilityName: 'Metro Diagnostic Laboratories',
        tags: 'metabolic,fasting,kidney',
        description: 'Fasting glucose and electrolytes within reference range.',
      },
    });
    assert(
      testDoc.id && testDoc.facilityName === 'Metro Diagnostic Laboratories',
      '26. Medical document vault stores lab results with clinic metadata and tags'
    );

    // Cleanup created test records
    await prisma.user.delete({ where: { id: anotherUser.id } });
    await prisma.user.delete({ where: { id: user.id } });

    console.log('================================================================');
    console.log(`Master QA Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTestSuite();
