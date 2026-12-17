import { formatDate } from '../../utils/formatDate';
import { formatMoney } from '../../utils/money';

const getTitle = (source) => {
    switch (source.kind) {
        case 'report':
            return `Report ${formatDate(source.startDate)} - ${formatDate(source.endDate)}`;
        case 'budgets':
            return `Budgets ${source.month}/${source.year}`;
        case 'balance':
            return 'Balance';
        default:
            return 'Transactions';
    }
};

const getLabel = (row) => (row.date ? `${formatDate(row.date)} · ${row.label}` : row.label);

const getValue = (row) => {
    if (row.limit !== undefined) {
        return `${formatMoney(row.amount)} / ${formatMoney(row.limit)}`;
    }

    if (row.type) {
        return `${row.type === 'expense' ? '−' : '+'}${formatMoney(row.amount)}`;
    }

    return formatMoney(row.amount);
};

// The figures the server read from the database for an answer, so the user
// can check the AI's wording against them
function ChatSources({ sources }) {
    return sources.map((source, index) => (
        <details key={index} className="chat-source">
            <summary>{getTitle(source)}</summary>

            {source.rows.length === 0 ? (
                <p>No data.</p>
            ) : (
                <dl>
                    {source.rows.map((row, rowIndex) => (
                        <div key={rowIndex}>
                            <dt>{getLabel(row)}</dt>
                            <dd>{getValue(row)}</dd>
                        </div>
                    ))}
                </dl>
            )}
        </details>
    ));
}

export default ChatSources;
