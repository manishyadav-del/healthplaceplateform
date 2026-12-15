import { z } from 'zod';
import { BEVERAGE_TYPE_VALUES } from './hydrationCalc.js';
import { SLEEP_QUALITY_VALUES, SLEEP_RECORD_TYPES } from './sleepCalc.js';
import { COMMUNITY_ACCENT_KEYS, isSafeUrl } from './community/directory.js';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50),
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  dateOfBirth: z.string().optional().nullable(),
  isCaregiver: z.boolean().optional(),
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
  profileVisibility: z.enum(['PRIVATE', 'MEMBERS_ONLY', 'PUBLIC']).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required to delete your account'),
  confirmation: z.literal('DELETE', {
    errorMap: () => ({ message: 'Type DELETE to confirm account deletion' }),
  }),
});

export const userConditionCreateSchema = z.object({
  conditionId: z.string().uuid('Valid conditionId is required'),
  diagnosedYear: z.number().int().min(1900).max(new Date().getFullYear()).optional().nullable(),
  status: z.string().trim().max(40).optional().nullable(),
});

export const userConditionUpdateSchema = z.object({
  diagnosedYear: z.number().int().min(1900).max(new Date().getFullYear()).optional().nullable(),
  status: z.string().trim().max(40).optional().nullable(),
  isPublicOnProfile: z.boolean().optional(),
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

const urlField = z
  .string()
  .trim()
  .max(500)
  .refine((v) => !v || isSafeUrl(v), 'Must be an http(s) URL or a site path starting with /');

export const communityPageSettingSchema = z.object({
  heroTitle: z.string().trim().min(1).max(120),
  heroSubtitle: z.string().trim().min(1).max(600),
  heroImageUrl: urlField.optional().nullable(),
  searchHeading: z.string().trim().min(1).max(120),
  searchPlaceholder: z.string().trim().min(1).max(120),
  showCategoryFilters: z.boolean(),
  showMemberCount: z.boolean(),
  initialVisibleCount: z.number().int().min(1).max(60),
  joinLabel: z.string().trim().min(1).max(30),
  joinedLabel: z.string().trim().min(1).max(30),
  viewAllLabel: z.string().trim().min(1).max(60),
  showFewerLabel: z.string().trim().min(1).max(60),
  ctaText: z.string().trim().min(1).max(300),
  ctaButtonLabel: z.string().trim().min(1).max(40),
  ctaButtonHref: urlField.pipe(z.string().min(1)),
  ctaMemberButtonLabel: z.string().trim().min(1).max(40),
  ctaMemberButtonHref: urlField.pipe(z.string().min(1)),
});

export const adminCommunitySchema = z.object({
  name: z.string().trim().min(3).max(100),
  slug: z.string().trim().min(3).max(100).optional().or(z.literal('')),
  description: z.string().trim().min(10).max(1000),
  category: z.string().trim().min(2).max(50),
  rules: z.string().max(2000).optional().nullable(),
  icon: z.string().max(80).optional().nullable(),
  iconUrl: urlField.optional().nullable(),
  accentColor: z.enum(COMMUNITY_ACCENT_KEYS).default('green'),
  isPrivate: z.boolean().default(false),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(10000).default(0),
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

export const MEAL_CATEGORIES_LIST = [
  'BREAKFAST',
  'MORNING_SNACK',
  'LUNCH',
  'EVENING_SNACK',
  'DINNER',
  'SNACKS',
  'OTHER',
];

export const foodItemSchema = z.object({
  name: z.string().min(2, 'Food name is required').max(120),
  description: z.string().max(500).optional().nullable(),
  category: z.string().max(60).optional().nullable(),
  servingUnit: z.string().min(1, 'Serving unit is required').max(50),
  servingSize: z.number().positive('Serving size must be positive').default(1),
  referenceQuantity: z.number().positive('Reference quantity must be positive').default(1),
  referenceUnit: z.enum(['g', 'ml', 'serving']).default('serving'),
  servingWeightGrams: z.number().positive().optional().nullable(),
  calories: z.number().min(0, 'Calories cannot be negative').max(10000),
  protein: z.number().min(0, 'Protein cannot be negative').max(1000),
  carbohydrates: z.number().min(0, 'Carbohydrates cannot be negative').max(1000),
  fat: z.number().min(0, 'Fat cannot be negative').max(1000).optional(),
  fats: z.number().min(0, 'Fats cannot be negative').max(1000).optional(),
  fiber: z.number().min(0).max(500).optional(),
  fibre: z.number().min(0).max(500).optional(),
  source: z.string().max(150).optional().nullable(),
}).refine((data) => data.fat !== undefined || data.fats !== undefined, {
  message: 'Fat / fats value is required',
});

export const foodUpdateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(500).optional().nullable(),
  category: z.string().max(60).optional().nullable(),
  servingUnit: z.string().min(1).max(50).optional(),
  servingSize: z.number().positive().optional(),
  referenceQuantity: z.number().positive().optional(),
  referenceUnit: z.enum(['g', 'ml', 'serving']).optional(),
  servingWeightGrams: z.number().positive().optional().nullable(),
  calories: z.number().min(0).max(10000).optional(),
  protein: z.number().min(0).max(1000).optional(),
  carbohydrates: z.number().min(0).max(1000).optional(),
  fat: z.number().min(0).max(1000).optional(),
  fats: z.number().min(0).max(1000).optional(),
  fiber: z.number().min(0).max(500).optional(),
  fibre: z.number().min(0).max(500).optional(),
  source: z.string().max(150).optional().nullable(),
});

export const foodQuerySchema = z.object({
  search: z.string().max(100).optional(),
  category: z.string().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  sortBy: z.enum(['name', 'calories', 'protein', 'createdAt']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

export const nutritionEntrySchema = z.object({
  foodItemId: z.string().optional().nullable(),
  foodName: z.string().min(1, 'Food name is required').max(120).optional(),
  foodNameSnapshot: z.string().min(1, 'Food name is required').max(120).optional(),
  quantity: z.number({ invalid_type_error: 'Quantity must be a number' }).positive('Quantity must be greater than 0').max(10000).default(1),
  servingUnit: z.string().min(1, 'Serving unit is required').max(50),
  mealCategory: z.enum(MEAL_CATEGORIES_LIST).optional(),
  mealType: z.enum(MEAL_CATEGORIES_LIST).optional(),
  calories: z.number().min(0).max(20000).optional(),
  protein: z.number().min(0).max(2000).optional(),
  carbohydrates: z.number().min(0).max(2000).optional(),
  fat: z.number().min(0).max(2000).optional(),
  fats: z.number().min(0).max(2000).optional(),
  fiber: z.number().min(0).max(1000).optional(),
  fibre: z.number().min(0).max(1000).optional(),
  date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid date' }).optional(),
  consumedAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid consumedAt date' }).optional(),
  notes: z.string().max(1000).optional().nullable(),
}).superRefine((data, ctx) => {
  if (!data.foodItemId && !data.foodName && !data.foodNameSnapshot) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Food name or foodItemId is required' });
  }
  if (!data.mealCategory && !data.mealType) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Meal category / mealType is required' });
  }
  if (!data.date && !data.consumedAt) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Consumption date is required' });
  }
  if (!data.foodItemId && (data.calories === undefined || data.protein === undefined || data.carbohydrates === undefined || (data.fat === undefined && data.fats === undefined))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Nutritional values are required for custom ad-hoc entries' });
  }
});

export const nutritionUpdateSchema = z.object({
  foodItemId: z.string().optional().nullable(),
  foodName: z.string().min(1).max(120).optional(),
  foodNameSnapshot: z.string().min(1).max(120).optional(),
  quantity: z.number().positive('Quantity must be greater than 0').max(10000).optional(),
  servingUnit: z.string().min(1).max(50).optional(),
  mealCategory: z.enum(MEAL_CATEGORIES_LIST).optional(),
  mealType: z.enum(MEAL_CATEGORIES_LIST).optional(),
  calories: z.number().min(0).max(20000).optional(),
  protein: z.number().min(0).max(2000).optional(),
  carbohydrates: z.number().min(0).max(2000).optional(),
  fat: z.number().min(0).max(2000).optional(),
  fats: z.number().min(0).max(2000).optional(),
  fiber: z.number().min(0).max(1000).optional(),
  fibre: z.number().min(0).max(1000).optional(),
  date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid date' }).optional(),
  consumedAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid consumedAt date' }).optional(),
  notes: z.string().max(1000).optional().nullable(),
});

export const nutritionQuerySchema = z.object({
  date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid date' }).optional(),
  from: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid from date' }).optional(),
  to: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid to date' }).optional(),
  mealCategory: z.enum(MEAL_CATEGORIES_LIST).optional(),
  mealType: z.enum(MEAL_CATEGORIES_LIST).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  summary: z.enum(['daily', 'weekly', 'both']).optional(),
  timezone: z.string().max(60).default('UTC'),
});

export const nutritionGoalSchema = z.object({
  calorieTarget: z.number().min(500).max(10000).optional().nullable(),
  dailyCalories: z.number().min(500).max(10000).optional().nullable(),
  proteinTarget: z.number().min(0).max(500).optional().nullable(),
  dailyProtein: z.number().min(0).max(500).optional().nullable(),
  carbTarget: z.number().min(0).max(1000).optional().nullable(),
  dailyCarbohydrates: z.number().min(0).max(1000).optional().nullable(),
  fatTarget: z.number().min(0).max(500).optional().nullable(),
  dailyFats: z.number().min(0).max(500).optional().nullable(),
  fiberTarget: z.number().min(0).max(200).optional().nullable(),
  dailyFibre: z.number().min(0).max(200).optional().nullable(),
  effectiveFrom: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid effectiveFrom date' }).optional(),
  notes: z.string().max(1000).optional().nullable(),
});

export const waterIntakeSchema = z.object({
  amountMl: z
    .number({
      required_error: 'Amount in ml is required',
      invalid_type_error: 'Amount must be a valid number',
    })
    .int('Amount must be a whole number in ml')
    .min(1, 'Amount must be at least 1 ml')
    .max(5000, 'Amount cannot exceed 5000 ml'),
  beverageType: z.enum(BEVERAGE_TYPE_VALUES, {
    errorMap: () => ({ message: `Invalid beverageType. Allowed: ${BEVERAGE_TYPE_VALUES.join(', ')}` }),
  }).default('WATER'),
  date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid date' }).optional(),
  consumedAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid consumedAt date' }).optional(),
  notes: z.string().max(500).optional().nullable(),
}).superRefine((data, ctx) => {
  if (!data.date && !data.consumedAt) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Consumption date and time is required' });
  }
});

export const waterUpdateSchema = z.object({
  amountMl: z.number().int().min(1, 'Amount must be at least 1 ml').max(5000, 'Amount cannot exceed 5000 ml').optional(),
  beverageType: z.enum(BEVERAGE_TYPE_VALUES).optional(),
  date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid date' }).optional(),
  consumedAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid consumedAt date' }).optional(),
  notes: z.string().max(500).optional().nullable(),
});

export const waterQuerySchema = z.object({
  date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid date' }).optional(),
  startDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid startDate' }).optional(),
  endDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid endDate' }).optional(),
  from: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid from date' }).optional(),
  to: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid to date' }).optional(),
  beverageType: z.enum([...BEVERAGE_TYPE_VALUES, 'ALL']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  range: z.enum(['7d', '30d']).default('7d'),
  timezone: z.string().max(60).default('UTC'),
});

export const hydrationGoalSchema = z.object({
  dailyTargetMl: z.number().int().min(100, 'Daily target must be at least 100 ml').max(10000, 'Daily target cannot exceed 10000 ml').default(2000),
  isDisabled: z.boolean().default(false),
  effectiveFrom: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid effectiveFrom date' }).optional(),
  notes: z.string().max(1000).optional().nullable(),
});

const validTs = (label) =>
  z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: `Invalid ${label} timestamp` });

