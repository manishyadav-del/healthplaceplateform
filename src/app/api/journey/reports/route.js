import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { healthReportSchema } from '@/lib/validations';

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const reports = await prisma.healthReport.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(
      { reports },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fetch reports error:', error);
    return NextResponse.json({ error: 'Failed to retrieve reports' }, { status: 500 });
  }
}

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = healthReportSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid report request' },
        { status: 400 }
      );
    }

    const { title, dateFrom, dateTo, includedSections, format, notes } = parsed.data;

    const fromDate = new Date(dateFrom);
    fromDate.setHours(0, 0, 0, 0);
    const toDate = new Date(dateTo);
    toDate.setHours(23, 59, 59, 999);

    const sections = Array.isArray(includedSections)
      ? includedSections
      : typeof includedSections === 'string'
      ? JSON.parse(includedSections)
      : [];

    const reportData = {
      title,
      dateRange: { from: fromDate.toISOString(), to: toDate.toISOString() },
      generatedAt: new Date().toISOString(),
      patient: {
        name: user.name,
        email: user.email,
      },
      disclaimer:
        'This report contains user-recorded observations and health journey data. It is intended for personal tracking, wellness self-management, and preparation for clinical consultations. It does not constitute a certified medical diagnosis or substitute for professional medical care.',
    };

    // 1. Profile / Journey Overview
    if (sections.includes('profile')) {
      const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
      const journey = await prisma.healthJourney.findUnique({ where: { userId: user.id } });
      reportData.profile = profile;
      reportData.journey = journey;
    }

    // 2. Measurements
    if (sections.includes('measurements')) {
      reportData.measurements = await prisma.healthMeasurement.findMany({
        where: { userId: user.id, recordedAt: { gte: fromDate, lte: toDate } },
        orderBy: { recordedAt: 'desc' },
      });
    }

    // 3. Symptoms
    if (sections.includes('symptoms')) {
      reportData.symptoms = await prisma.symptom.findMany({
        where: { userId: user.id, onsetDate: { gte: fromDate, lte: toDate } },
        orderBy: { onsetDate: 'desc' },
      });
    }

    // 4. Medications
    if (sections.includes('medicines')) {
      reportData.medicines = await prisma.medicine.findMany({
        where: { userId: user.id },
        orderBy: { startDate: 'desc' },
      });
      reportData.medicationLogs = await prisma.medicationLog.findMany({
        where: { userId: user.id, scheduledDate: { gte: fromDate, lte: toDate } },
        include: { medicine: true },
        orderBy: { scheduledDate: 'desc' },
      });
    }

    // 5. Nutrition
    if (sections.includes('nutrition')) {
      reportData.nutrition = await prisma.nutritionEntry.findMany({
        where: { userId: user.id, date: { gte: fromDate, lte: toDate } },
        orderBy: { date: 'desc' },
      });
    }

    // 6. Water
    if (sections.includes('water')) {
      reportData.water = await prisma.waterIntake.findMany({
        where: { userId: user.id, date: { gte: fromDate, lte: toDate } },
        orderBy: { date: 'desc' },
      });
    }

    // 7. Sleep
    if (sections.includes('sleep')) {
      reportData.sleep = await prisma.sleepRecord.findMany({
        where: { userId: user.id, date: { gte: fromDate, lte: toDate } },
        orderBy: { date: 'desc' },
      });
    }

    // 8. Appointments
    if (sections.includes('appointments')) {
      reportData.appointments = await prisma.appointment.findMany({
        where: { userId: user.id, appointmentDate: { gte: fromDate, lte: toDate } },
        orderBy: { appointmentDate: 'desc' },
      });
    }

    // 9. Journal
    if (sections.includes('journal')) {
      reportData.journal = await prisma.journalEntry.findMany({
        where: { userId: user.id, entryDate: { gte: fromDate, lte: toDate } },
        orderBy: { entryDate: 'desc' },
      });
    }

    // 10. Documents
    if (sections.includes('documents')) {
      reportData.documents = await prisma.healthDocument.findMany({
        where: { userId: user.id },
        select: {
          id: true,
          title: true,
          category: true,
          documentDate: true,
          facilityName: true,
          tags: true,
          fileType: true,
          fileSize: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    // Save report generation log
    const savedReport = await prisma.healthReport.create({
      data: {
        userId: user.id,
        title,
        dateFrom: fromDate,
        dateTo: toDate,
        includedSections: JSON.stringify(sections),
        format,
        notes: notes || null,
      },
    });

    // If CSV format requested, convert structured tables to CSV
    if (format === 'CSV') {
      let csvLines = [];
      csvLines.push(`"HEALTH REPORT: ${title}"`);
      csvLines.push(`"Date Range: ${fromDate.toLocaleDateString()} to ${toDate.toLocaleDateString()}"`);
      csvLines.push(`"Patient: ${user.name} (${user.email})"`);
      csvLines.push(`"Generated: ${new Date().toLocaleString()}"`);
      csvLines.push(`"Disclaimer: ${reportData.disclaimer}"`);
      csvLines.push('');

      if (reportData.measurements?.length) {
        csvLines.push('"--- HEALTH MEASUREMENTS ---"');
        csvLines.push('"Type","Value","Unit","Systolic","Diastolic","Context","Date","Notes"');
        reportData.measurements.forEach((m) => {
          csvLines.push(
            `"${m.type}","${m.value}","${m.unit}","${m.systolic || ''}","${m.diastolic || ''}","${m.context || ''}","${new Date(m.recordedAt).toLocaleDateString()}","${(m.notes || '').replace(/"/g, '""')}"`
          );
        });
        csvLines.push('');
      }

      if (reportData.symptoms?.length) {
        csvLines.push('"--- SYMPTOMS LOG ---"');
        csvLines.push('"Symptom","Severity","Score (1-10)","Status","Location","Onset Date","Triggers","Notes"');
        reportData.symptoms.forEach((s) => {
          csvLines.push(
            `"${s.name}","${s.severity}","${s.severityScore || ''}","${s.status || ''}","${s.bodyLocation || ''}","${new Date(s.onsetDate).toLocaleDateString()}","${(s.triggers || '').replace(/"/g, '""')}","${(s.notes || '').replace(/"/g, '""')}"`
          );
        });
        csvLines.push('');
      }

      if (reportData.medicines?.length) {
        csvLines.push('"--- MEDICATIONS ---"');
        csvLines.push('"Medicine","Purpose","Dosage","Frequency","Doctor","Active","Start Date"');
        reportData.medicines.forEach((m) => {
          csvLines.push(
            `"${m.name}","${m.purpose}","${m.dosage}","${m.frequency || ''}","${m.prescribingDoctor || ''}","${m.isActive ? 'YES' : 'NO'}","${new Date(m.startDate).toLocaleDateString()}"`
          );
        });
        csvLines.push('');
      }

      if (reportData.sleep?.length) {
        csvLines.push('"--- SLEEP RECORDS ---"');
        csvLines.push('"Date","Duration (Hrs)","Quality","Night Awakenings","Notes"');
        reportData.sleep.forEach((sl) => {
          csvLines.push(
            `"${new Date(sl.date).toLocaleDateString()}","${(sl.durationMinutes / 60).toFixed(1)}","${sl.quality}","${sl.nightAwakenings}","${(sl.notes || '').replace(/"/g, '""')}"`
          );
        });
        csvLines.push('');
      }

      const csvContent = csvLines.join('\n');
      return new Response(csvContent, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="health-report-${savedReport.id.slice(0, 8)}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    return NextResponse.json(
      {
        report: savedReport,
        data: reportData,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Generate health report error:', error);
    return NextResponse.json({ error: 'Failed to generate personal health report' }, { status: 500 });
  }
}

export const GET = withMonitoring(handleGET, { module: 'reports', route: '/api/journey/reports' });
export const POST = withMonitoring(handlePOST, { module: 'reports', route: '/api/journey/reports' });
