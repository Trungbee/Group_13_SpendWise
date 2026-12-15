import { useEffect, useState } from 'react';
import { scanScreenshots, confirmImport } from '../services/smsImportService';
import { getCategories } from '../services/categoryService';
import { compressImage } from '../utils/compressImage';

const MAX_FILES = 5;

// Local date as YYYY-MM-DD (not UTC), so "Yesterday" in a screenshot resolves correctly
const localToday = () => new Date().toLocaleDateString('en-CA');

const STATUS_LABELS = {
    new: { text: 'New', color: '#15803d', background: '#dcfce7' },
    possible_duplicate: { text: 'Possible duplicate', color: '#b45309', background: '#fef3c7' },
    duplicate: { text: 'Already added', color: '#475569', background: '#e2e8f0' }
};

function SmsImportModal({ onClose, onSuccess }) {
    // 'select' = choose screenshots, 'review' = check what the AI found
    const [step, setStep] = useState('select');

    const [files, setFiles] = useState([]);
    const [consent, setConsent] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const [categories, setCategories] = useState([]);
    const [rows, setRows] = useState([]);
    const [summary, setSummary] = useState(null);
    const [scansRemaining, setScansRemaining] = useState(null);

    useEffect(() => {
        getCategories()
            .then((response) => setCategories(response.data || []))
            .catch(() => setCategories([]));
    }, []);

    const handleFiles = (event) => {
        const chosen = Array.from(event.target.files || []);

        setError('');

        if (chosen.length > MAX_FILES) {
            setError(`Please choose at most ${MAX_FILES} screenshots.`);
            setFiles(chosen.slice(0, MAX_FILES));
            return;
        }

        setFiles(chosen);
    };

    const handleScan = async () => {
        setError('');

        try {
            setScanning(true);

            const images = await Promise.all(files.map(compressImage));
            const response = await scanScreenshots(images, localToday());
            const { transactions, summary: found, scans_remaining } = response.data;

            setSummary(found);
            setScansRemaining(scans_remaining);

            setRows(
                transactions.map((item, index) => ({
                    id: index,
                    // Original values from the SMS, kept for the duplicate check
                    sms_type: item.type,
                    sms_amount: item.amount,
                    sms_date: item.date,
                    sms_time: item.time,
                    // Editable values
                    type: item.type,
                    amount: String(item.amount),
                    transaction_date: item.date || '',
                    category_id: item.category_id ? String(item.category_id) : '',
                    description: item.description || '',
                    status: item.status,
                    // Only brand-new rows start ticked
                    selected: item.status === 'new'
                }))
            );

            setStep('review');
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Could not scan the screenshots. Please try again.'
            );
        } finally {
            setScanning(false);
        }
    };

    const updateRow = (id, changes) => {
        setRows((previous) =>
            previous.map((row) => {
                if (row.id !== id) return row;

                const next = { ...row, ...changes };

                // A category belongs to one type
                if (changes.type && changes.type !== row.type) {
                    next.category_id = '';
                }

                return next;
            })
        );
    };

    const selectedRows = rows.filter((row) => row.selected);

    const rowProblem = (row) => {
        if (!row.transaction_date) return 'Add a date';
        if (!row.category_id) return 'Choose a category';
        if (!(Number(row.amount) > 0)) return 'Amount must be above zero';
        return '';
    };

    const handleSave = async () => {
        setError('');

        const problem = selectedRows.map(rowProblem).find(Boolean);

        if (problem) {
            setError(`Please complete the selected rows: ${problem.toLowerCase()}.`);
            return;
        }

        try {
            setSaving(true);

            const response = await confirmImport(
                selectedRows.map((row) => ({
                    type: row.type,
                    amount: Number(row.amount),
                    category_id: Number(row.category_id),
                    description: row.description,
                    transaction_date: row.transaction_date,
                    sms_type: row.sms_type,
                    sms_amount: row.sms_amount,
                    sms_date: row.sms_date,
                    sms_time: row.sms_time
                }))
            );

            const { created, skipped_duplicates } = response.data;

            onSuccess(
                skipped_duplicates > 0
                    ? `${created} transaction(s) added. ${skipped_duplicates} skipped because they already exist.`
                    : `${created} transaction(s) added.`
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not save the transactions. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    const formatAmountLabel = (amount) =>
        new Intl.NumberFormat('vi-VN').format(Number(amount) || 0);

    return (
        <div style={styles.overlay}>
            <div style={styles.modal}>
                <h2 style={styles.title}>Import from SMS screenshots</h2>

                {error && <p style={styles.error}>{error}</p>}

                {step === 'select' && (
                    <>
                        <p style={styles.text}>
                            Choose up to {MAX_FILES} screenshots of bank SMS. An AI reads
                            them and suggests transactions. Nothing is saved until you
                            confirm.
                        </p>

                        <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleFiles}
                            disabled={scanning}
                        />

                        {files.length > 0 && (
                            <p style={styles.hint}>{files.length} screenshot(s) selected.</p>
                        )}

                        <label style={styles.consent}>
                            <input
                                type="checkbox"
                                checked={consent}
                                onChange={(e) => setConsent(e.target.checked)}
                            />
                            <span>
                                I understand my screenshots are sent to Google&apos;s AI
                                service (free tier, which may use them to improve its
                                products). I have hidden account numbers and balances I
                                don&apos;t want to share. Images are not stored by SpendWise.
                            </span>
                        </label>

                        <div style={styles.actions}>
                            <button style={styles.cancelButton} onClick={onClose}>
                                Cancel
                            </button>
                            <button
                                style={styles.primaryButton}
                                onClick={handleScan}
                                disabled={!consent || files.length === 0 || scanning}
                            >
                                {scanning ? 'Scanning...' : 'Scan'}
                            </button>
                        </div>
                    </>
                )}

                {step === 'review' && summary && (
                    <>
                        {summary.total === 0 ? (
                            <p style={styles.text}>
                                No transactions were found in the screenshot(s). Try a
                                clearer image that shows the full message.
                            </p>
                        ) : (
                            <p style={styles.text}>
                                Found {summary.total} transaction(s): {summary.new} new
                                {summary.possible_duplicate > 0 &&
                                    `, ${summary.possible_duplicate} possible duplicate`}
                                {summary.duplicate > 0 &&
                                    `, ${summary.duplicate} already added`}
                                . Check them, edit if needed, then add.
                            </p>
                        )}

                        {rows.map((row) => {
                            const label = STATUS_LABELS[row.status];
                            const isDuplicate = row.status === 'duplicate';
                            const problem = row.selected ? rowProblem(row) : '';

                            return (
                                <div
                                    key={row.id}
                                    style={{
                                        ...styles.row,
                                        opacity: isDuplicate ? 0.6 : 1
                                    }}
                                >
                                    <div style={styles.rowTop}>
                                        <label style={styles.rowCheck}>
                                            <input
                                                type="checkbox"
                                                checked={row.selected}
                                                disabled={isDuplicate}
                                                onChange={(e) =>
                                                    updateRow(row.id, { selected: e.target.checked })
                                                }
                                            />
                                            <strong>
                                                {row.type === 'expense' ? '−' : '+'}
                                                {formatAmountLabel(row.amount)} ₫
                                            </strong>
                                            {row.sms_time && (
                                                <span style={styles.hint}>at {row.sms_time}</span>
                                            )}
                                        </label>

                                        <span
                                            style={{
                                                ...styles.badge,
                                                color: label.color,
                                                backgroundColor: label.background
                                            }}
                                        >
                                            {label.text}
                                        </span>
                                    </div>

                                    {row.status === 'possible_duplicate' && (
                                        <p style={styles.warning}>
                                            A transaction with the same type, amount and date
                                            already exists. Tick it only if this is a different one.
                                        </p>
                                    )}

                                    <div style={styles.fields}>
                                        <select
                                            value={row.type}
                                            onChange={(e) => updateRow(row.id, { type: e.target.value })}
                                            disabled={isDuplicate}
                                            style={styles.input}
                                        >
                                            <option value="expense">Expense</option>
                                            <option value="income">Income</option>
                                        </select>

                                        <input
                                            type="number"
                                            min="0"
                                            step="any"
                                            value={row.amount}
                                            onChange={(e) => updateRow(row.id, { amount: e.target.value })}
                                            disabled={isDuplicate}
                                            style={styles.input}
                                            aria-label="Amount"
                                        />

                                        <input
                                            type="date"
                                            value={row.transaction_date}
                                            onChange={(e) =>
                                                updateRow(row.id, { transaction_date: e.target.value })
                                            }
                                            disabled={isDuplicate}
                                            style={styles.input}
                                            aria-label="Date"
                                        />

                                        <select
                                            value={row.category_id}
                                            onChange={(e) => updateRow(row.id, { category_id: e.target.value })}
                                            disabled={isDuplicate}
                                            style={styles.input}
                                            aria-label="Category"
                                        >
                                            <option value="">Select category</option>
                                            {categories
                                                .filter((c) => c.type === row.type)
                                                .map((c) => (
                                                    <option key={c.id} value={String(c.id)}>
                                                        {c.name}
                                                    </option>
                                                ))}
                                        </select>

                                        <input
                                            type="text"
                                            value={row.description}
                                            maxLength={255}
                                            placeholder="Description"
                                            onChange={(e) => updateRow(row.id, { description: e.target.value })}
                                            disabled={isDuplicate}
                                            style={{ ...styles.input, gridColumn: '1 / -1' }}
                                        />
                                    </div>

                                    {problem && <p style={styles.problem}>{problem}</p>}
                                </div>
                            );
                        })}

                        {scansRemaining !== null && (
                            <p style={styles.hint}>
                                Scans left today: {scansRemaining}
                            </p>
                        )}

                        <div style={styles.actions}>
                            <button
                                style={styles.cancelButton}
                                onClick={() => {
                                    setStep('select');
                                    setError('');
                                }}
                                disabled={saving}
                            >
                                Back
                            </button>
                            <button
                                style={styles.primaryButton}
                                onClick={handleSave}
                                disabled={selectedRows.length === 0 || saving}
                            >
                                {saving
                                    ? 'Adding...'
                                    : `Add ${selectedRows.length} selected`}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

const styles = {
    overlay: {
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '20px',
        zIndex: 1000
    },
    modal: {
        backgroundColor: 'white',
        padding: '25px',
        borderRadius: '10px',
        width: '100%',
        maxWidth: '760px',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxSizing: 'border-box'
    },
    title: { marginTop: 0, marginBottom: '15px' },
    text: { color: '#334155', lineHeight: 1.5 },
    hint: { color: '#64748b', fontSize: '13px' },
    error: { color: '#dc2626', marginBottom: '15px' },
    consent: {
        display: 'flex',
        gap: '10px',
        alignItems: 'flex-start',
        marginTop: '15px',
        fontSize: '13px',
        color: '#475569',
        lineHeight: 1.4
    },
    row: {
        border: '1px solid #e2e8f0',
        borderRadius: '8px',
        padding: '12px',
        marginBottom: '10px'
    },
    rowTop: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '10px'
    },
    rowCheck: { display: 'flex', alignItems: 'center', gap: '8px' },
    badge: {
        fontSize: '12px',
        fontWeight: 600,
        padding: '3px 9px',
        borderRadius: '999px',
        whiteSpace: 'nowrap'
    },
    warning: { color: '#b45309', fontSize: '13px', margin: '8px 0 0' },
    problem: { color: '#dc2626', fontSize: '13px', margin: '8px 0 0' },
    fields: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: '8px',
        marginTop: '10px'
    },
    input: {
        padding: '8px',
        border: '1px solid #cbd5e1',
        borderRadius: '5px',
        boxSizing: 'border-box',
        width: '100%'
    },
    actions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '10px',
        marginTop: '20px'
    },
    cancelButton: {
        padding: '10px 18px',
        backgroundColor: '#e2e8f0',
        border: 'none',
        borderRadius: '5px',
        cursor: 'pointer'
    },
    primaryButton: {
        padding: '10px 18px',
        backgroundColor: '#2563eb',
        color: 'white',
        border: 'none',
        borderRadius: '5px',
        cursor: 'pointer'
    }
};

export default SmsImportModal;