export const sleepRecordSchema = z.object({
  bedtime: validTs('bedtime').optional(),
  sleepStart: validTs('sleepStart').optional(),
  wakeTime: validTs('wakeTime').optional(),
  sleepEnd: validTs('sleepEnd').optional(),
  quality: z.enum(SLEEP_QUALITY_VALUES).optional(),
  sleepQuality: z.enum(SLEEP_QUALITY_VALUES).optional(),
  nightAwakenings: z.number().int('Awakenings must be an integer').min(0, 'Awakenings cannot be negative').max(30).optional(),
  awakenings: z.number().int('Awakenings must be an integer').min(0, 'Awakenings cannot be negative').max(30).optional(),
  isNap: z.boolean().optional(),
  recordType: z.enum(SLEEP_RECORD_TYPES).optional(),
  date: validTs('date').optional(),
  notes: z.string().max(1000).optional().nullable(),
}).superRefine((data, ctx) => {
  const start = data.sleepStart || data.bedtime;
  const end = data.sleepEnd || data.wakeTime;
  if (!start) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Sleep start time is required' });
  }
  if (!end) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Wake-up time is required' });
  }
  if (!data.sleepQuality && !data.quality) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Sleep quality is required' });
  }
  if (start && end) {
    const startMs = Date.parse(start);
    const endMs = Date.parse(end);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs <= startMs) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Wake-up time must be after sleep start time' });
    }
  }
});

