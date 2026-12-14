const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const CONDITIONS = [
  {
    name: 'Type 2 Diabetes',
    slug: 'type-2-diabetes',
    category: 'Chronic Conditions',
    description:
      'A metabolic condition affecting how the body regulates blood glucose. Daily tracking of nutrition, physical activity, and blood glucose readings helps support long-term management.',
  },
  {
    name: 'Hypertension',
    slug: 'hypertension',
    category: 'Chronic Conditions',
    description:
      'Elevated blood pressure over time. Regular blood pressure monitoring, medication adherence, and balanced sodium and hydration habits are key parts of daily care.',
  },
  {
    name: 'Asthma',
    slug: 'asthma',
    category: 'Chronic Conditions',
    description:
      'A respiratory condition involving airway sensitivity and inflammation. Tracking triggers, symptoms, and prescribed inhaler schedules helps members stay prepared.',
  },
  {
    name: 'Irritable Bowel Syndrome (IBS)',
    slug: 'irritable-bowel-syndrome',
    category: 'Digestive Health',
    description:
      'A functional digestive condition marked by abdominal discomfort, bloating, and bowel changes. Food and symptom journaling helps identify personal patterns.',
  },
  {
    name: 'Migraine',
    slug: 'migraine',
    category: 'Chronic Conditions',
    description:
      'A neurological condition causing recurring headaches, light sensitivity, and fatigue. Logging sleep, hydration, and triggers helps track frequency over time.',
  },
  {
    name: 'Anxiety & Stress',
    slug: 'anxiety-and-stress',
    category: 'Mental Wellbeing',
    description:
      'Persistent worry or stress affecting daily calm, focus, and sleep quality. Supportive peer circles and personal journaling provide space for shared coping strategies.',
  },
  {
    name: 'Insomnia & Sleep Disorders',
    slug: 'insomnia-and-sleep-disorders',
    category: 'Mental Wellbeing',
    description:
      'Difficulty falling or staying asleep. Tracking bedtime consistency, wake times, and sleep quality helps members observe patterns alongside lifestyle habits.',
  },
  {
    name: 'Osteoarthritis',
    slug: 'osteoarthritis',
    category: 'Fitness and Recovery',
    description:
      'A joint condition involving cartilage wear, stiffness, and discomfort. Tracking mobility, pain severity, and gentle activity supports day-to-day planning.',
  },
  {
    name: 'Hypothyroidism',
    slug: 'hypothyroidism',
    category: 'Chronic Conditions',
    description:
      'An underactive thyroid condition that can affect energy levels, temperature sensitivity, and metabolism. Medication timing and lab report organization are central to care.',
  },
  {
    name: 'Cancer Recovery & Support',
    slug: 'cancer-recovery-and-support',
    category: 'Cancer Support',
    description:
      'A supportive space for patients and caregivers navigating treatment milestones, symptom tracking, appointments, and recovery experiences.',
  },
];

async function main() {
  for (const item of CONDITIONS) {
    await prisma.condition.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        category: item.category,
        description: item.description,
      },
      create: item,
    });
  }
  console.log(`Seeded ${CONDITIONS.length} conditions.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
