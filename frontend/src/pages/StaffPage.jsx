import { useEffect, useState } from 'react';

import { fetchInvites, fetchStaff, revokeInvite, setStaffActive, updateStaffRole } from '../api/staffApi.js';
import ConfirmModal from '../components/ConfirmModal.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import { PlusIcon } from '../components/members/MemberIcons.jsx';
import CreateInviteModal from '../components/staff/CreateInviteModal.jsx';
import InvitesTable from '../components/staff/InvitesTable.jsx';
import StaffTable from '../components/staff/StaffTable.jsx';
import { getErrorMessage } from '../utils/errors.js';
import '../styles/members.css';
// rewards.css holds the shared dialog (.modal) and red button styles
import '../styles/rewards.css';
import '../styles/staff.css';

const titleCase = (text = '') => text.charAt(0) + text.slice(1).toLowerCase();

export default function StaffPage() {
  const [tab, setTab] = useState('team');
  const [staff, setStaff] = useState(null);
  const [invites, setInvites] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [busyId, setBusyId] = useState(null);
  const [flash, setFlash] = useState('');
  const [alert, setAlert] = useState('');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [confirm, setConfirm] = useState(null); // { kind: 'deactivate' | 'revoke', target }

  useEffect(() => {
    let cancelled = false;
    setError('');

    // Both lists load together so the tab counts are right from the start
    Promise.all([fetchStaff(), fetchInvites()])
      .then(([staffData, inviteData]) => {
        if (cancelled) return;
        setStaff(staffData);
        setInvites(inviteData);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load staff.'));
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!flash) return undefined;
    const timer = setTimeout(() => setFlash(''), 4000);
    return () => clearTimeout(timer);
  }, [flash]);

  const replaceStaff = (saved) => setStaff((current) => current.map((item) => (item.id === saved.id ? saved : item)));

  const handleRoleChange = async (person, role) => {
    setBusyId(person.id);
    setAlert('');

    try {
      replaceStaff(await updateStaffRole(person.id, role));
      setFlash(`${person.fullName} is now ${titleCase(role)}.`);
    } catch (err) {
      setAlert(getErrorMessage(err, 'Could not change the role.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleActivate = async (person) => {
    setBusyId(person.id);
    setAlert('');

    try {
      replaceStaff(await setStaffActive(person.id, true));
      setFlash(`${person.fullName} can log in again.`);
    } catch (err) {
      setAlert(getErrorMessage(err, 'Could not activate this account.'));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDeactivate = async () => {
    const person = confirm.target;
    replaceStaff(await setStaffActive(person.id, false));
    setConfirm(null);
    setFlash(`${person.fullName} was deactivated and signed out.`);
  };

  const confirmRevoke = async () => {
    const invite = confirm.target;
    await revokeInvite(invite.id);
    setInvites((current) => current.map((item) => (item.id === invite.id ? { ...item, status: 'REVOKED' } : item)));
    setConfirm(null);
    setFlash('Invite revoked.');
  };

  const refreshInvites = () => {
    fetchInvites()
      .then(setInvites)
      .catch(() => {});
  };

  const activeInvites = invites ? invites.filter((invite) => invite.status === 'ACTIVE').length : 0;

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1>Staff</h1>
          <p>Manage your team and invite new members to join</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setInviteOpen(true)}>
          <PlusIcon size={16} /> Create Invite
        </button>
      </div>

      {flash && (
        <div className="flash" role="status">
          <span>{flash}</span>
        </div>
      )}

      {alert && (
        <div className="form-alert" role="alert">
          {alert}
        </div>
      )}

      {error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : !staff || !invites ? (
        <div className="skeleton skeleton-table" />
      ) : (
        <>
          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'team'}
              className={tab === 'team' ? 'tab is-active' : 'tab'}
              onClick={() => setTab('team')}
            >
              Team ({staff.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'invites'}
              className={tab === 'invites' ? 'tab is-active' : 'tab'}
              onClick={() => setTab('invites')}
            >
              Invites{activeInvites > 0 ? ` (${activeInvites} active)` : ''}
            </button>
          </div>

          <section className="card table-card">
            {tab === 'team' ? (
              <StaffTable
                staff={staff}
                busyId={busyId}
                onRoleChange={handleRoleChange}
                onDeactivate={(person) => setConfirm({ kind: 'deactivate', target: person })}
                onActivate={handleActivate}
              />
            ) : (
              <InvitesTable
                invites={invites}
                onRevoke={(invite) => setConfirm({ kind: 'revoke', target: invite })}
                onCreate={() => setInviteOpen(true)}
              />
            )}
          </section>
        </>
      )}

      {inviteOpen && <CreateInviteModal onClose={() => setInviteOpen(false)} onCreated={refreshInvites} />}

      {confirm?.kind === 'deactivate' && (
        <ConfirmModal
          title="Deactivate account?"
          confirmLabel="Deactivate"
          busyLabel="Deactivating..."
          danger
          onConfirm={confirmDeactivate}
          onClose={() => setConfirm(null)}
        >
          <strong>{confirm.target.fullName}</strong> will be signed out everywhere and can no longer log in. You can
          activate the account again at any time.
        </ConfirmModal>
      )}

      {confirm?.kind === 'revoke' && (
        <ConfirmModal
          title="Revoke invite?"
          confirmLabel="Revoke"
          busyLabel="Revoking..."
          danger
          onConfirm={confirmRevoke}
          onClose={() => setConfirm(null)}
        >
          This {titleCase(confirm.target.role)} invite code will stop working immediately.
        </ConfirmModal>
      )}
    </>
  );
}