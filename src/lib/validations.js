import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50),
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const profileSchema = z.object({
  name: z.string().min(2).max(50).optional(),
  bio: z.string().max(500).optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  gender: z.string().max(20).optional().nullable(),
  bloodGroup: z.string().max(10).optional().nullable(),
  emergencyContact: z.string().max(100).optional().nullable(),
  preferredTopics: z.string().optional().nullable(),
  healthInterests: z.string().optional().nullable(),
  location: z.string().max(100).optional().nullable(),
});

export const symptomSchema = z.object({
  name: z.string().min(2, 'Symptom name is required').max(100),
  description: z.string().max(1000).optional().nullable(),
  severity: z.enum(['MILD', 'MODERATE', 'SEVERE', 'CRITICAL']),
  severityScore: z.number().int().min(1).max(10).optional().nullable(),
  bodyLocation: z.string().max(100).optional().nullable(),
  onsetDate: z.string().min(1, 'Onset date is required'),
  endDate: z.string().optional().nullable(),
  duration: z.string().max(50).optional().nullable(),
  frequency: z.string().max(50).optional().nullable(),
  triggers: z.string().max(1000).optional().nullable(),
  status: z.enum(['ACTIVE', 'IMPROVING', 'RESOLVED']).default('ACTIVE'),
  notes: z.string().max(2000).optional().nullable(),
  visibility: z.enum(['PRIVATE', 'COMMUNITY', 'PUBLIC']).default('PRIVATE'),
});

export const medicineSchema = z.object({
  name: z.string().min(1, 'Medicine name is required').max(100),
  purpose: z.string().min(1, 'Purpose is required').max(200),
  dosage: z.string().min(1, 'Dosage as recorded is required').max(100),
  frequency: z.string().max(100).optional().nullable(),
  scheduledTimes: z.string().optional().nullable(),
  prescribingDoctor: z.string().max(100).optional().nullable(),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional().nullable(),
  sideEffects: z.string().max(1000).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  isActive: z.boolean().default(true),
  visibility: z.enum(['PRIVATE', 'COMMUNITY', 'PUBLIC']).default('PRIVATE'),
});

export const appointmentSchema = z.object({
  doctorName: z.string().min(2, 'Doctor or specialist name is required').max(100),
  clinicOrHospital: z.string().min(2, 'Clinic or hospital is required').max(150),
  appointmentDate: z.string().min(1, 'Date is required'),
  appointmentTime: z.string().min(1, 'Time is required'),
  reason: z.string().min(2, 'Reason for visit is required').max(300),
  notes: z.string().max(2000).optional().nullable(),
  followUpStatus: z
    .enum(['SCHEDULED', 'COMPLETED', 'CANCELLED', 'FOLLOW_UP_REQUIRED'])
    .default('SCHEDULED'),
  visibility: z.enum(['PRIVATE', 'COMMUNITY', 'PUBLIC']).default('PRIVATE'),
});

export const journalSchema = z.object({
  title: z.string().min(2, 'Title is required').max(150),
  entryDate: z.string().min(1, 'Entry date is required'),
  mood: z.enum(['GREAT', 'GOOD', 'NEUTRAL', 'TIRED', 'PAIN', 'UNWELL']),
  content: z.string().min(5, 'Journal content must be at least 5 characters'),
  wellnessNotes: z.string().max(1000).optional().nullable(),
  visibility: z.enum(['PRIVATE', 'COMMUNITY', 'PUBLIC']).default('PRIVATE'),
});

export const goalSchema = z.object({
  title: z.string().min(2, 'Goal title is required').max(150),
  description: z.string().max(500).optional().nullable(),
  category: z.enum(['FITNESS', 'NUTRITION', 'MENTAL', 'SLEEP', 'RECOVERY', 'GENERAL']),
  targetDate: z.string().optional().nullable(),
  progress: z.number().min(0).max(100).default(0),
  isCompleted: z.boolean().default(false),
  visibility: z.enum(['PRIVATE', 'COMMUNITY', 'PUBLIC']).default('PRIVATE'),
});

export const postSchema = z.object({
  communityId: z.string().min(1, 'Community is required'),
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  content: z.string().min(10, 'Post content must be at least 10 characters'),
  isAnonymous: z.boolean().default(false),
  visibility: z.enum(['PUBLIC', 'COMMUNITY', 'PRIVATE']).default('PUBLIC'),
});

export const commentSchema = z.object({
  postId: z.string().min(1, 'Post ID is required'),
  content: z.string().min(1, 'Comment cannot be empty').max(2000),
  parentId: z.string().optional().nullable(),
  isAnonymous: z.boolean().default(false),
});

export const reportSchema = z.object({
  targetType: z.enum(['POST', 'COMMENT', 'USER']),
  targetId: z.string().min(1, 'Target ID is required'),
  reason: z.string().min(5, 'Please provide a clear reason for reporting').max(1000),
});

