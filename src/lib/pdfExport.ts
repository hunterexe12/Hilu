import { jsPDF } from 'jspdf';
import type { MonthlyReportSummary, CyclePrediction } from '../types';
import { formatPrettyDate } from '../utils/cycleEngine';

export function exportReportToPdf(
  report: MonthlyReportSummary,
  userName: string,
  prediction: CyclePrediction
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = 58;

  // Header band
  doc.setFillColor(247, 235, 238);
  doc.rect(0, 0, pageWidth, 128, 'F');

  doc.setFont('times', 'italic');
  doc.setFontSize(12);
  doc.setTextColor(130, 91, 126);
  doc.text('For Hilu Only', margin, 46);

  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(53, 36, 52);
  doc.text('Monthly Cycle Summary', margin, 78);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(92, 75, 91);
  doc.text(
    `Prepared for ${userName}  ·  ${formatPrettyDate(report.cycleStart)} – ${formatPrettyDate(report.cycleEnd)}`,
    margin,
    102
  );

  y = 166;

  // Key metrics grid
  const metrics = [
    { label: 'Cycle Duration', value: `${report.cycleDuration} days` },
    { label: 'Bleeding Duration', value: `${report.periodDuration} days` },
    { label: 'Overall Flow', value: report.averageBleeding },
    { label: 'Avg. Pain', value: report.averagePain ? `${report.averagePain}/10` : 'None logged' },
    { label: 'Avg. Energy', value: report.averageEnergy ? `${report.averageEnergy}/5` : '—' },
    { label: 'Avg. Sleep', value: report.averageSleep ? `${report.averageSleep}/5` : '—' },
  ];

  const colWidth = maxWidth / 3;
  metrics.forEach((metric, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = margin + col * colWidth;
    const my = y + row * 56;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(120, 103, 119);
    doc.text(metric.label, x, my);

    doc.setFont('times', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(53, 36, 52);
    doc.text(metric.value, x, my + 20);
  });

  y += 126;

  const drawRule = () => {
    doc.setDrawColor(230, 214, 220);
    doc.setLineWidth(1);
    doc.line(margin, y, pageWidth - margin, y);
    y += 26;
  };

  drawRule();

  // Plain language summary
  doc.setFont('times', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(53, 36, 52);
  doc.text('Cycle Overview', margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(70, 56, 70);
  const summaryLines = doc.splitTextToSize(report.summaryText, maxWidth);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 16 + 18;

  // Comparison
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(119, 106, 150);
  doc.text('Compared to previous cycle:', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(70, 56, 70);
  doc.text(report.deltaFromPrevious, margin + 158, y);
  y += 28;

  // Next predicted period
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(166, 92, 110);
  doc.text('Next estimated period:', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(70, 56, 70);
  const rangeText =
    prediction.nextPeriodRangeStart && prediction.nextPeriodRangeEnd
      ? `${formatPrettyDate(prediction.nextPeriodRangeStart)} – ${formatPrettyDate(prediction.nextPeriodRangeEnd)} (${prediction.confidenceLabel})`
      : report.nextPredictedPeriod;
  doc.text(rangeText, margin + 132, y);
  y += 30;

  drawRule();

  // Common symptoms
  doc.setFont('times', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(53, 36, 52);
  doc.text('Common Symptoms', margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(70, 56, 70);
  if (report.commonSymptoms.length === 0) {
    doc.text('No symptoms were logged during this cycle.', margin, y);
    y += 24;
  } else {
    report.commonSymptoms.forEach((s) => {
      doc.text(`• ${s.name} — logged ${s.count} ${s.count === 1 ? 'time' : 'times'}`, margin + 6, y);
      y += 17;
    });
    y += 10;
  }

  // Observations
  doc.setFont('times', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(53, 36, 52);
  doc.text('Observations', margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(70, 56, 70);
  report.observations.forEach((obs) => {
    const lines = doc.splitTextToSize(`• ${obs}`, maxWidth - 8);
    doc.text(lines, margin + 6, y);
    y += lines.length * 16 + 4;
  });

  // Footer disclaimer
  const footerY = doc.internal.pageSize.getHeight() - 56;
  doc.setDrawColor(230, 214, 220);
  doc.line(margin, footerY - 16, pageWidth - margin, footerY - 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 103, 119);
  const disclaimer =
    'Cycle estimates and pattern observations are for personal wellness reflection only. They are not medical diagnoses, do not confirm ovulation, and should not be used as contraception. Please consult a qualified healthcare professional for concerning symptoms.';
  doc.text(doc.splitTextToSize(disclaimer, maxWidth), margin, footerY);

  const safeDate = report.periodKey.replace(/[^0-9-]/g, '');
  doc.save(`for-hilu-only-report-${safeDate}.pdf`);
}
