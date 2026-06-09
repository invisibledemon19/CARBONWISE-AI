import ExcelJS from 'exceljs';
import { prisma } from '../db/db.js';
import { EMISSION_FACTORS } from '../constants/emissionFactors.js';
import { Category } from '@cw/types';

export class ReportService {
  static async generateMonthlyReport(userId: string, year: number, month: number): Promise<Buffer> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    // 1. Gather all data for that month
    const logs = await prisma.emissionLog.findMany({
      where: {
        userId,
        loggedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { loggedAt: 'desc' },
    });

    const goals = await prisma.goal.findMany({
      where: {
        userId,
        startDate: { gte: startDate },
        endDate: { lte: endDate },
      },
    });

    const insights = await prisma.insight.findMany({
      where: {
        userId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    // Compute aggregates
    const categoryTotals: Record<Category, number> = {
      TRANSPORT: 0,
      ENERGY: 0,
      DIET: 0,
      SHOPPING: 0,
    };
    let totalCO2Kg = 0;
    for (const log of logs) {
      const cat = log.category as Category;
      categoryTotals[cat] = parseFloat((categoryTotals[cat] + log.co2Kg).toFixed(4));
      totalCO2Kg += log.co2Kg;
    }

    // 2. Initialize ExcelJS Workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CarbonWise AI';
    workbook.lastModifiedBy = 'CarbonWise AI';
    workbook.created = new Date();
    workbook.modified = new Date();

    // COLOR THEME (Greens)
    const headerFill: ExcelJS.Fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1B4332' }, // Dark Green
    };
    const accentFill: ExcelJS.Fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD8F3DC' }, // Soft Mint
    };
    const whiteFont = { color: { argb: 'FFFFFFFF' }, bold: true, name: 'Segoe UI' };
    const boldFont = { bold: true, name: 'Segoe UI' };
    const normalFont = { name: 'Segoe UI' };

    // --- SHEET 1: SUMMARY ---
    const summarySheet = workbook.addWorksheet('Summary');
    summarySheet.views = [{ showGridLines: true }];

    summarySheet.getCell('A1').value = 'CarbonWise AI - Monthly Report';
    summarySheet.getCell('A1').font = { size: 16, bold: true, color: { argb: 'FF1B4332' }, name: 'Segoe UI' };
    summarySheet.getCell('A2').value = `Reporting Period: ${startDate.toLocaleString('default', { month: 'long' })} ${year}`;
    summarySheet.getCell('A2').font = { italic: true, name: 'Segoe UI' };

    // Add aggregate statistics table
    summarySheet.getCell('A4').value = 'Emission Breakdown';
    summarySheet.getCell('A4').font = { size: 12, bold: true, name: 'Segoe UI' };
    summarySheet.getCell('A4').fill = accentFill;

    summarySheet.getCell('A5').value = 'Category';
    summarySheet.getCell('B5').value = 'Total Emissions (kg CO2e)';
    summarySheet.getCell('A5').font = boldFont;
    summarySheet.getCell('B5').font = boldFont;

    const categoriesList: { name: string; key: Category }[] = [
      { name: 'Transportation', key: 'TRANSPORT' },
      { name: 'Household Energy', key: 'ENERGY' },
      { name: 'Dietary Lifecycle', key: 'DIET' },
      { name: 'Retail Shopping', key: 'SHOPPING' },
    ];

    let rowIdx = 6;
    for (const cat of categoriesList) {
      summarySheet.getCell(`A${rowIdx}`).value = cat.name;
      summarySheet.getCell(`B${rowIdx}`).value = categoryTotals[cat.key];
      summarySheet.getCell(`A${rowIdx}`).font = normalFont;
      summarySheet.getCell(`B${rowIdx}`).font = normalFont;
      summarySheet.getCell(`B${rowIdx}`).numFmt = '#,##0.00';
      rowIdx++;
    }

    // Totals row
    summarySheet.getCell(`A${rowIdx}`).value = 'Total Carbon Footprint';
    summarySheet.getCell(`B${rowIdx}`).value = totalCO2Kg;
    summarySheet.getCell(`A${rowIdx}`).font = boldFont;
    summarySheet.getCell(`B${rowIdx}`).font = boldFont;
    summarySheet.getCell(`B${rowIdx}`).numFmt = '#,##0.00';
    summarySheet.getCell(`A${rowIdx}`).border = { top: { style: 'thin' }, bottom: { style: 'double' } };
    summarySheet.getCell(`B${rowIdx}`).border = { top: { style: 'thin' }, bottom: { style: 'double' } };

    // Goal Summary Section
    rowIdx += 2;
    summarySheet.getCell(`A${rowIdx}`).value = 'Goals Active This Month';
    summarySheet.getCell(`A${rowIdx}`).font = { size: 12, bold: true, name: 'Segoe UI' };
    summarySheet.getCell(`A${rowIdx}`).fill = accentFill;
    rowIdx++;

    summarySheet.getCell(`A${rowIdx}`).value = 'Goal ID';
    summarySheet.getCell(`B${rowIdx}`).value = 'Target Reduction (%)';
    summarySheet.getCell(`C${rowIdx}`).value = 'Start Date';
    summarySheet.getCell(`D${rowIdx}`).value = 'End Date';
    summarySheet.getCell(`E${rowIdx}`).value = 'Status';
    ['A', 'B', 'C', 'D', 'E'].forEach(col => {
      summarySheet.getCell(`${col}${rowIdx}`).font = boldFont;
    });
    rowIdx++;

    if (goals.length === 0) {
      summarySheet.getCell(`A${rowIdx}`).value = 'No goals set for this period.';
      summarySheet.getCell(`A${rowIdx}`).font = normalFont;
      rowIdx++;
    } else {
      for (const g of goals) {
        summarySheet.getCell(`A${rowIdx}`).value = g.id;
        summarySheet.getCell(`B${rowIdx}`).value = g.targetReductionPercent / 100;
        summarySheet.getCell(`B${rowIdx}`).numFmt = '0%';
        summarySheet.getCell(`C${rowIdx}`).value = g.startDate.toISOString().split('T')[0];
        summarySheet.getCell(`D${rowIdx}`).value = g.endDate.toISOString().split('T')[0];
        summarySheet.getCell(`E${rowIdx}`).value = g.status;
        
        ['A', 'B', 'C', 'D', 'E'].forEach(col => {
          summarySheet.getCell(`${col}${rowIdx}`).font = normalFont;
        });
        rowIdx++;
      }
    }

    summarySheet.getColumn('A').width = 25;
    summarySheet.getColumn('B').width = 25;
    summarySheet.getColumn('C').width = 15;
    summarySheet.getColumn('D').width = 15;
    summarySheet.getColumn('E').width = 15;

    // --- SHEET 2: DETAILED EMISSION LOGS ---
    const logsSheet = workbook.addWorksheet('Activity Logs');
    logsSheet.views = [{ showGridLines: true }];

    logsSheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Category', key: 'category', width: 15 },
      { header: 'Activity Type', key: 'activity', width: 25 },
      { header: 'Logged Quantity', key: 'quantity', width: 15 },
      { header: 'Unit', key: 'unit', width: 10 },
      { header: 'CO2 Equivalent (kg)', key: 'co2', width: 20 },
      { header: 'Notes', key: 'notes', width: 30 },
    ];

    // Format headers
    logsSheet.getRow(1).eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = whiteFont;
      cell.alignment = { horizontal: 'center' };
    });

    for (const log of logs) {
      const factors = EMISSION_FACTORS[log.category as Category];
      const detail = factors ? factors[log.activityKey] : null;
      const activityName = detail ? detail.name : log.activityKey;
      const unit = detail ? detail.unit : '';

      const row = logsSheet.addRow({
        date: log.loggedAt.toISOString().split('T')[0],
        category: log.category,
        activity: activityName,
        quantity: log.quantity,
        unit: unit,
        co2: log.co2Kg,
        notes: log.notes || '-',
      });

      row.getCell('co2').numFmt = '#,##0.00';
      row.getCell('quantity').numFmt = '#,##0.00';
      row.eachCell((cell) => {
        cell.font = normalFont;
      });
    }

    // --- SHEET 3: AI INSIGHTS ---
    const insightsSheet = workbook.addWorksheet('AI Insights');
    insightsSheet.views = [{ showGridLines: true }];

    insightsSheet.columns = [
      { header: 'Date Generated', key: 'date', width: 15 },
      { header: 'Weekly Challenge Title', key: 'challenge', width: 25 },
      { header: 'Weekly Challenge Description', key: 'desc', width: 50 },
      { header: 'Est. CO2 Savings (kg)', key: 'savings', width: 20 },
    ];

    insightsSheet.getRow(1).eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = whiteFont;
      cell.alignment = { horizontal: 'center' };
    });

    for (const ins of insights) {
      const row = insightsSheet.addRow({
        date: ins.createdAt.toISOString().split('T')[0],
        challenge: ins.weeklyChallengeTitle,
        desc: ins.weeklyChallengeDesc,
        savings: ins.weeklyChallengeCO2Savings,
      });
      row.getCell('savings').numFmt = '#,##0.00';
      row.eachCell((cell) => {
        cell.font = normalFont;
      });
    }

    return (await workbook.xlsx.writeBuffer()) as unknown as Buffer;
  }
}