export const sleepUpdateSchema = z.object({
  bedtime: validTs('bedtime').optional(),
  sleepStart: validTs('sleepStart').optional(),
  wakeTime: validTs('wakeTime').optional(),
  sleepEnd: validTs('sleepEnd').optional(),
  quality: z.enum(SLEEP_QUALITY_VALUES).optional(),
  sleepQuality: z.enum(SLEEP_QUALITY_VALUES).optional(),
  nightAwakenings: z.number().int().min(0, 'Awakenings cannot be negative').max(30).optional(),
  awakenings: z.number().int().min(0, 'Awakenings cannot be negative').max(30).optional(),
  isNap: z.boolean().optional(),
  recordType: z.enum(SLEEP_RECORD_TYPES).optional(),
  date: validTs('date').optional(),
  notes: z.string().max(1000).optional().nullable(),
});

export const sleepQuerySchema = z.object({
  startDate: validTs('startDate').optional(),
  endDate: validTs('endDate').optional(),
  from: validTs('from').optional(),
  to: validTs('to').optional(),
  recordType: z.enum([...SLEEP_RECORD_TYPES, 'ALL']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  range: z.enum(['7d', '30d']).default('7d'),
  timezone: z.string().max(60).default('UTC'),
});

export const sleepGoalSchema = z.object({
  targetMinutes: z.number().int('Target must be a whole number of minutes').min(60, 'Sleep goal must be at least 60 minutes').max(1440, 'Sleep goal cannot exceed 1440 minutes').default(480),
  effectiveFrom: validTs('effectiveFrom').optional(),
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
