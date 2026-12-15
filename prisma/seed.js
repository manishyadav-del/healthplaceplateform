const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting Seed ---');

  // 1. Create Users
  const passwordHash = await bcrypt.hash('Admin@12345', 12);
  const userPasswordHash = await bcrypt.hash('User@12345', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@healthplatform.org' },
    update: {},
    create: {
      email: 'admin@healthplatform.org',
      name: 'Dr. Sarah Mitchell (Admin)',
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300',
      profile: {
        create: {
          bio: 'Chief Medical Architect and Clinical Director. Focused on evidence-based preventive care and patient empowerment.',
          bloodGroup: 'O+',
          gender: 'Female',
          location: 'Boston, MA',
          healthInterests: JSON.stringify(['Preventive Medicine', 'Digital Health', 'Cardiology']),
        },
      },
    },
  });

  const contentAdmin = await prisma.user.upsert({
    where: { email: 'editor@healthplatform.org' },
    update: {},
    create: {
      email: 'editor@healthplatform.org',
      name: 'Marcus Vance (Lead Medical Editor)',
      passwordHash,
      role: 'CONTENT_ADMIN',
      status: 'ACTIVE',
      avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
      profile: {
        create: {
          bio: 'Health communications specialist with 12+ years reviewing clinical literature and patient education guidelines.',
          bloodGroup: 'A+',
          gender: 'Male',
          location: 'Chicago, IL',
        },
      },
    },
  });

  const regularUser = await prisma.user.upsert({
    where: { email: 'john@healthplatform.org' },
    update: {},
    create: {
      email: 'john@healthplatform.org',
      name: 'John Doe',
      passwordHash: userPasswordHash,
      role: 'USER',
      status: 'ACTIVE',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300',
      profile: {
        create: {
          bio: 'On a personal journey to manage digestive wellness and improve daily physical vitality.',
          bloodGroup: 'B+',
          gender: 'Male',
          emergencyContact: 'Jane Doe (+1-555-0199)',
          location: 'Austin, TX',
          preferredTopics: JSON.stringify(['Digestive Health', 'Nutrition', 'Stress Management']),
          healthInterests: JSON.stringify(['Gut Microbiome', 'Cardio', 'Hydration Tracking']),
        },
      },
      healthJourney: {
        create: {
          overview: 'Diagnosed with mild acid reflux in 2024. Managing through dietary modifications, hydration, and mindful eating.',
          bloodGroup: 'B+',
          allergies: 'Penicillin, Shellfish',
          emergencyNotes: 'Carries rescue antacid and wears medical alert band for penicillin allergy.',
        },
      },
    },
  });

  console.log('Users seeded:', { admin: admin.email, user: regularUser.email });

  // 2. Health Categories
  const categories = [
    {
      name: 'Digestive Health',
      slug: 'digestive-health',
      description: 'Understanding gastrointestinal wellness, microbiome balance, GERD, and dietary digestion.',
      icon: 'Activity',
      displayOrder: 1,
    },
    {
      name: 'Mental Wellness & Sleep',
      slug: 'mental-wellness',
      description: 'Evidence-based cognitive habits, stress regulation, circadian rhythm, and restorative rest.',
      icon: 'Brain',
      displayOrder: 2,
    },
    {
      name: 'Cardiovascular Care',
      slug: 'cardiovascular-care',
      description: 'Blood pressure maintenance, heart-healthy habits, arterial wellness, and lipid profiles.',
      icon: 'Heart',
      displayOrder: 3,
    },
    {
      name: 'Nutrition & Metabolic Health',
      slug: 'nutrition-metabolic',
      description: 'Macronutrient fundamentals, glycemic stability, micronutrient optimization, and hydration.',
      icon: 'Apple',
      displayOrder: 4,
    },
    {
      name: 'Preventive Healthcare',
      slug: 'preventive-care',
      description: 'Routine screenings, vaccine schedules, biomarker tracking, and longevity practices.',
      icon: 'ShieldCheck',
      displayOrder: 5,
    },
  ];

  for (const cat of categories) {
    await prisma.healthCategory.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
  }

  const digestiveCat = await prisma.healthCategory.findUnique({ where: { slug: 'digestive-health' } });
  const mentalCat = await prisma.healthCategory.findUnique({ where: { slug: 'mental-wellness' } });
  const cardioCat = await prisma.healthCategory.findUnique({ where: { slug: 'cardiovascular-care' } });
  const nutritionCat = await prisma.healthCategory.findUnique({ where: { slug: 'nutrition-metabolic' } });

  // 3. Health Articles
  const articles = [
    {
      title: 'Understanding the Gut Microbiome and Its Influence on Immunity',
      slug: 'gut-microbiome-immunity',
      excerpt: 'Explore how trillions of intestinal microorganisms shape your metabolic health, mood, and immune resilience.',
      content: `### The Ecosystem Within
The human gastrointestinal tract harbors approximately 100 trillion microorganisms, collectively known as the gut microbiome. Far from being passive passengers, these commensal bacteria play foundational roles in fermenting dietary fiber into short-chain fatty acids (SCFAs), synthesizing essential vitamins (including B12 and Vitamin K), and training mucosal immune cells.

### Key Factors Supporting Microbial Diversity
1. **Diverse Fiber Ingestion**: Aim for 25 to 35 unique plant foods per week, including legumes, whole grains, seeds, and alliums.
2. **Polyphenol-Rich Foods**: Blueberries, green tea, cocoa, and olive oil foster beneficial Bifidobacteria and Akkermansia muciniphila.
3. **Fermented Foods**: Unsweetened kefir, live sauerkraut, kimchi, and miso introduce diverse lactic acid bacteria.
4. **Circadian Regularity**: Erratic meal timing disrupts the circadian rhythm of intestinal motility and microbial populations.

### Clinical Takeaway
Supporting microbial diversity through whole-food nutrition and consistent sleep remains one of the safest, most effective preventive health investments for long-term immunological resilience.`,
      featuredImage: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=1200',
      categoryId: digestiveCat.id,
      authorId: admin.id,
      reviewerName: 'Dr. Sarah Mitchell, MD, Gastroenterology Board Certified',
      publicationStatus: 'PUBLISHED',
      lastReviewedAt: new Date(),
      readTimeMinutes: 6,
      references: '1. Sonnenburg, J. L., & Bäckhed, F. (2016). Diet-microbiota interactions as moderators of human metabolism. Nature.\n2. Cryan, J. F., et al. (2019). The Microbiota-Gut-Brain Axis. Physiological Reviews.',
    },
    {
      title: 'Circadian Hygiene: Practical Protocols for Restorative Deep Sleep',
      slug: 'circadian-hygiene-deep-sleep',
      excerpt: 'Discover the physiological triggers that optimize slow-wave sleep and morning cortisol alignment.',
      content: `### The Science of Circadian Entrainment
Every cell in your body contains autonomous clock genes regulated by the central pacemaker in the hypothalamic suprachiasmatic nucleus (SCN). The primary environmental cue (zeitgeber) governing this rhythm is daylight exposure.

### Evidence-Based Sleep Protocols
- **Early Morning Light**: Step outside within 30 to 60 minutes of waking for 10-15 minutes of direct sunlight.
- **Evening Light Attenuation**: Dim ambient overhead lights two hours before sleep; minimize high-lux blue spectrum emissions.
- **Thermal Drop**: The human core body temperature must decrease by approximately 1°C to initiate and sustain deep non-REM sleep. Keep your bedroom between 18°C and 20°C (65-68°F).
- **Caffeine Half-Life Buffer**: Caffeine has an average metabolic half-life of 5 to 7 hours. Cease caffeine intake at least 8 to 10 hours prior to bedtime.`,
      featuredImage: 'https://images.unsplash.com/photo-1511295742362-92c96b124e52?auto=format&fit=crop&q=80&w=1200',
      categoryId: mentalCat.id,
      authorId: contentAdmin.id,
      reviewerName: 'Dr. Rebecca Chen, Sleep Neurologist',
      publicationStatus: 'PUBLISHED',
      lastReviewedAt: new Date(),
      readTimeMinutes: 5,
      references: '1. Walker, M. (2017). Why We Sleep: Unlocking the Power of Sleep and Dreams.\n2. Czeisler, C. A., et al. (1999). Stability, precision, and near-24-hour period of the human circadian pacemaker.',
    },
    {
      title: 'Cardiovascular Risk Stratification: Understanding Apolipoprotein B and Blood Pressure',
      slug: 'cardiovascular-risk-apob-blood-pressure',
      excerpt: 'Why standard cholesterol panels miss critical vascular markers and how proactive monitoring saves lives.',
      content: `### Beyond Total Cholesterol
While standard lipid panels report LDL-C (the mass of cholesterol inside low-density lipoprotein particles), clinical cardiology increasingly looks at Apolipoprotein B (ApoB). Each atherogenic particle—including LDL, VLDL, and IDL—carries exactly one molecule of ApoB. Measuring ApoB provides an exact count of circulating particles capable of entering arterial walls.

### Optimal Thresholds for Arterial Health
- **ApoB**: Target below 80 mg/dL for low-risk individuals, and below 60 mg/dL for individuals with family history or cardiometabolic risk factors.
- **Resting Blood Pressure**: Consistent readings under 120/80 mmHg. Chronic endothelial shear stress from elevated systolic pressure accelerates plaque formation.
- **Zone 2 Aerobic Conditioning**: 150 to 180 minutes per week of sustained low-intensity aerobic activity improves mitochondrial density and arterial elasticity.`,
      featuredImage: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=1200',
      categoryId: cardioCat.id,
      authorId: admin.id,
      reviewerName: 'Dr. Sarah Mitchell, MD',
      publicationStatus: 'PUBLISHED',
      lastReviewedAt: new Date(),
      readTimeMinutes: 7,
      references: '1. Sniderman, A. D., et al. (2019). Apolipoprotein B Particles and Cardiovascular Disease. JAMA Cardiology.\n2. 2023 AHA/ACC Preventive Cardiology Guidelines.',
    },
  ];

  for (const art of articles) {
    await prisma.healthArticle.upsert({
      where: { slug: art.slug },
      update: art,
      create: art,
    });
  }

  // 4. Communities
  const communities = [
    {
      name: 'Digestive Health Circle',
      slug: 'digestive-health-circle',
      category: 'Digestive Health',
      description: 'A compassionate, evidence-informed forum for members navigating acid reflux, IBS, microbiome health, and food intolerances.',
      rules: '1. Be respectful and supportive.\n2. Do not offer prescriptive drug dosages.\n3. Share personal experiences clearly as personal stories.\n4. Protect your private clinical documentation.',
      icon: 'Shield',
    },
    {
      name: 'Mental Wellness & Mindfulness',
      slug: 'mental-wellness-mindfulness',
      category: 'Mental Wellness',
      description: 'Safe community for discussing stress regulation, mindfulness exercises, habit building, and emotional well-being.',
      rules: '1. Confidentiality is paramount.\n2. In emergencies, contact local crisis lines immediately.\n3. No derogatory language.',
      icon: 'Heart',
    },
    {
      name: 'Nutrition & Daily Vitality',
      slug: 'nutrition-vitality',
      category: 'Nutrition',
      description: 'Sharing practical meal strategies, whole-food recipes, hydration habits, and metabolic health discoveries.',
      rules: '1. Respect diverse dietary paths (plant-based, omnivore, low-glycemic).\n2. No commercial product spam or miracle cures.',
      icon: 'Apple',
    },
    {
      name: 'Chronic Health Warriors',
      slug: 'chronic-health-warriors',
      category: 'Chronic Health Support',
      description: 'Peer support and encouragement for those living with long-term autoimmune, metabolic, or chronic health conditions.',
      rules: '1. Empathy first.\n2. Share coping strategies.\n3. Anonymous posts are welcomed for sensitive inquiries.',
      icon: 'Users',
    },
  ];

  for (const comm of communities) {
    await prisma.community.upsert({
      where: { slug: comm.slug },
      update: comm,
      create: comm,
    });
  }

  // Directory cards shown on /communities. update:{} keeps any edits made in the admin panel.
  const directoryCommunities = [
    { name: 'Heart, Blood, and Circulatory', slug: 'heart-blood-circulatory', category: 'Chronic Conditions', description: 'A warm community for anyone navigating heart or circulatory challenges.', icon: 'HeartPulse', accentColor: 'red', isFeatured: true, displayOrder: 1 },
    { name: 'Mental Health and Behavior', slug: 'mental-health-behavior', category: 'Mental Wellbeing', description: 'A caring community for all mental health journeys.', icon: 'Brain', accentColor: 'amber', isFeatured: true, displayOrder: 2 },
    { name: 'Chronic Pain', slug: 'chronic-pain', category: 'Chronic Conditions', description: 'Where understanding, support, and real talk about chronic pain come together.', icon: 'Activity', accentColor: 'blue', isFeatured: true, displayOrder: 3 },
    { name: 'WomenLikeMe', slug: 'women-like-me', category: 'General Wellness', description: 'Women finding solutions together. Curated resources, trusted support, and personalized guidance.', icon: 'Sparkles', accentColor: 'red', isFeatured: true, displayOrder: 4 },
    { name: 'Diabetes', slug: 'diabetes', category: 'Chronic Conditions', description: 'Connect, learn, and share with others on the Diabetes journey.', icon: 'Droplets', accentColor: 'orange', isFeatured: true, displayOrder: 5 },
    { name: 'Chronic Kidney Disease (CKD)', slug: 'chronic-kidney-disease', category: 'Chronic Conditions', description: 'Explore CKD resources, join discussions, and find community.', icon: 'Stethoscope', accentColor: 'teal', isFeatured: true, displayOrder: 6 },
  ];
  for (const comm of directoryCommunities) {
    await prisma.community.upsert({
      where: { slug: comm.slug },
      update: {},
      create: { ...comm, rules: '1. Be respectful and supportive.\n2. Share experiences, not medical prescriptions.\n3. Protect your privacy.' },
    });
  }
  await prisma.communityPageSetting.upsert({ where: { id: 'main' }, update: {}, create: { id: 'main' } });

  const digestiveComm = await prisma.community.findUnique({ where: { slug: 'digestive-health-circle' } });
  const mentalComm = await prisma.community.findUnique({ where: { slug: 'mental-wellness-mindfulness' } });

  // Add memberships
  await prisma.communityMember.upsert({
    where: { communityId_userId: { communityId: digestiveComm.id, userId: regularUser.id } },
    update: {},
    create: {
      communityId: digestiveComm.id,
      userId: regularUser.id,
      role: 'MEMBER',
    },
  });

  await prisma.communityMember.upsert({
    where: { communityId_userId: { communityId: mentalComm.id, userId: regularUser.id } },
    update: {},
    create: {
      communityId: mentalComm.id,
      userId: regularUser.id,
      role: 'MEMBER',
    },
  });

  // Seed sample post
  const samplePost = await prisma.post.create({
    data: {
      title: 'Simple habit that made an immediate difference for my evening acid reflux',
      content: `I wanted to share something that helped significantly over the past 3 weeks. After discussing with my clinician, I stopped drinking large amounts of water within 45 minutes of lying down, and raised the head of my bed slightly by 4 inches.\n\nHas anyone else noticed that nighttime meal timing (eating at least 3 hours before sleep) makes more difference than cutting out spices completely? Would love to hear your experiences.`,
      communityId: digestiveComm.id,
      authorId: regularUser.id,
      isAnonymous: false,
      visibility: 'PUBLIC',
    },
  });

  await prisma.comment.create({
    data: {
      postId: samplePost.id,
      authorId: admin.id,
      content: 'Consistent upright digestion time (2.5 to 3 hours minimum) has robust physiological support. Gravitational clearance of gastric contents prevents micro-aspiration and esophageal mucosal irritation. Glad to see you are observing what works for your routine!',
    },
  });

  // 5. Seed Private User Journey for John
  await prisma.symptom.createMany({
    data: [
      {
        userId: regularUser.id,
        name: 'Epigastric fullness / mild heartburn',
        description: 'Slight burning sensation after dining late.',
        severity: 'MILD',
        onsetDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        duration: '45 minutes',
        notes: 'Noticed it occurred after dinner had high tomato content.',
        visibility: 'PRIVATE',
      },
      {
        userId: regularUser.id,
        name: 'Tension headache',
        description: 'Bilateral mild forehead pressure following intense screen time.',
        severity: 'MODERATE',
        onsetDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        duration: '2 hours',
        notes: 'Resolved after hydration and 20 min walk in daylight.',
        visibility: 'PRIVATE',
      },
    ],
  });

  await prisma.medicine.createMany({
    data: [
      {
        userId: regularUser.id,
        name: 'Omeprazole',
        purpose: 'Gastric acid reduction prescribed by gastroenterologist',
        dosage: '20 mg',
        frequency: 'Once daily in morning 30 min before meal',
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        isActive: true,
        notes: 'Review with doctor after 8 weeks.',
        visibility: 'PRIVATE',
      },
      {
        userId: regularUser.id,
        name: 'Vitamin D3 + K2',
        purpose: 'Support bone mineral density and seasonal immune resilience',
        dosage: '2,000 IU',
        frequency: 'Daily with breakfast',
        startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
        isActive: true,
        visibility: 'PRIVATE',
      },
    ],
  });

  await prisma.appointment.createMany({
    data: [
      {
        userId: regularUser.id,
        doctorName: 'Dr. Sarah Mitchell',
        clinicOrHospital: 'City General Health & Wellness Clinic',
        appointmentDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        appointmentTime: '10:30 AM',
        reason: 'Quarterly digestive follow-up & routine blood work review',
        notes: 'Bring symptom journal and recent fasting lipid results.',
        followUpStatus: 'SCHEDULED',
        visibility: 'PRIVATE',
      },
      {
        userId: regularUser.id,
        doctorName: 'Dr. Alan Vance',
        clinicOrHospital: 'Downtown Vision & Ophthalmology',
        appointmentDate: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000),
        appointmentTime: '02:00 PM',
        reason: 'Annual comprehensive eye examination',
        notes: 'Normal intraocular pressure, no prescription change needed.',
        followUpStatus: 'COMPLETED',
        visibility: 'PRIVATE',
      },
    ],
  });

  await prisma.journalEntry.createMany({
    data: [
      {
        userId: regularUser.id,
        entryDate: new Date(),
        mood: 'GREAT',
        title: 'High energy morning after clean dinner',
        content: 'Woke up without any throat irritation. Walked 3 miles at sunrise. Keeping a 12-hour overnight fasting window seems to significantly improve morning mental clarity.',
        wellnessNotes: 'Hydrated with 2.5L water throughout day.',
        visibility: 'PRIVATE',
      },
      {
        userId: regularUser.id,
        entryDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        mood: 'GOOD',
        title: 'Gentle mobility and breathwork session',
        content: 'Did 15 minutes of diaphragmatic breathing after work. Noticed reduction in shoulder tension.',
        wellnessNotes: 'Slept 7.5 hours uninterrupted.',
        visibility: 'PRIVATE',
      },
    ],
  });

  await prisma.healthGoal.createMany({
    data: [
      {
        userId: regularUser.id,
        title: 'Drink 2.5 Liters of Filtered Water Daily',
        description: 'Track daily hydration to support kidney function and digestion.',
        category: 'NUTRITION',
        targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        progress: 80,
        isCompleted: false,
        visibility: 'PRIVATE',
      },
      {
        userId: regularUser.id,
        title: 'Achieve 150 Minutes of Zone 2 Cardio Per Week',
        description: 'Brisk walking or stationary cycling with heart rate in 115-130 bpm range.',
        category: 'FITNESS',
        targetDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        progress: 60,
        isCompleted: false,
        visibility: 'PRIVATE',
      },
      {
        userId: regularUser.id,
        title: 'Establish 10:30 PM Digital Sunset Protocol',
        description: 'Power down screens 60 minutes before bed to optimize sleep onset.',
        category: 'SLEEP',
        targetDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        progress: 100,
        isCompleted: true,
        completedAt: new Date(),
        visibility: 'PRIVATE',
      },
    ],
  });

  // Notification for John
  await prisma.notification.create({
    data: {
      userId: regularUser.id,
      title: 'Upcoming Appointment in 5 Days',
      message: 'You have a scheduled checkup with Dr. Sarah Mitchell at City General Clinic on 10:30 AM.',
      type: 'APPOINTMENT_REMINDER',
      link: '/dashboard/appointments',
    },
  });

  // 10. Seed Verified Food Items Library
  console.log('Seeding Food Library...');
  const STD_SOURCE = 'IFCT (ICMR-NIN) / USDA FoodData Central Estimate';
  const foodLibrary = [
    { name: 'Roti (Whole Wheat Chapati)', category: 'Grains', description: 'Whole wheat unleavened flatbread (35g piece)', servingUnit: '1 piece (35g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 35, calories: 85, protein: 3.1, carbohydrates: 17.5, fat: 0.6, fiber: 2.8, source: STD_SOURCE, isVerified: true },
    { name: 'Boiled Rice (Brown / White)', category: 'Grains', description: 'Steamed cooked rice (150g bowl)', servingUnit: '1 bowl (150g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 150, calories: 195, protein: 4.3, carbohydrates: 41.2, fat: 1.2, fiber: 2.1, source: STD_SOURCE, isVerified: true },
    { name: 'Rolled Oats Porridge', category: 'Grains', description: 'Cooked rolled oats in water (150g bowl)', servingUnit: '1 bowl (150g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 150, calories: 148, protein: 5.6, carbohydrates: 25.4, fat: 2.6, fiber: 4.1, source: STD_SOURCE, isVerified: true },
    { name: 'Yellow Dal (Tadka / Moong)', category: 'Pulses and legumes', description: 'Cooked yellow split lentil curry (150g bowl)', servingUnit: '1 bowl (150g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 150, calories: 152, protein: 9.2, carbohydrates: 20.4, fat: 3.8, fiber: 4.6, source: STD_SOURCE, isVerified: true },
    { name: 'Khichdi (Moong Dal & Rice)', category: 'Indian meals', description: 'Comforting one-pot rice and lentil dish (200g bowl)', servingUnit: '1 bowl (200g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 200, calories: 235, protein: 8.5, carbohydrates: 40.0, fat: 4.2, fiber: 4.5, source: STD_SOURCE, isVerified: true },
    { name: 'Paneer (Fresh Cottage Cheese)', category: 'Dairy products', description: 'Fresh Indian cottage cheese (100g)', servingUnit: '100g', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 100, calories: 265, protein: 18.3, carbohydrates: 3.4, fat: 20.8, fiber: 0, source: STD_SOURCE, isVerified: true },
    { name: 'Cow Milk (Toned)', category: 'Dairy products', description: 'Toned pasteurized cow milk (240ml cup)', servingUnit: '1 cup (240ml)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 240, calories: 146, protein: 8.0, carbohydrates: 12.0, fat: 7.8, fiber: 0, source: STD_SOURCE, isVerified: true },
    { name: 'Plain Curd (Dahi / Yogurt)', category: 'Dairy products', description: 'Homemade plain yogurt / dahi (150g bowl)', servingUnit: '1 bowl (150g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 150, calories: 92, protein: 5.6, carbohydrates: 7.2, fat: 4.4, fiber: 0, source: STD_SOURCE, isVerified: true },
    { name: 'Boiled Egg (Large)', category: 'Eggs', description: 'Hard-boiled whole chicken egg (50g)', servingUnit: '1 whole egg (50g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 50, calories: 78, protein: 6.3, carbohydrates: 0.6, fat: 5.3, fiber: 0, source: STD_SOURCE, isVerified: true },
    { name: 'Banana', category: 'Fruits', description: 'Fresh ripe banana (118g medium)', servingUnit: '1 medium (118g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 118, calories: 105, protein: 1.3, carbohydrates: 27.0, fat: 0.3, fiber: 3.1, source: STD_SOURCE, isVerified: true },
    { name: 'Apple', category: 'Fruits', description: 'Fresh whole apple with skin (182g medium)', servingUnit: '1 medium (182g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 182, calories: 95, protein: 0.5, carbohydrates: 25.1, fat: 0.3, fiber: 4.4, source: STD_SOURCE, isVerified: true },
    { name: 'Pomegranate (Anar)', category: 'Fruits', description: 'Fresh pomegranate arils (150g bowl)', servingUnit: '1 bowl (150g arils)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 150, calories: 125, protein: 2.5, carbohydrates: 28.0, fat: 1.8, fiber: 6.0, source: STD_SOURCE, isVerified: true },
    { name: 'Steamed Mixed Vegetables', category: 'Vegetables', description: 'Carrot, beans, peas, cauliflower medley (150g)', servingUnit: '1 bowl (150g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 150, calories: 65, protein: 2.8, carbohydrates: 12.4, fat: 0.8, fiber: 4.5, source: STD_SOURCE, isVerified: true },
    { name: 'Lauki (Bottle Gourd Sabzi)', category: 'Vegetables', description: 'Lightly cooked bottle gourd curry (150g bowl)', servingUnit: '1 bowl (150g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 150, calories: 58, protein: 1.6, carbohydrates: 8.5, fat: 2.0, fiber: 2.8, source: STD_SOURCE, isVerified: true },
    { name: 'Potato Sabzi (Aloo Curry)', category: 'Vegetables', description: 'Spiced boiled potato curry (150g bowl)', servingUnit: '1 bowl (150g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 150, calories: 135, protein: 2.8, carbohydrates: 24.2, fat: 3.5, fiber: 3.2, source: STD_SOURCE, isVerified: true },
    { name: 'Roasted Sweet Potato', category: 'Vegetables', description: 'Oven-roasted sweet potato / shakarkandi (114g)', servingUnit: '1 medium (114g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 114, calories: 103, protein: 2.3, carbohydrates: 23.6, fat: 0.2, fiber: 3.8, source: STD_SOURCE, isVerified: true },
    { name: 'Spinach & Cucumber Salad', category: 'Vegetables', description: 'Fresh greens and cucumber bowl (120g)', servingUnit: '1 bowl (120g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 120, calories: 35, protein: 2.2, carbohydrates: 4.8, fat: 0.6, fiber: 2.4, source: STD_SOURCE, isVerified: true },
    { name: 'Raw Almonds', category: 'Nuts and seeds', description: 'Whole raw almonds (28g handful)', servingUnit: '1 handful (28g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 28, calories: 164, protein: 6.0, carbohydrates: 6.1, fat: 14.2, fiber: 3.5, source: STD_SOURCE, isVerified: true },
    { name: 'Roasted Peanuts (Moongphali)', category: 'Nuts and seeds', description: 'Dry roasted unsalted peanuts (30g handful)', servingUnit: '1 handful (30g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 30, calories: 170, protein: 7.7, carbohydrates: 4.8, fat: 14.8, fiber: 2.5, source: STD_SOURCE, isVerified: true },
    { name: 'Mixed Dry Fruits (Almonds, Walnuts, Raisins)', category: 'Snacks', description: 'Assorted trail mix of nuts and raisins (30g)', servingUnit: '1 handful (30g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 30, calories: 175, protein: 4.5, carbohydrates: 12.0, fat: 13.0, fiber: 2.8, source: STD_SOURCE, isVerified: true },
    { name: 'Fresh Orange / Fruit Juice', category: 'Beverages', description: 'Freshly pressed citrus juice (250ml glass)', servingUnit: '1 glass (250ml)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 250, calories: 112, protein: 1.7, carbohydrates: 25.8, fat: 0.5, fiber: 0.8, source: STD_SOURCE, isVerified: true },
    { name: 'Masala Chai (with Milk & Ginger)', category: 'Beverages', description: 'Spiced Indian milk tea (150ml cup)', servingUnit: '1 cup (150ml)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 150, calories: 75, protein: 2.5, carbohydrates: 9.0, fat: 3.2, fiber: 0, source: STD_SOURCE, isVerified: true },
    { name: 'Grilled Chicken Breast', category: 'Indian meals', description: 'Lean grilled chicken breast (120g)', servingUnit: '1 breast (120g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 120, calories: 198, protein: 37.2, carbohydrates: 0, fat: 4.3, fiber: 0, source: STD_SOURCE, isVerified: true },
    { name: 'Baked Salmon Fillet', category: 'Indian meals', description: 'Oven-baked salmon fillet (150g)', servingUnit: '1 fillet (150g)', servingSize: 1, referenceQuantity: 1, referenceUnit: 'serving', servingWeightGrams: 150, calories: 280, protein: 31.0, carbohydrates: 0, fat: 16.5, fiber: 0, source: STD_SOURCE, isVerified: true },
  ];

  for (const food of foodLibrary) {
    const existing = await prisma.foodItem.findFirst({ where: { name: food.name, userId: null } });
    if (!existing) {
      await prisma.foodItem.create({ data: food });
    } else {
      await prisma.foodItem.update({
        where: { id: existing.id },
        data: {
          category: food.category,
          description: food.description,
          referenceQuantity: food.referenceQuantity,
          referenceUnit: food.referenceUnit,
          servingWeightGrams: food.servingWeightGrams,
          source: food.source,
        },
      });
    }
  }

  // 11. Seed Goals for John
  await prisma.nutritionGoal.upsert({
    where: { userId: regularUser.id },
    update: {},
    create: {
      userId: regularUser.id,
      calorieTarget: 2100,
      proteinTarget: 75,
      carbTarget: 260,
      fatTarget: 65,
      fiberTarget: 32,
      notes: 'Clinician recommended moderate-protein, high-fiber dietary distribution.',
    },
  });

  await prisma.hydrationGoal.upsert({
    where: { userId: regularUser.id },
    update: {},
    create: {
      userId: regularUser.id,
      dailyTargetMl: 2500,
      isDisabled: false,
      notes: 'Daily fluid goal adjusted for climate and physical activity.',
    },
  });

  // 12. Seed Health Measurements for John
  console.log('Seeding Health Measurements...');
  const existingMeasurements = await prisma.healthMeasurement.count({ where: { userId: regularUser.id } });
  if (existingMeasurements === 0) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    await prisma.healthMeasurement.createMany({
      data: [
        // Weights over past 2 weeks
        { userId: regularUser.id, type: 'WEIGHT', value: 74.5, unit: 'kg', recordedAt: new Date(now - 14 * day), notes: 'Morning weigh-in before breakfast' },
        { userId: regularUser.id, type: 'WEIGHT', value: 74.0, unit: 'kg', recordedAt: new Date(now - 10 * day), notes: 'Routine check' },
        { userId: regularUser.id, type: 'WEIGHT', value: 73.8, unit: 'kg', recordedAt: new Date(now - 6 * day), notes: 'Post morning walk' },
        { userId: regularUser.id, type: 'WEIGHT', value: 73.4, unit: 'kg', recordedAt: new Date(now - 2 * day), notes: 'Feeling light and hydrated' },
        { userId: regularUser.id, type: 'WEIGHT', value: 73.2, unit: 'kg', recordedAt: new Date(now - 1 * day), notes: 'Current baseline weight' },
        // Height
        { userId: regularUser.id, type: 'HEIGHT', value: 178, unit: 'cm', recordedAt: new Date(now - 30 * day), notes: 'Annual checkup measurement' },
        // Blood Pressure (systolic/diastolic)
        { userId: regularUser.id, type: 'BLOOD_PRESSURE', value: 124, systolic: 124, diastolic: 82, unit: 'mmHg', recordedAt: new Date(now - 7 * day), context: 'resting', notes: 'Seated, 5 min rest' },
        { userId: regularUser.id, type: 'BLOOD_PRESSURE', value: 120, systolic: 120, diastolic: 80, unit: 'mmHg', recordedAt: new Date(now - 3 * day), context: 'resting', notes: 'Normal resting BP' },
        { userId: regularUser.id, type: 'BLOOD_PRESSURE', value: 118, systolic: 118, diastolic: 78, unit: 'mmHg', recordedAt: new Date(now - 1 * day), context: 'resting', notes: 'Optimal reading' },
        // Heart Rate
        { userId: regularUser.id, type: 'HEART_RATE', value: 72, unit: 'BPM', recordedAt: new Date(now - 5 * day), context: 'resting', notes: 'Resting pulse' },
        { userId: regularUser.id, type: 'HEART_RATE', value: 68, unit: 'BPM', recordedAt: new Date(now - 1 * day), context: 'resting', notes: 'Morning resting pulse' },
        // Blood Glucose
        { userId: regularUser.id, type: 'BLOOD_GLUCOSE', value: 92, unit: 'mg/dL', recordedAt: new Date(now - 4 * day), context: 'fasting', notes: 'Fasting morning sample' },
        { userId: regularUser.id, type: 'BLOOD_GLUCOSE', value: 122, unit: 'mg/dL', recordedAt: new Date(now - 2 * day), context: 'after_meal', notes: '2 hours post lunch' },
        // SpO2
        { userId: regularUser.id, type: 'SPO2', value: 99, unit: '%', recordedAt: new Date(now - 1 * day), context: 'resting', notes: 'Room air saturation' },
        // Waist
        { userId: regularUser.id, type: 'WAIST_CIRCUMFERENCE', value: 84, unit: 'cm', recordedAt: new Date(now - 7 * day), notes: 'Standing waist circumference' },
      ],
    });
  }

  // 13. Seed Nutrition Entries for John
  console.log('Seeding Nutrition Logs...');
  const existingNutrition = await prisma.nutritionEntry.count({ where: { userId: regularUser.id } });
  if (existingNutrition === 0) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    await prisma.nutritionEntry.createMany({
      data: [
        // Yesterday
        { userId: regularUser.id, foodName: 'Rolled Oats Porridge with Banana', quantity: 1, servingUnit: '1 bowl (150g)', mealCategory: 'BREAKFAST', calories: 253, protein: 6.9, carbohydrates: 52.4, fat: 2.9, fiber: 7.2, date: new Date(now - 1 * day + 8 * 3600 * 1000), notes: 'Added sliced banana' },
        { userId: regularUser.id, foodName: 'Yellow Dal with Brown Rice', quantity: 1, servingUnit: '1 bowl each', mealCategory: 'LUNCH', calories: 347, protein: 13.5, carbohydrates: 61.6, fat: 5.0, fiber: 6.7, date: new Date(now - 1 * day + 13 * 3600 * 1000), notes: 'Light tempering, very gentle on stomach' },
        { userId: regularUser.id, foodName: 'Raw Almonds & Apple', quantity: 1, servingUnit: '1 snack serving', mealCategory: 'EVENING_SNACK', calories: 259, protein: 6.5, carbohydrates: 31.2, fat: 14.5, fiber: 7.9, date: new Date(now - 1 * day + 17 * 3600 * 1000), notes: 'Hydrated with green tea' },
        { userId: regularUser.id, foodName: 'Paneer Bhurji with 2 Rotis', quantity: 1, servingUnit: '1 plate', mealCategory: 'DINNER', calories: 435, protein: 24.5, carbohydrates: 38.4, fat: 22.0, fiber: 5.6, date: new Date(now - 1 * day + 20 * 3600 * 1000), notes: 'Eaten 3 hours before sleep to prevent reflux' },
        // Today
        { userId: regularUser.id, foodName: 'Boiled Eggs (2) & Whole Wheat Toast', quantity: 2, servingUnit: '2 eggs + bread', mealCategory: 'BREAKFAST', calories: 280, protein: 16.5, carbohydrates: 24.0, fat: 11.5, fiber: 3.5, date: new Date(now - 1000 * 3600 * 2), notes: 'Great energy morning' },
        { userId: regularUser.id, foodName: 'Mixed Vegetable Khichdi with Curd', quantity: 1, servingUnit: '1 large bowl', mealCategory: 'LUNCH', calories: 360, protein: 12.0, carbohydrates: 58.0, fat: 8.5, fiber: 6.0, date: new Date(now - 1000 * 1800), notes: 'Warm soothing lunch' },
      ],
    });
  }

  // 14. Seed Water Intakes for John
  console.log('Seeding Water Logs...');
  const existingWater = await prisma.waterIntake.count({ where: { userId: regularUser.id } });
  if (existingWater === 0) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    await prisma.waterIntake.createMany({
      data: [
        // Today's water
        { userId: regularUser.id, amountMl: 500, date: new Date(now - 5 * 3600 * 1000), notes: 'Morning warm glass' },
        { userId: regularUser.id, amountMl: 250, date: new Date(now - 3 * 3600 * 1000), notes: 'Mid morning hydration' },
        { userId: regularUser.id, amountMl: 500, date: new Date(now - 1 * 3600 * 1000), notes: 'Post workout water' },
        { userId: regularUser.id, amountMl: 250, date: new Date(now - 30 * 60 * 1000), notes: 'Desk refill' },
        // Yesterday's water
        { userId: regularUser.id, amountMl: 500, date: new Date(now - 1 * day + 8 * 3600 * 1000) },
        { userId: regularUser.id, amountMl: 500, date: new Date(now - 1 * day + 12 * 3600 * 1000) },
        { userId: regularUser.id, amountMl: 500, date: new Date(now - 1 * day + 15 * 3600 * 1000) },
        { userId: regularUser.id, amountMl: 500, date: new Date(now - 1 * day + 18 * 3600 * 1000) },
        { userId: regularUser.id, amountMl: 250, date: new Date(now - 1 * day + 21 * 3600 * 1000) },
      ],
    });
  }

  // 15. Seed Sleep Records for John
  console.log('Seeding Sleep Records...');
  const existingSleep = await prisma.sleepRecord.count({ where: { userId: regularUser.id } });
  if (existingSleep === 0) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    await prisma.sleepRecord.createMany({
      data: [
        {
          userId: regularUser.id,
          bedtime: new Date(now - 3 * day - 1.5 * 3600 * 1000), // 10:30 PM
          wakeTime: new Date(now - 3 * day + 6 * 3600 * 1000), // 6:00 AM
          durationMinutes: 450, // 7.5 hrs
          quality: 'GOOD',
          nightAwakenings: 0,
          isNap: false,
          date: new Date(now - 3 * day),
          notes: 'Woke up refreshed. Diaphragmatic breathing before bed helped calm thoughts.',
        },
        {
          userId: regularUser.id,
          bedtime: new Date(now - 2 * day - 1 * 3600 * 1000), // 11:00 PM
          wakeTime: new Date(now - 2 * day + 6.5 * 3600 * 1000), // 6:30 AM
          durationMinutes: 450,
          quality: 'EXCELLENT',
          nightAwakenings: 0,
          isNap: false,
          date: new Date(now - 2 * day),
          notes: 'Solid uninterrupted restorative sleep.',
        },
        {
          userId: regularUser.id,
          bedtime: new Date(now - 1 * day - 0.5 * 3600 * 1000), // 11:30 PM
          wakeTime: new Date(now - 1 * day + 6 * 3600 * 1000), // 6:00 AM
          durationMinutes: 390, // 6.5 hrs
          quality: 'AVERAGE',
          nightAwakenings: 1,
          isNap: false,
          date: new Date(now - 1 * day),
          notes: 'Woke up once around 3 AM for water, fell back asleep quickly.',
        },
        {
          userId: regularUser.id,
          bedtime: new Date(now - 1000 * 3600 * 8), // last night 11:00 PM
          wakeTime: new Date(now - 1000 * 3600 * 0.5), // today 6:30 AM
          durationMinutes: 450, // 7.5 hrs
          quality: 'GOOD',
          nightAwakenings: 0,
          isNap: false,
          date: new Date(),
          notes: 'Consistent sleep schedule maintained.',
        },
      ],
    });
  }

  // 16. Seed Medication Logs for John's active medicines
  console.log('Seeding Medication Logs...');
  const johnMedicine = await prisma.medicine.findFirst({ where: { userId: regularUser.id, isActive: true } });
  if (johnMedicine) {
    const existingLogs = await prisma.medicationLog.count({ where: { userId: regularUser.id } });
    if (existingLogs === 0) {
      const now = Date.now();
      const day = 24 * 60 * 60 * 1000;
      await prisma.medicationLog.createMany({
        data: [
          {
            userId: regularUser.id,
            medicineId: johnMedicine.id,
            scheduledDate: new Date(now - 2 * day),
            scheduledTime: '08:00',
            takenAt: new Date(now - 2 * day + 15 * 60 * 1000),
            status: 'TAKEN',
            notes: 'Taken 30 min before breakfast with water',
          },
          {
            userId: regularUser.id,
            medicineId: johnMedicine.id,
            scheduledDate: new Date(now - 1 * day),
            scheduledTime: '08:00',
            takenAt: new Date(now - 1 * day + 10 * 60 * 1000),
            status: 'TAKEN',
            notes: 'Taken as scheduled',
          },
          {
            userId: regularUser.id,
            medicineId: johnMedicine.id,
            scheduledDate: new Date(),
            scheduledTime: '08:00',
            takenAt: new Date(now - 2 * 3600 * 1000),
            status: 'TAKEN',
            notes: 'Taken on schedule today',
          },
        ],
      });
    }
  }

  console.log('--- Database Seed Completed Successfully ---');
}

main()
  .catch((e) => {
    console.error('Seed Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
