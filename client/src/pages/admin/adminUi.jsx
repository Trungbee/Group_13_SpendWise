// Small display pieces shared by the admin pages.
// Status is never shown by color alone: every badge has an icon and a word.

export function StatusBadge({ active, activeLabel = 'Active', inactiveLabel = 'Disabled' }) {
    return (
        <span className={`admin-badge ${active ? 'is-good' : 'is-muted'}`}>
            <span aria-hidden="true">{active ? '●' : '○'}</span>
            {active ? activeLabel : inactiveLabel}
        </span>
    );
}

export function RoleBadge({ role }) {
    return (
        <span className={`admin-badge ${role === 'admin' ? 'is-admin' : 'is-plain'}`}>
            {role === 'admin' ? 'Admin' : 'User'}
        </span>
    );
}

