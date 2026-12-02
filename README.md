# Personal Health Journey & Community Platform

A modern, responsive, secure web application built on the four foundational healthcare principles:
**Learn → Track → Connect → Improve**

The platform allows individuals to discover medically verified health information, privately manage their personal health vault (symptoms, medication regimens, clinical visits, daily reflections, and medical reports), connect with peers navigating similar conditions, and achieve sustainable personal wellness goals.

---

## 1. Technology Stack

- **Frontend & Server Framework**: Next.js 15 (App Router)
- **Programming Language**: JavaScript only (`.js` and `.jsx` files — zero TypeScript)
- **Styling**: Tailwind CSS with custom healthcare palette (Teal, Medical Blue, Soft Slate)
- **Database**: PostgreSQL 18
- **ORM**: Prisma 5 with normalized schema and relational constraints
- **Authentication**: Secure session management using signed JWT HTTP-only cookies (`jose`), bcrypt adaptive password hashing
- **Form Validation**: Zod schemas for all client and server mutations
- **Icons**: Lucide React
- **Real-Time Architecture**: Socket.IO event dispatcher abstraction (`src/lib/socket.js`)
- **File Storage**: Local development storage provider with abstraction layer for S3 / Cloud Blob (`src/lib/storage.js`)
- **API Architecture**: Next.js Route Handlers (`/api/*`) with strict user ownership verification

---

## 2. Core Modules

### A. Authentication & User Profile
- User registration with password complexity enforcement (min 8 chars, 1 uppercase, 1 number)
- Secure login and session cookie lifecycle
- Forgot password & single-use expiring token password reset flow (`/forgot-password`, `/reset-password`)
- User profile management: full name, clinical bio, blood group, date of birth, emergency contacts, preferred health topics, and geographic location
- Role-based permissions (`USER`, `ADMIN`, `CONTENT_ADMIN`, `MODERATOR`)

### B. Learn — Verified Health Knowledge
- Health taxonomy and categories (`/health/categories`)
- Evidence-based health articles reviewed by board-certified clinicians
- Citation list and peer-reviewed scientific references on every guide
- Search and category filtering
- Article bookmarking for logged-in patients

### C. Track — Advanced My Health Journey & Private Vault
- **Centralized Journey Workspace** (`/dashboard/health-journey`): Command hub uniting all 12 personal health tools with clinical baseline summaries and allergy precautions.
- **Health Measurements** (`/dashboard/measurements`): Track vital measurements (Weight in kg, Height in cm, Blood Pressure systolic/diastolic, Heart Rate BPM, Blood Glucose with fasting/postprandial contexts, Body Temp, SpO2, Waist) with history, trend graphs, and CSV exports.
- **Nutrition Tracking System** (`/dashboard/nutrition`): Log meals (Breakfast, Morning Snack, Lunch, Evening Snack, Dinner, Other) with calories, protein, carbs, fats, and fiber. Includes a verified Indian culinary food library (Roti, Dal, Paneer, Rice, Curd, Vegetables, etc.) plus custom food authoring and personal macro goals.
- **Water Intake Tracking** (`/dashboard/water`): Quick one-click fluid additions (100ml, 200ml, 250ml, 500ml, custom), daily hydration target monitoring, and support for clinical fluid restrictions.
- **Sleep Monitoring** (`/dashboard/sleep`): Nightly sleep duration calculation (handles midnight crossings seamlessly), restorative sleep quality scores (Excellent to Very Poor), night awakenings, and daytime nap logs.
- **Symptom Tracker** (`/dashboard/symptoms`): Log symptom name, body location, 1-10 clinical intensity scale, status (Active, Improving, Resolved), onset/end dates, duration, frequency, suspected triggers, and personal relief notes.
- **Medication Management & Adherence** (`/dashboard/medicines`): Log medicine regimens, purpose, dosage, frequency, prescribing clinician, and scheduled dose times. Track daily doses (Taken, Missed, Skipped) with calculated adherence percentage. *Never generates automated dosage recommendations.*
- **Appointment Manager** (`/dashboard/appointments`): Schedule visits with doctors/hospitals, record preparation notes, checklist questions, and follow-up status (`SCHEDULED`, `COMPLETED`, `FOLLOW_UP_REQUIRED`, `CANCELLED`).
- **Health Journal** (`/dashboard/journal`): Daily reflections with mood vital tracking (`GREAT`, `GOOD`, `NEUTRAL`, `TIRED`, `PAIN`, `UNWELL`) and lifestyle habit notes (sleep, hydration, energy).
- **Health Timeline** (`/dashboard/timeline`): Unified chronological stream merging symptoms, medication changes, vital measurements, meals, water intake, sleep records, appointments, and journal reflections with multi-filter search.
- **Personal Health Reports** (`/dashboard/reports`): Generate customizable, printable medical summaries and structured CSV datasets for clinical appointments with mandatory non-diagnostic disclaimers.
- **Health Goals & Badges** (`/dashboard/goals`): Set personal targets (e.g., 2.5L daily hydration, 150 min cardio), track progress sliders (0-100%), and unlock motivational achievement badges.
- **Health Document Vault** (`/dashboard/documents`): Secure upload and management of laboratory blood panels, ultrasound scans, imaging reports, and discharge summaries with file type and size validation.