export const articleSchema = z.object({
  title: z.string().min(5).max(200),
  slug: z.string().min(3).max(200).optional(),
  categoryId: z.string().min(1, 'Category is required'),
  excerpt: z.string().min(10).max(400),
  content: z.string().min(50, 'Article content must be comprehensive'),
  featuredImage: z.string().url().optional().nullable().or(z.literal('')),
  reviewerName: z.string().max(100).optional().nullable(),
  references: z.string().optional().nullable(),
  readTimeMinutes: z.number().int().min(1).max(60).default(5),
  publicationStatus: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('PUBLISHED'),
});

export const communitySchema = z.object({
  name: z.string().min(3).max(100),
  slug: z.string().min(3).max(100).optional(),
  description: z.string().min(10).max(1000),
  category: z.string().min(2).max(50),
  rules: z.string().max(2000).optional().nullable(),
  icon: z.string().optional().nullable(),
  isPrivate: z.boolean().default(false),
});

export const MEASUREMENT_TYPES_LIST = [
  'WEIGHT',
  'HEIGHT',
  'BLOOD_PRESSURE',
  'HEART_RATE',
  'BODY_TEMPERATURE',
  'BLOOD_GLUCOSE',
  'SPO2',
  'WAIST_CIRCUMFERENCE',
];

export const MEASUREMENT_ALLOWED_UNITS = {
  WEIGHT: ['kg', 'lbs'],
  HEIGHT: ['cm', 'in', 'm'],
  BLOOD_PRESSURE: ['mmHg'],
  HEART_RATE: ['BPM', 'bpm'],
  BODY_TEMPERATURE: ['°C', '°F', 'C', 'F'],
  BLOOD_GLUCOSE: ['mg/dL', 'mmol/L'],
  SPO2: ['%'],
  WAIST_CIRCUMFERENCE: ['cm', 'in'],
};

const finiteNumber = (label) =>
  z.number({
    required_error: `${label} is required`,
    invalid_type_error: `${label} must be a valid number`,
  }).finite(`${label} must be a finite number`);

const validDateString = (label) =>
  z.string().min(1, `${label} is required`).refine((val) => !Number.isNaN(Date.parse(val)), {
    message: `${label} must be a valid date`,
  });

export function validateMeasurementIntegrity(data, fallbackType = null) {
  const type = data.type || fallbackType;
  if (!type) return null;

  if (data.unit !== undefined) {
    const allowedUnits = MEASUREMENT_ALLOWED_UNITS[type];
    if (allowedUnits && !allowedUnits.includes(data.unit)) {
      return `Invalid unit "${data.unit}" for ${type}. Allowed units: ${allowedUnits.join(', ')}`;
    }
  }

  const val = data.value;
  const sec = data.secondaryValue ?? data.diastolic;

  if (type === 'BLOOD_PRESSURE') {
    const sys = data.systolic ?? val;
    if (sys !== undefined && (sys < 30 || sys > 300)) {
      return 'Systolic blood pressure must be between 30 and 300 mmHg';
    }
    if (sec === undefined || sec === null) {
      if (data.type === 'BLOOD_PRESSURE') {
        return 'Diastolic (secondaryValue) is required for blood pressure measurements';
      }
    } else if (sec < 20 || sec > 200) {
      return 'Diastolic blood pressure must be between 20 and 200 mmHg';
    }
    if (sys !== undefined && sec !== undefined && sec !== null && sys <= sec) {
      return 'Systolic blood pressure must be greater than diastolic blood pressure';
    }
    return null;
  }

  if (val === undefined) return null;

  switch (type) {
    case 'WEIGHT':
      if (val <= 0 || val > 500) return 'Weight must be between 0.1 and 500';
      break;
    case 'HEIGHT':
      if (data.unit === 'm') {
        if (val < 0.2 || val > 3.0) return 'Height in meters must be between 0.2 and 3.0';
      } else if (val < 10 || val > 300) {
        return 'Height must be between 10 and 300';
      }
      break;
    case 'HEART_RATE':
      if (val < 20 || val > 300) return 'Heart rate must be between 20 and 300 BPM';
      break;
    case 'BODY_TEMPERATURE':
      if (data.unit === '°F' || data.unit === 'F') {
        if (val < 75 || val > 115) return 'Body temperature (°F) must be between 75 and 115';
      } else if (val < 25 || val > 46) {
        return 'Body temperature (°C) must be between 25 and 46';
      }
      break;
    case 'BLOOD_GLUCOSE':
      if (data.unit === 'mmol/L') {
        if (val < 0.5 || val > 85) return 'Blood glucose (mmol/L) must be between 0.5 and 85';
      } else if (val < 10 || val > 1500) {
        return 'Blood glucose (mg/dL) must be between 10 and 1500';
      }
      break;
    case 'SPO2':
      if (val < 40 || val > 100) return 'Oxygen saturation (SpO2) must be between 40% and 100%';
      break;
    case 'WAIST_CIRCUMFERENCE':
      if (val < 20 || val > 300) return 'Waist circumference must be between 20 and 300';
      break;
    default:
      break;
  }
  return null;
}

