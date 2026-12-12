import { formatDate } from '../../utils/format.js';

const titleCase = (text = '') => text.charAt(0) + text.slice(1).toLowerCase();

export default function InvitesTable({ invites, onRevoke, onCreate }) {
  if (invites.length === 0) {
    return (
      <div className="table-empty">
        <p>No invites yet. Create one to bring a team member on board.</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={onCreate}>
          Create Invite
        </button>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Role</th>
            <th>Status</th>
            <th>Created By</th>
            <th>Created</th>
            <th>Expires</th>
            <th>Used By</th>
            <th className="col-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {invites.map((invite) => (
            <tr key={invite.id}>
              <td>{titleCase(invite.role)}</td>
              <td>
                <span className={`pill pill-${invite.status.toLowerCase()}`}>{titleCase(invite.status)}</span>
              </td>
              <td>{invite.createdByName || '—'}</td>
              <td className="muted">{formatDate(invite.createdAt)}</td>
              <td className="muted">{formatDate(invite.expiresAt)}</td>
              <td>{invite.usedByName || <span className="muted">—</span>}</td>
              <td className="col-right">
                {/* Only a code that is still unused can be revoked */}
                {invite.status === 'ACTIVE' ? (
                  <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => onRevoke(invite)}>
                    Revoke
                  </button>
                ) : (
                  <span className="muted">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}