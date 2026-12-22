// PDF generation for transaction receipts and statements.
import { jsPDF } from 'jspdf';
import type { Transaction, User } from './types';
import { formatDate, formatDateTime, titleCase, transactionTypeLabel } from './format';

// jsPDF's built-in fonts do not include the naira glyph, so PDFs use "NGN".
// Format a kobo amount as "NGN x,xxx.xx" for PDF output.
function pdfMoney(minorUnits: number | null | undefined): string {
  const value = Math.abs(minorUnits ?? 0) / 100;
  const formatted = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  return `NGN ${formatted}`;
}

// Draw the branded header band at the top of a PDF page.
function drawHeader(doc: jsPDF, title: string, subtitle: string) {
  doc.setFillColor(51, 167, 245);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('PaySplit', 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(title, 14, 21);
  doc.setTextColor(16, 24, 40);
  doc.setFontSize(9);
  doc.setTextColor(102, 112, 133);
  doc.text(subtitle, 196, 21, { align: 'right' });
}

// Draw a label/value row with a divider line.
function drawRow(doc: jsPDF, label: string, value: string, y: number, x = 14, width = 182) {
  doc.setDrawColor(234, 236, 240);
  doc.line(x, y + 2.5, x + width, y + 2.5);
  doc.setTextColor(102, 112, 133);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(label, x, y + 8);
  doc.setTextColor(16, 24, 40);
  doc.setFont('helvetica', 'bold');
  const lines = doc.splitTextToSize(value || '—', width * 0.58);
  doc.text(lines, x + width, y + 8, { align: 'right' });
  return y + 8 + (lines.length - 1) * 4.5 + 5;
}

// Build a single-transaction receipt PDF.
export function buildReceiptPdf(tx: Transaction, user: Pick<User, 'firstName' | 'lastName' | 'email'>): Blob {
  const doc = new jsPDF();
  drawHeader(doc, 'Transaction receipt', `Generated ${formatDate(new Date().toISOString(), 'short')}`);

  doc.setFontSize(22);
  doc.setTextColor(16, 24, 40);
  doc.setFont('helvetica', 'bold');
  doc.text(pdfMoney(tx.amount), 14, 48);
  doc.setFontSize(10);
  doc.setTextColor(102, 112, 133);
  doc.setFont('helvetica', 'normal');
  doc.text(titleCase(tx.status), 14, 56);

  doc.setFontSize(13);
  doc.setTextColor(16, 24, 40);
  doc.setFont('helvetica', 'bold');
  doc.text(tx.title || transactionTypeLabel(tx.type), 14, 70);

  let y = 78;
  y = drawRow(doc, 'Transaction reference', tx.reference, y);
  y = drawRow(doc, 'Transaction type', transactionTypeLabel(tx.type), y);
  y = drawRow(doc, 'Status', titleCase(tx.status), y);
  y = drawRow(doc, 'Date and time', formatDateTime(tx.createdAt), y);
  y = drawRow(doc, 'Source', 'PaySplit Salary Account', y);
  const destination =
    tx.recipient?.name || tx.destination?.name || (tx.direction === 'in' ? 'PaySplit Salary Account' : '—');
  y = drawRow(doc, 'Destination', destination, y);
  if (tx.recipient?.bankName) y = drawRow(doc, 'Bank', tx.recipient.bankName, y);
  if (tx.recipient?.maskedAccountNumber) y = drawRow(doc, 'Account number', tx.recipient.maskedAccountNumber, y);
  if (tx.category?.name) y = drawRow(doc, 'Category', tx.category.name, y);
  y = drawRow(doc, 'Amount', pdfMoney(tx.amount), y);
  y = drawRow(doc, 'Fee', pdfMoney(tx.fee || 0), y);
  if (tx.narration) y = drawRow(doc, 'Narration', tx.narration, y);
  if (tx.providerReference) y = drawRow(doc, 'Provider reference', tx.providerReference, y);
  if (tx.failureReason) y = drawRow(doc, 'Reason', tx.failureReason, y);

  doc.setFontSize(8);
  doc.setTextColor(152, 162, 179);
  doc.text(`Issued to ${user.firstName} ${user.lastName} (${user.email})`, 14, 285);
  doc.text('This receipt reflects the authoritative transaction record at the time of download.', 14, 290);
  return doc.output('blob');
}

// Build a multi-transaction statement PDF.
export function buildStatementPdf(
  transactions: Transaction[],
  user: Pick<User, 'firstName' | 'lastName' | 'email'>,
  meta: { from?: string; to?: string; filterLabel?: string },
): Blob {
  const doc = new jsPDF();
  const period =
    meta.from || meta.to
      ? `${meta.from ? formatDate(meta.from, 'short') : 'Beginning'} – ${meta.to ? formatDate(meta.to, 'short') : 'Today'}`
      : 'All time';
  drawHeader(doc, 'Account statement', period);

  doc.setTextColor(16, 24, 40);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`${user.firstName} ${user.lastName}`, 14, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(102, 112, 133);
  doc.text(user.email, 14, 47);
  if (meta.filterLabel) doc.text(`Filter: ${meta.filterLabel}`, 14, 52);

  let inflow = 0;
  let outflow = 0;
  transactions.forEach((t) => {
    if (t.status !== 'success') return;
    if (t.direction === 'in') inflow += t.amount;
    else outflow += t.amount;
  });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(16, 24, 40);
  doc.text(`Money in: ${pdfMoney(inflow)}`, 196, 42, { align: 'right' });
  doc.text(`Money out: ${pdfMoney(outflow)}`, 196, 47, { align: 'right' });

  let y = 64;
  const cols = { ref: 14, date: 54, desc: 86, type: 128, status: 156, amount: 196 };
  const drawTableHead = () => {
    doc.setFillColor(249, 250, 251);
    doc.rect(10, y - 5, 190, 8, 'F');
    doc.setFontSize(7.5);
    doc.setTextColor(102, 112, 133);
    doc.setFont('helvetica', 'bold');
    doc.text('REFERENCE', cols.ref, y);
    doc.text('DATE', cols.date, y);
    doc.text('DESCRIPTION', cols.desc, y);
    doc.text('TYPE', cols.type, y);
    doc.text('STATUS', cols.status, y);
    doc.text('AMOUNT', cols.amount, y, { align: 'right' });
    y += 8;
  };
  drawTableHead();

  const sorted = [...transactions].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  sorted.forEach((t) => {
    if (y > 275) {
      doc.addPage();
      y = 20;
      drawTableHead();
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(16, 24, 40);
    doc.text(t.reference.slice(0, 22), cols.ref, y);
    doc.setTextColor(71, 84, 103);
    doc.text(formatDate(t.createdAt, 'short'), cols.date, y);
    const desc = doc.splitTextToSize(t.title || transactionTypeLabel(t.type), 39)[0] || '—';
    doc.text(desc, cols.desc, y);
    const type = doc.splitTextToSize(transactionTypeLabel(t.type), 26)[0] || '—';
    doc.text(type, cols.type, y);
    doc.text(titleCase(t.status), cols.status, y);
    const sign = t.direction === 'in' ? '+' : '-';
    doc.setTextColor(t.direction === 'in' ? 3 : 16, t.direction === 'in' ? 152 : 24, t.direction === 'in' ? 85 : 40);
    doc.text(`${sign}${pdfMoney(t.amount).replace('NGN ', 'NGN ')}`, cols.amount, y, { align: 'right' });
    doc.setDrawColor(242, 244, 247);
    doc.line(10, y + 2.5, 200, y + 2.5);
    y += 7;
  });

  doc.setFontSize(8);
  doc.setTextColor(152, 162, 179);
  doc.text(
    `${transactions.length} transaction${transactions.length === 1 ? '' : 's'} listed. Amounts in Nigerian Naira (NGN). Totals reconcile with the listed records.`,
    14,
    288,
  );
  return doc.output('blob');
}
