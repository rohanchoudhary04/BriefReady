import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { GeneratedProjectBrief } from '@/types/generatedBrief';

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: {
    finalY: number;
  };
}

function slugifyFileName(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return clean || 'project';
}

function ensurePageSpace(doc: JsPdfWithAutoTable, y: number, needed = 28): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed > pageHeight - 18) {
    doc.addPage();
    return 20;
  }
  return y;
}

function addSectionHeading(
  doc: JsPdfWithAutoTable,
  title: string,
  y: number,
): number {
  const nextY = ensurePageSpace(doc, y, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(23, 32, 51);
  doc.text(title, 14, nextY);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(14, nextY + 2.5, 196, nextY + 2.5);

  return nextY + 8;
}

function addParagraph(
  doc: JsPdfWithAutoTable,
  label: string,
  text: string,
  y: number,
): number {
  let cursorY = ensurePageSpace(doc, y, 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(label, 14, cursorY);
  cursorY += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(23, 32, 51);
  const lines = doc.splitTextToSize(text || 'Not specified', 182) as string[];
  for (const line of lines) {
    cursorY = ensurePageSpace(doc, cursorY, 7);
    doc.text(line, 14, cursorY);
    cursorY += 4.8;
  }
  return cursorY + 2;
}

/**
 * Generates and downloads a structured multi-page Project Brief PDF using jsPDF.
 * Also returns the jsPDF instance for test verification.
 */
export function buildProjectBriefPdfDocument(
  brief: GeneratedProjectBrief,
): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();

  // Branded Top Banner
  doc.setFillColor(23, 32, 51);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setFillColor(99, 91, 255);
  doc.roundedRect(14, 9, 8, 8, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text('BriefReady', 25, 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Generated ${brief.overview.generatedDate} · ${brief.generatorLabel}`,
    pageWidth - 14,
    14.5,
    { align: 'right' },
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text(brief.overview.projectName, 14, 26);

  let y = 44;

  // 1. Project Overview
  y = addSectionHeading(doc, '1. Project Overview', y);
  y = addParagraph(doc, 'Category & Timeline', `${brief.overview.category} · ${brief.overview.timeline}`, y);
  y = addParagraph(doc, 'Project Description', brief.overview.description, y);
  y = addParagraph(doc, 'Target Audience', brief.overview.targetAudience, y);
  y = addParagraph(doc, 'Project Objectives', brief.overview.mainObjectives, y);
  y += 2;

  // 2. Project Scope
  y = addSectionHeading(doc, '2. Project Scope', y);
  autoTable(doc, {
    startY: y,
    head: [['Scope Status', 'Item', 'Details']],
    body: [
      ...brief.inScope.map((item) => ['In Scope', item.title, item.detail]),
      ...brief.outOfScope.map((item) => [
        'Not Yet Confirmed',
        item.title,
        item.detail,
      ]),
    ],
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [23, 32, 51] },
    headStyles: { fillColor: [99, 91, 255], textColor: 255 },
    margin: { left: 14, right: 14 },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;

  // 3. Functional Requirements
  y = addSectionHeading(doc, '3. Functional Requirements', y);
  autoTable(doc, {
    startY: y,
    head: [['ID', 'Requirement', 'Description', 'Priority', 'Status']],
    body: brief.functionalRequirements.map((fr) => [
      fr.code,
      fr.name,
      fr.description,
      fr.priority,
      fr.status,
    ]),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [23, 32, 51] },
    headStyles: { fillColor: [23, 32, 51], textColor: 255 },
    columnStyles: {
      0: { cellWidth: 18 },
      3: { cellWidth: 18 },
      4: { cellWidth: 28 },
    },
    margin: { left: 14, right: 14 },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;

  // 4. Non-Functional Requirements
  y = addSectionHeading(doc, '4. Non-Functional Requirements', y);
  autoTable(doc, {
    startY: y,
    head: [['Category', 'Specification', 'Status']],
    body: brief.nonFunctionalRequirements.map((nfr) => [
      nfr.category,
      nfr.specification,
      nfr.status,
    ]),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [23, 32, 51] },
    headStyles: { fillColor: [23, 32, 51], textColor: 255 },
    columnStyles: { 0: { cellWidth: 30 }, 2: { cellWidth: 32 } },
    margin: { left: 14, right: 14 },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;

  // 5. User Roles & Audience
  y = addSectionHeading(doc, '5. User Roles & Audience', y);
  autoTable(doc, {
    startY: y,
    head: [['Role', 'Responsibilities', 'Permissions', 'Status']],
    body: brief.userRoles.roles.map((r) => [
      r.role,
      r.responsibilities,
      r.permissions,
      r.status,
    ]),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [23, 32, 51] },
    headStyles: { fillColor: [23, 32, 51], textColor: 255 },
    margin: { left: 14, right: 14 },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;

  // 6. Project Features
  y = addSectionHeading(doc, '6. Project Features', y);
  autoTable(doc, {
    startY: y,
    head: [['Feature', 'Description', 'Priority', 'Status']],
    body: brief.features.map((f) => [
      f.name,
      f.description,
      f.priority,
      f.completed ? 'Completed' : 'Planned',
    ]),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [23, 32, 51] },
    headStyles: { fillColor: [23, 32, 51], textColor: 255 },
    margin: { left: 14, right: 14 },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;

  // 7. Technical Requirements
  y = addSectionHeading(doc, '7. Technical Requirements', y);
  autoTable(doc, {
    startY: y,
    head: [['Area', 'Details', 'Status']],
    body: brief.technicalRequirements.map((t) => [t.area, t.value, t.status]),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [23, 32, 51] },
    headStyles: { fillColor: [23, 32, 51], textColor: 255 },
    margin: { left: 14, right: 14 },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;

  // 8. Project Timeline
  y = addSectionHeading(doc, '8. Project Timeline', y);
  y = addParagraph(
    doc,
    'Expected Duration',
    brief.timelineSection.expectedDuration,
    y,
  );
  y = addParagraph(
    doc,
    'Milestones',
    brief.timelineSection.milestones.join(' · '),
    y,
  );
  y = addParagraph(doc, 'Deadlines', brief.timelineSection.deadlines, y);
  y += 2;

  // 9. Risks & Open Questions
  y = addSectionHeading(doc, '9. Risks & Open Questions', y);
  autoTable(doc, {
    startY: y,
    head: [['Type', 'Item', 'Details / Severity']],
    body: [
      ...brief.risksAndOpenQuestions.risks.map((r) => [
        `${r.level} Risk`,
        r.title,
        r.description,
      ]),
      ...brief.risksAndOpenQuestions.unresolvedRequirements.map((u) => [
        'Unresolved',
        u,
        'Needs confirmation before build',
      ]),
      ...brief.risksAndOpenQuestions.remainingQuestions.map((q) => [
        'Open Question',
        q,
        'Awaiting client input',
      ]),
      ...brief.risksAndOpenQuestions.assumptions.map((a) => [
        'Assumption',
        a,
        'Verify acceptance criteria',
      ]),
    ],
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [23, 32, 51] },
    headStyles: { fillColor: [23, 32, 51], textColor: 255 },
    margin: { left: 14, right: 14 },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;

  // 10. Deliverables Checklist
  y = addSectionHeading(doc, '10. Deliverables Checklist', y);
  autoTable(doc, {
    startY: y,
    head: [['Deliverable', 'Phase', 'Origin', 'Priority', 'Status']],
    body: brief.deliverables.map((d) => [
      d.title,
      d.phase,
      d.origin,
      d.priority,
      d.status,
    ]),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [23, 32, 51] },
    headStyles: { fillColor: [99, 91, 255], textColor: 255 },
    margin: { left: 14, right: 14 },
  });

  // Page numbers footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `BriefReady · ${brief.overview.projectName}`,
      14,
      pageHeight - 8,
    );
    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth - 14,
      pageHeight - 8,
      { align: 'right' },
    );
  }

  return doc;
}

export function downloadProjectBriefPdf(brief: GeneratedProjectBrief): string {
  const doc = buildProjectBriefPdfDocument(brief);
  const fileName = `${slugifyFileName(brief.overview.projectName)}-project-brief.pdf`;
  doc.save(fileName);
  return fileName;
}
