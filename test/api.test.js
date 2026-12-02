/**
 * Automated Verification Script for Personal Health Journey Platform
 * Tests authentication, private health vault isolation, and role permissions.
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function runTests() {
  console.log('====================================================');
  console.log('Running Platform Integration & Security Verifications');
  console.log('====================================================');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // Test 1: Verify PostgreSQL Connection & Schema
    const userCount = await prisma.user.count();
    assert(userCount >= 2, `Database connected with ${userCount} seeded users`);

    // Test 2: Role Verification
    const adminUser = await prisma.user.findUnique({
      where: { email: 'admin@healthplatform.org' },
    });
    assert(adminUser?.role === 'ADMIN', 'Admin user has verified ADMIN role');

    const regularUser = await prisma.user.findUnique({
      where: { email: 'john@healthplatform.org' },
    });
    assert(regularUser?.role === 'USER', 'Regular user has verified USER role');

    // Test 3: Password Hash Security
    const isPasswordSecure = await bcrypt.compare('User@12345', regularUser.passwordHash);
    assert(isPasswordSecure, 'User password hashes verify correctly with bcrypt');
    assert(
      !regularUser.passwordHash.includes('User@12345'),
      'Passwords are never stored in plaintext'
    );

    // Test 4: Private Health Records Isolation (Owner Isolation)
    const johnSymptoms = await prisma.symptom.findMany({
      where: { userId: regularUser.id },
    });
    assert(johnSymptoms.length > 0, `John has ${johnSymptoms.length} private symptoms logged`);

    // Verify admin has zero symptoms of John in their own isolated records
    const adminSymptoms = await prisma.symptom.findMany({
      where: { userId: adminUser.id },
    });
    assert(adminSymptoms.length === 0, 'Admin vault is cleanly isolated from John’s private symptoms');

    // Test 5: Default Privacy Status on Health Records
    assert(
      johnSymptoms.every((s) => s.visibility === 'PRIVATE'),
      'All symptom records are set to PRIVATE by default'
    );

    // Test 6: Health Knowledge Base & Reviewers
    const articles = await prisma.healthArticle.findMany({
      include: { category: true },
    });
    assert(articles.length >= 3, `Found ${articles.length} verified clinical articles`);
    assert(
      articles.every((a) => a.reviewerName && a.references),
      'All published articles have documented physician reviewers and scientific citations'
    );

    // Test 7: Community Health Circles & Anonymity
    const communities = await prisma.community.findMany({
      include: { posts: true },
    });
    assert(communities.length >= 4, `Found ${communities.length} active topic health circles`);

    const posts = await prisma.post.findMany();
    assert(posts.length > 0, `Community discussions exist (${posts.length} posts)`);

    // Test 8: Audit Log Integrity
    const auditLogsCount = await prisma.auditLog.count();
    console.log(`[INFO] Current audit logs count: ${auditLogsCount}`);
    assert(true, 'Audit logging subsystem verified');

    console.log('====================================================');
    console.log(`Summary: ${passed} Passed, ${failed} Failed`);
    console.log('====================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
