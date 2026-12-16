import { formatAmount, formatDate, formatNumber } from '../utils/format.js';
import { PrintIcon } from './Icons.jsx';
import Modal from './Modal.jsx';
import '../styles/receipt.css';
import '../styles/void.css';

const formatTime = (value) =>
  new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

function Row({ label, value, strong = false }) {
  return (
    <div className={strong ? 'receipt-row receipt-row-strong' : 'receipt-row'}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

/*
 * A receipt for one purchase or one redemption, with a Print button.
 *   kind        -> 'purchase' | 'redemption'
 *   data        -> the purchase / redemption object from the API
 *   showBalance -> true only right after recording: list rows carry the member's
 *                  CURRENT balance, which would be wrong on an older receipt
 */
export default function ReceiptModal({ kind, data, showBalance = false, onClose }) {
  const isPurchase = kind === 'purchase';
  const number = `${isPurchase ? 'P' : 'R'}-${String(data.id).padStart(6, '0')}`;
  const hasBalance = showBalance && data.pointsBalance !== undefined && data.pointsBalance !== null;

  return (
    <Modal title="Receipt" onClose={onClose}>
      <div className="modal-body">
        <article className="receipt">
          <h3 className="receipt-brand">BeanPoints</h3>
          <p className="receipt-sub">{isPurchase ? 'Purchase receipt' : 'Reward redemption'}</p>

          {data.voided && (
            <>
              <p className="receipt-void">Void</p>
              {data.voidReason && <p className="receipt-void-note">{data.voidReason}</p>}
            </>
          )}

          <hr className="receipt-line" />
          <Row label="Receipt no." value={number} />
          <Row label="Date" value={formatDate(data.createdAt)} />
          <Row label="Time" value={formatTime(data.createdAt)} />
          <Row label="Member" value={data.memberName} />
          <hr className="receipt-line" />

          {isPurchase ? (
            <>
              <Row label="Amount paid" value={formatAmount(data.amount)} strong />
              <Row label="Points earned" value={`+${formatNumber(data.pointsEarned)}`} />
            </>
          ) : (
            <>
              <Row label="Reward" value={data.rewardName} />
              <Row label="Points spent" value={`-${formatNumber(data.pointsSpent)}`} strong />
            </>
          )}
          {hasBalance && <Row label="Points balance" value={formatNumber(data.pointsBalance)} />}

          <hr className="receipt-line" />
          <p className="receipt-thanks">Thank you for visiting!</p>
        </article>
      </div>

      <div className="modal-actions receipt-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Close
        </button>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          <PrintIcon size={16} /> Print
        </button>
      </div>
    </Modal>
  );
}