const reportService = require('../services/reportService');
const { sendError } = require('../utils/httpError');

// GET /api/reports?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
const getReport = async (req, res) => {
    try {
        const report = await reportService.getReport(req.user.id, req.query);

        return res.status(200).json({
            message: 'Report retrieved successfully.',
            data: report
        });
    } catch (error) {
        return sendError(res, error, 'Report API');
    }
};

module.exports = {
    getReport
};
