const crypto = require('crypto');

const smsImportModel = require('../models/smsImportModel');
const categoryModel = require('../models/categoryModel');
const transactionService = require('./transactionService');
const smsScanService = require('./smsScanService');
const { HttpError } = require('../utils/httpError');
const { isValidDate, toDateString } = require('../utils/dates');

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGES_PER_SCAN = 5;
const MAX_IMAGE_BASE64_LENGTH = 4 * 1024 * 1024; // about 3 MB of image data
const MAX_ITEMS_PER_CONFIRM = 50;

const getDailyLimit = () => {
    const limit = Number(process.env.SMS_SCAN_DAILY_LIMIT);

    return Number.isInteger(limit) && limit > 0 ? limit : 10;
};

// Same SMS => same fingerprint: user + type + amount + date + time (to the minute)
const makeFingerprint = (userId, type, amount, date, time) => {
    return crypto
        .createHash('sha256')
        .update(`${userId}|${type}|${Number(amount).toFixed(2)}|${date} ${time}`)
        .digest('hex');
};

const validateImages = (images) => {
    if (!Array.isArray(images) || images.length === 0) {
        throw new Error('Please choose at least one screenshot.');
    }

    if (images.length > MAX_IMAGES_PER_SCAN) {
        throw new Error(`You can scan at most ${MAX_IMAGES_PER_SCAN} screenshots at a time.`);
    }

    return images.map((image) => {
        if (
            !image ||
            !ALLOWED_MIME_TYPES.includes(image.mime_type) ||
            typeof image.data !== 'string' ||
            !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data)
        ) {
            throw new Error('Screenshots must be JPG, PNG or WebP images.');
        }

        if (image.data.length > MAX_IMAGE_BASE64_LENGTH) {
            throw new Error('A screenshot is too large. Please use a smaller image.');
        }

        return { mime_type: image.mime_type, data: image.data };
    });
};

// ---------- Step 1: scan ----------

const scanScreenshots = async (userId, body = {}) => {
    const images = validateImages(body.images);

    // The browser sends its local date so "Yesterday" resolves correctly
    const serverToday = toDateString(new Date());
    const today = isValidDate(body.today) ? body.today : serverToday;

    const limit = getDailyLimit();
    const used = await smsImportModel.getTodayUsage(userId);

    if (used + images.length > limit) {
        throw new HttpError(
            429,
            `Daily scan limit reached (${limit} screenshots per day). You have ${Math.max(limit - used, 0)} left today.`
        );
    }

    // Reserve the scans first so parallel requests cannot exceed the limit,
    // and give them back if the AI call fails
    await smsImportModel.addUsage(userId, images.length);

    let drafts;

    try {
        const categories = await categoryModel.findAll(null, false);
        drafts = await smsScanService.scanImages(images, categories, today);
    } catch (error) {
        await smsImportModel.addUsage(userId, -images.length);
        throw error;
    }

    const transactions = await markDuplicates(userId, drafts);

    const summary = {
        total: transactions.length,
        new: transactions.filter((t) => t.status === 'new').length,
        possible_duplicate: transactions.filter((t) => t.status === 'possible_duplicate').length,
        duplicate: transactions.filter((t) => t.status === 'duplicate').length
    };

    return {
        transactions,
        summary,
        scans_remaining: Math.max(limit - used - images.length, 0)
    };
};

// status:
//   new                 nothing like it saved yet
//   duplicate           this exact SMS (same amount, date and time) is already saved
//   possible_duplicate  same type, amount and date exists, but the time is unknown or differs
const markDuplicates = async (userId, drafts) => {
    const seen = new Set();
    const unique = [];

    // The same SMS can show up in two overlapping screenshots
    for (const draft of drafts) {
        const fingerprint = draft.time
            ? makeFingerprint(userId, draft.type, draft.amount, draft.date, draft.time)
            : null;

        if (fingerprint) {
            if (seen.has(fingerprint)) {
                continue;
            }

            seen.add(fingerprint);
        }

        unique.push({ ...draft, fingerprint });
    }

    const existing = await smsImportModel.findExistingFingerprints(
        userId,
        unique.map((d) => d.fingerprint).filter(Boolean)
    );

    const result = [];

    for (const draft of unique) {
        let status = 'new';

        if (draft.fingerprint && existing.has(draft.fingerprint)) {
            status = 'duplicate';
        } else if (draft.date) {
            const matches = await smsImportModel.countSameDayMatches(
                userId,
                draft.type,
                draft.amount,
                draft.date
            );

            if (matches > 0) {
                status = 'possible_duplicate';
            }
        }

        result.push({
            type: draft.type,
            amount: draft.amount,
            date: draft.date,
            time: draft.time,
            description: draft.description,
            category_id: draft.category_id,
            fingerprint: draft.fingerprint,
            status
        });
    }

    return result;
};

// ---------- Step 2: confirm ----------

// Checked here and not trusted from the client: the fingerprint is rebuilt
// from the SMS date/time the scan found, never from edited fields.
const confirmImport = async (userId, body = {}) => {
    const items = body.transactions;

    if (!Array.isArray(items) || items.length === 0) {
        throw new Error('Choose at least one transaction to add.');
    }

    if (items.length > MAX_ITEMS_PER_CONFIRM) {
        throw new Error(`You can add at most ${MAX_ITEMS_PER_CONFIRM} transactions at a time.`);
    }

    const prepared = [];

    for (const item of items) {
        const data = {
            type: item?.type,
            amount: item?.amount,
            category_id: item?.category_id,
            description: item?.description,
            transaction_date: item?.transaction_date
        };

        // Same rules as adding a transaction by hand
        transactionService.validateTransaction(data);
        await transactionService.validateCategory(Number(data.category_id), data.type);

        let smsDatetime = null;
        let fingerprint = null;

        // Source info from the scan: only kept if it is well-formed
        if (
            typeof item.sms_date === 'string' && isValidDate(item.sms_date) &&
            typeof item.sms_time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.sms_time) &&
            ['income', 'expense'].includes(item.sms_type) &&
            Number.isFinite(Number(item.sms_amount)) && Number(item.sms_amount) > 0
        ) {
            smsDatetime = `${item.sms_date} ${item.sms_time}:00`;
            fingerprint = makeFingerprint(
                userId,
                item.sms_type,
                item.sms_amount,
                item.sms_date,
                item.sms_time
            );
        }

        prepared.push({
            categoryId: Number(data.category_id),
            type: data.type,
            amount: Number(data.amount),
            description: data.description?.trim() || null,
            transactionDate: data.transaction_date,
            smsDatetime,
            fingerprint
        });
    }

    // The same SMS twice in one request counts once
    const seen = new Set();
    const toSave = prepared.filter((item) => {
        if (!item.fingerprint) return true;
        if (seen.has(item.fingerprint)) return false;
        seen.add(item.fingerprint);
        return true;
    });

    const { createdIds, skipped } = await smsImportModel.createMany(userId, toSave);

    return {
        created: createdIds.length,
        skipped_duplicates: skipped + (prepared.length - toSave.length)
    };
};

module.exports = {
    scanScreenshots,
    confirmImport,
    makeFingerprint
};
