import { SproutIcon } from './Icons.jsx';

export default function Logo({ size = 'md' }) {
  return (
    <div className={`logo logo-${size}`}>
      <SproutIcon size={size === 'lg' ? 34 : 24} />
      <span>BeanPoints</span>
    </div>
  );
}