*All health records are strictly private by default and accessible only by the verified record owner.*

### D. Connect — Health Communities
- Topic-based community circles (Digestive Health Circle, Mental Wellness Support, Healthy Living & Nutrition, Chronic Health Warriors)
- Discussion threads with Markdown support and peer questions
- Anonymous posting toggle for sensitive conditions
- Rich reaction toolbar (`HELPFUL`, `SUPPORT`, `CARE`)
- Nested comments and discussion replies
- Community moderation and report queue integration

### E. Improve — Wellness & Engagement
- Personalized wellness milestones and progress monitoring
- Interactive clinical health awareness quizzes with physician explanations (`/dashboard/quizzes`)
- Habit achievement badges
- Full data export feature (`my-health-records.json`) for clinical sharing

### F. Admin Dashboard
- Restricted role-based access (`/admin`)
- Real-time platform analytics (total patients, articles, circles, discussions, pending reports)
- User account management (promote roles, suspend/reactivate accounts) (`/admin/users`)
- Article publication and physician reviewer assignment (`/admin/articles`)
- Community circle oversight (`/admin/communities`)
- Discussion moderation and post monitoring (`/admin/posts`)
- Content moderation queue to review and resolve reported discussions (`/admin/reports`, `/admin/moderation`)
- System settings and configuration dashboard (`/admin/settings`)
- Immutable audit log trail (`AuditLog`) for administrative actions

---

## 3. Seeded Accounts for Testing

The database comes pre-seeded with sample records:

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@healthplatform.org` | `Admin@12345` | Full administrative, article management, user roles, moderation |
| **Medical Editor** | `editor@healthplatform.org` | `Admin@12345` | Article authoring, reviewer approval |
| **Regular User** | `john@healthplatform.org` | `User@12345` | Isolated health vault with sample symptoms, meds, visits, goals |

*(A quick test helper button is also available directly on the `/login` page).*

---

## 4. Environment Variables

Create a `.env` file in the project root:

```env
# Database Configuration (PostgreSQL)
DATABASE_URL="postgresql://postgres@127.0.0.1:5433/health_platform?schema=public"

# Authentication Security
JWT_SECRET="super-secret-jwt-key-health-platform-secure-token-32bytes-long"
SESSION_EXPIRY_DAYS="7"

# Application URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NODE_ENV="development"

# File Storage & Private Medical Vault
UPLOAD_DIR="./public/uploads"
VAULT_DIR="./storage/private_vault"
MAX_UPLOAD_SIZE_MB="10"
```

---

## 5. Local Setup & Installation

### Prerequisites
- Node.js 18+ (tested on Node v24)
- PostgreSQL 14+

### Setup Steps

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Generate Prisma Client**:
   ```bash
   npm run prisma:generate
   ```

3. **Push Schema to PostgreSQL Database**:
   ```bash
   npm run prisma:push
   ```

4. **Seed Database with Clinical Data**:
   ```bash
   npm run prisma:seed
   ```

5. **Run Master QA & Security Verification**:
   ```bash
   node tests/platform.test.js
   # 34 tests covering auth, vitals, nutrition, sleep, adherence, reports, isolation, and moderation
   ```

6. **Run Linter**:
   ```bash
   npm run lint
   ```

7. **Build for Production**:
   ```bash
   npm run build
   # Compiles 77 static and dynamic production routes
   ```

8. **Start Application**:
   ```bash
   npm run start
   # or for development:
   npm run dev
   ```

Access the application in your browser at `http://localhost:3000`.

---

## 6. Security and Privacy Architecture

1. **Strict Ownership Verification**: Every private API route (`/api/journey/*`) uses server-side session authentication and scopes SQL queries strictly to `userId: sessionUser.id`. Client-provided IDs in request bodies are never trusted.
2. **Zero Public Vault Endpoints**: No public API exists that serializes private symptoms, medicines, or medical documents. Health documents are stored outside static web roots in `./storage/private_vault` and streamed strictly through authenticated, ownership-checked routes (`/api/journey/documents/[id]/download`).
3. **Password Salting & Hashing**: All passwords use adaptive bcrypt hashing with 12 salt rounds. Single-use, cryptographically secure tokens are used for password recovery with automatic expiration.
4. **Rate Limiting & Server Validation**: All incoming requests are validated against Zod schemas before database queries execute.
5. **Secure Storage Abstraction**: Uploaded clinical files are assigned cryptographic unique names, validated against allowed MIME types (PDF, PNG, JPG, DOCX), capped at 10MB, and served through access-checked URLs.
6. **Audit Trails**: Sensitive administrative operations (role adjustments, user suspensions, post removals, report resolutions) are recorded immutably in `AuditLog`.
