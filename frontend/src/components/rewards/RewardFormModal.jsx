import { useState } from 'react';

import { createReward, updateReward } from '../../api/rewardsApi.js';
import { FormField } from '../FormField.jsx';
import Modal from '../Modal.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import RewardImage from './RewardImage.jsx';

const isLink = (value) => /^https?:\/\/\S+$/i.test(value);

// Add mode: no `reward`.  Edit mode: pass the reward to change.
export default function RewardFormModal({ reward, onClose, onSaved }) {
  const isEdit = Boolean(reward);

  const [form, setForm] = useState({
    name: reward?.name ?? '',
    pointsCost: reward ? String(reward.pointsCost) : '',
    description: reward?.description ?? '',
    imageUrl: reward?.imageUrl ?? '',
    active: reward?.active ?? true,
  });
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    // Points: digits only, so "2a5" can never be typed
    const next = name === 'pointsCost' ? value.replace(/\D/g, '').slice(0, 7) : value;

    setForm((current) => ({ ...current, [name]: next }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
    if (alert) setAlert('');
  };

  const validate = () => {
    const found = {};
    const name = form.name.trim();
    const cost = Number(form.pointsCost);
    const image = form.imageUrl.trim();

    if (!name) found.name = 'Reward name is required';
    else if (name.length > 100) found.name = 'Reward name cannot exceed 100 characters';

    if (!form.pointsCost || cost < 1) found.pointsCost = 'Enter a points cost greater than zero';
    else if (cost > 1000000) found.pointsCost = 'Points cost cannot exceed 1,000,000';

    if (form.description.length > 500) found.description = 'Description cannot exceed 500 characters';
    if (image && !isLink(image)) found.imageUrl = 'Image link must start with http:// or https://';

    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      pointsCost: Number(form.pointsCost),
      imageUrl: form.imageUrl.trim(),
    };

    setSaving(true);
    setAlert('');

    try {
      const saved = isEdit
        ? await updateReward(reward.id, { ...payload, active: form.active })
        : await createReward(payload);
      onSaved(saved, isEdit);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else setAlert(getErrorMessage(err, 'Could not save the reward. Please try again.'));
      setSaving(false);
    }
  };

  const previewLink = form.imageUrl.trim();

  return (
    <Modal title={isEdit ? 'Edit Reward' : 'Add Reward'} onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {alert && (
            <div className="form-alert" role="alert">
              {alert}
            </div>
          )}

          <FormField
            label="Reward Name *"
            id="reward-name"
            name="name"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
            placeholder="Free Coffee (M)"
            maxLength={100}
            autoComplete="off"
            disabled={saving}
          />

          <FormField
            label="Points Cost *"
            id="reward-cost"
            name="pointsCost"
            inputMode="numeric"
            value={form.pointsCost}
            onChange={handleChange}
            error={errors.pointsCost}
            placeholder="250"
            autoComplete="off"
            disabled={saving}
          />

          <div className="field">
            <label htmlFor="reward-desc">Description</label>
            <textarea
              id="reward-desc"
              name="description"
              className={errors.description ? 'input input-error textarea' : 'input textarea'}
              value={form.description}
              onChange={handleChange}
              placeholder="Optional. A short line shown on the reward card."
              rows={3}
              maxLength={500}
              disabled={saving}
            />
            {errors.description && <p className="field-error">{errors.description}</p>}
          </div>

          <FormField
            label="Image Link"
            id="reward-image"
            name="imageUrl"
            type="url"
            value={form.imageUrl}
            onChange={handleChange}
            error={errors.imageUrl}
            hint="Optional. Paste a link to a picture (https://...)."
            placeholder="https://example.com/coffee.jpg"
            autoComplete="off"
            disabled={saving}
          />

          {previewLink && isLink(previewLink) && (
            <RewardImage src={previewLink} alt="Preview" className="reward-image-preview" />
          )}

          {isEdit && (
            <label className="check-row">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
                disabled={saving}
              />
              <span>
                Active
                <small>Inactive rewards cannot be redeemed but keep their history.</small>
              </span>
            </label>
          )}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Reward'}
          </button>
        </div>
      </form>
    </Modal>
  );
}