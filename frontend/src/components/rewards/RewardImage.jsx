import { useEffect, useState } from 'react';

import { GiftIcon } from './RewardIcons.jsx';

// The reward picture, or a coffee-coloured placeholder when there is no link
// or the link does not load (a broken image icon would look like a bug).
export default function RewardImage({ src, alt = '', className = '' }) {
  const [failed, setFailed] = useState(false);

  // A new link gets a fresh chance to load
  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className={`reward-image reward-image-empty ${className}`} role="img" aria-label={alt || 'No picture'}>
        <GiftIcon size={34} />
      </div>
    );
  }

  return (
    <img
      className={`reward-image ${className}`}
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}