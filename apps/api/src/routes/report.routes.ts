import { Router } from 'express';
import { ReportService } from '../services/report.service.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.get(
  '/export',
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    const { year, month } = req.query;

    if (!year || !month) {
      throw new AppError('Year and Month query parameters are required', 400, 'BAD_REQUEST');
    }

    const yearNum = parseInt(year as string, 10);
    const monthNum = parseInt(month as string, 10);

    if (isNaN(yearNum) || isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
      throw new AppError('Invalid Year or Month value', 400, 'BAD_REQUEST');
    }

    const buffer = await ReportService.generateMonthlyReport(req.user.id, yearNum, monthNum);

    const filename = `carbonwise-report-${yearNum}-${String(monthNum).padStart(2, '0')}.xlsx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.setHeader('Content-Length', buffer.length);
    res.end(buffer);
  })
);

export default router;
