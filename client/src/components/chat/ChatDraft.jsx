import { useEffect, useState } from 'react';
import { getCategories } from '../../services/categoryService';
import { createTransaction } from '../../services/transactionService';
import { formatMoney } from '../../utils/money';

// A transaction suggested by the assistant. Nothing is saved until the user
// presses Save, which uses the same API as the Transactions page.
function ChatDraft({ draft, onSaved }) {
    const [form, setForm] = useState({
        type: draft.type,
        amount: String(draft.amount),
        transaction_date: draft.date || '',
        category_id: draft.category_id ? String(draft.category_id) : '',
        description: draft.description || ''
    });
    const [categories, setCategories] = useState([]);

    // 'editing' | 'saving' | 'saved' | 'discarded'
    const [status, setStatus] = useState('editing');
    const [error, setError] = useState('');

    useEffect(() => {
        getCategories()
            .then((response) => setCategories(response.data || []))
            .catch(() => setError('Could not load the categories.'));
    }, []);

    const update = (changes) => setForm((previous) => ({ ...previous, ...changes }));

    const handleSave = async (event) => {
        event.preventDefault();
        setError('');
        setStatus('saving');

        try {
            await createTransaction({
                ...form,
                amount: Number(form.amount),
                category_id: Number(form.category_id)
            });

            setStatus('saved');
            onSaved();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not save the transaction. Please try again.'
            );
            setStatus('editing');
        }
    };

    if (status === 'saved') {
        return (
            <p className="chat-draft-result saved">
                Saved: {form.description || form.type}, {formatMoney(form.amount)}
            </p>
        );
    }

    if (status === 'discarded') {
        return <p className="chat-draft-result">Discarded.</p>;
    }

    return (
        <form className="chat-draft" onSubmit={handleSave}>
            <strong>New transaction (not saved yet)</strong>

            <div className="chat-draft-fields">
                <select
                    value={form.type}
                    aria-label="Type"
                    // A category belongs to one type
                    onChange={(event) => update({ type: event.target.value, category_id: '' })}
                >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                </select>

                <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={form.amount}
                    aria-label="Amount"
                    onChange={(event) => update({ amount: event.target.value })}
                />

                <input
                    type="date"
                    required
                    value={form.transaction_date}
                    aria-label="Date"
                    onChange={(event) => update({ transaction_date: event.target.value })}
                />

                <select
                    required
                    value={form.category_id}
                    aria-label="Category"
                    onChange={(event) => update({ category_id: event.target.value })}
                >
                    <option value="">Select category</option>
                    {categories
                        .filter((category) => category.type === form.type)
                        .map((category) => (
                            <option key={category.id} value={String(category.id)}>
                                {category.name}
                            </option>
                        ))}
                </select>

                <input
                    type="text"
                    className="wide"
                    maxLength={255}
                    value={form.description}
                    placeholder="Description"
                    aria-label="Description"
                    onChange={(event) => update({ description: event.target.value })}
                />
            </div>

            {error && <p className="chat-error" role="alert">{error}</p>}

            <div className="chat-draft-actions">
                <button
                    type="button"
                    className="chat-secondary"
                    onClick={() => setStatus('discarded')}
                    disabled={status === 'saving'}
                >
                    Discard
                </button>
                <button type="submit" className="chat-primary" disabled={status === 'saving'}>
                    {status === 'saving' ? 'Saving...' : 'Save'}
                </button>
            </div>
        </form>
    );
}

export default ChatDraft;
