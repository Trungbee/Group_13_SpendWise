const smsImportService = require('../services/smsImportService');
const { sendError } = require('../utils/httpError');

const scan = async (req, res) => {
    try {
        const result = await smsImportService.scanScreenshots(req.user.id, req.body);

        return res.status(200).json({
            message: 'Screenshots scanned. Nothing has been saved yet.',
            data: result
        });
    } catch (error) {
        return sendError(res, error, 'Scan SMS screenshots');
    }
};

const confirm = async (req, res) => {
    try {
        const result = await smsImportService.confirmImport(req.user.id, req.body);

        return res.status(201).json({
            message: `${result.created} transaction(s) added.`,
            data: result
        });
    } catch (error) {
        return sendError(res, error, 'Confirm SMS import');
    }
};

module.exports = { scan, confirm };