const baseMeasurementObject = z.object({
  type: z.enum(MEASUREMENT_TYPES_LIST, {
    errorMap: () => ({ message: `Unsupported measurement type. Must be one of: ${MEASUREMENT_TYPES_LIST.join(', ')}` }),
  }),
  value: finiteNumber('Measurement value'),
  secondaryValue: finiteNumber('Secondary value').optional().nullable(),
  unit: z.string().min(1, 'Unit is required').max(20),
  systolic: finiteNumber('Systolic value').optional().nullable(),
  diastolic: finiteNumber('Diastolic value').optional().nullable(),
  context: z.string().max(50, 'Context cannot exceed 50 characters').optional().nullable(),
  recordedAt: validDateString('Recorded date and time'),
  notes: z.string().max(1000, 'Notes cannot exceed 1000 characters').optional().nullable(),
});

export const measurementSchema = baseMeasurementObject.superRefine((data, ctx) => {
  const err = validateMeasurementIntegrity(data);
  if (err) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: err,
    });
  }
});

export const measurementUpdateSchema = baseMeasurementObject.partial();

export const measurementQuerySchema = z.object({
  type: z.enum(MEASUREMENT_TYPES_LIST).optional(),
  from: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid start date (from)' })
    .optional(),
  to: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid end date (to)' })
    .optional(),
  page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
  limit: z.coerce.number().int().min(1, 'Limit must be at least 1').max(100, 'Limit cannot exceed 100').default(20),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  latest: z.enum(['true', 'false']).optional(),
  search: z.string().max(100).optional(),
});

export const foodItemSchema = z.object({
  name: z.string().min(2, 'Food name is required').max(100),
  category: z.string().max(50).optional().nullable(),
  servingUnit: z.string().min(1, 'Serving unit is required').max(50),
  servingSize: z.number().min(0.1).default(1),
  calories: z.number().min(0, 'Calories cannot be negative'),
  protein: z.number().min(0, 'Protein cannot be negative'),
  carbohydrates: z.number().min(0, 'Carbohydrates cannot be negative'),
  fat: z.number().min(0, 'Fat cannot be negative'),
  fiber: z.number().min(0).default(0),
});

export const nutritionEntrySchema = z.object({
  foodItemId: z.string().optional().nullable(),
  foodName: z.string().min(1, 'Food name is required').max(100),
  quantity: z.number().min(0.1).default(1),
  servingUnit: z.string().min(1, 'Serving unit is required').max(50),
  mealCategory: z.enum([
    'BREAKFAST',
    'MORNING_SNACK',
    'LUNCH',
    'EVENING_SNACK',
    'DINNER',
    'OTHER',
  ]),
  calories: z.number().min(0),
  protein: z.number().min(0),
  carbohydrates: z.number().min(0),
  fat: z.number().min(0),
  fiber: z.number().min(0).default(0),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().max(1000).optional().nullable(),
});

export const nutritionGoalSchema = z.object({
  calorieTarget: z.number().min(500).max(10000).optional().nullable(),
  proteinTarget: z.number().min(0).max(500).optional().nullable(),
  carbTarget: z.number().min(0).max(1000).optional().nullable(),
  fatTarget: z.number().min(0).max(500).optional().nullable(),
  fiberTarget: z.number().min(0).max(200).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

export const waterIntakeSchema = z.object({
  amountMl: z.number().int().min(1, 'Amount must be at least 1 ml').max(5000, 'Amount cannot exceed 5000 ml'),
  beverageType: z.string().max(50).default('WATER').optional(),
  date: z.string().min(1, 'Date and time is required'),
  notes: z.string().max(500).optional().nullable(),
});

export const hydrationGoalSchema = z.object({
  dailyTargetMl: z.number().int().min(500).max(10000).default(2000),
  isDisabled: z.boolean().default(false),
  notes: z.string().max(1000).optional().nullable(),
});

export const sleepRecordSchema = z.object({
  bedtime: z.string().min(1, 'Bedtime is required'),
  wakeTime: z.string().min(1, 'Wake-up time is required'),
  quality: z.enum(['VERY_POOR', 'POOR', 'AVERAGE', 'GOOD', 'EXCELLENT']),
  nightAwakenings: z.number().int().min(0).max(30).default(0),
  isNap: z.boolean().default(false),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().max(1000).optional().nullable(),
});

export const medicationLogSchema = z.object({
  medicineId: z.string().min(1, 'Medicine ID is required'),
  scheduledDate: z.string().min(1, 'Date is required'),
  scheduledTime: z.string().max(10).optional().nullable(),
  takenAt: z.string().optional().nullable(),
  status: z.enum(['TAKEN', 'MISSED', 'SKIPPED', 'PENDING']).default('PENDING'),
  notes: z.string().max(500).optional().nullable(),
});

export const healthReportSchema = z.object({
  title: z.string().min(2, 'Title is required').max(150),
  dateFrom: z.string().min(1, 'Start date is required'),
  dateTo: z.string().min(1, 'End date is required'),
  includedSections: z.union([z.array(z.string()), z.string()]),
  format: z.enum(['JSON', 'CSV', 'PDF']).default('JSON'),
  notes: z.string().max(1000).optional().nullable(),
});
