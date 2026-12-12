import { formatDate, initialsOf, timeAgo } from '../../utils/format.js';

const titleCase = (text = '') => text.charAt(0) + text.slice(1).toLowerCase();

export default function StaffTable({ staff, busyId, onRoleChange, onDeactivate, onActivate }) {
  if (staff.length === 0) return <p className="panel-empty">No staff accounts yet.</p>;

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Status</th>
            <th>Last Login</th>
            <th>Joined</th>
            <th className="col-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {staff.map((person) => {
            const isOwner = person.role === 'OWNER';
            const busy = busyId === person.id;

            return (
              <tr key={person.id} className={person.active ? '' : 'row-inactive'}>
                <td>
                  <div className="member-cell">
                    <span className="avatar avatar-sm">{initialsOf(person.fullName)}</span>
                    <span className="staff-name">
                      <strong>{person.fullName}</strong>
                      <small className="muted">{person.email}</small>
                    </span>
                  </div>
                </td>

                <td>
                  {isOwner ? (
                    <span className="role-pill role-owner">Owner</span>
                  ) : (
                    // The OWNER role can't be given or changed, so only these two are offered
                    <select
                      className="select role-select"
                      value={person.role}
                      onChange={(event) => onRoleChange(person, event.target.value)}
                      disabled={busy}
                      aria-label={`Role for ${person.fullName}`}
                    >
                      <option value="MANAGER">Manager</option>
                      <option value="STAFF">Staff</option>
                    </select>
                  )}
                </td>

                <td>
                  <span className={person.active ? 'pill pill-active' : 'pill pill-inactive'}>
                    {person.active ? 'Active' : 'Inactive'}
                  </span>
                </td>

                <td className="muted">{person.lastLoginAt ? timeAgo(person.lastLoginAt) : 'Never'}</td>
                <td className="muted">{formatDate(person.createdAt)}</td>

                <td className="col-right">
                  {isOwner ? (
                    <span className="muted">{titleCase(person.role)}</span>
                  ) : person.active ? (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => onDeactivate(person)}
                      disabled={busy}
                    >
                      Deactivate
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onActivate(person)}
                      disabled={busy}
                    >
                      {busy ? 'Saving...' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}