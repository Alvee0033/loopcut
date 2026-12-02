'use client';

import { FC } from 'react';
import clsx from 'clsx';

export const VideoFrame: FC<{
  url: string;
  autoplay?: boolean;
  controls?: boolean;
  muted?: boolean;
  className?: string;
}> = (props) => {
  const { url, autoplay, controls, muted, className } = props;
  const shouldPlay = !!autoplay || !!controls;
  const src = shouldPlay || url.includes('#') ? url : `${url}#t=0.1`;

  return (
    <video
      className={clsx(
        'w-full h-full rounded-[4px]',
        controls ? 'object-contain bg-black' : 'object-cover',
        className
      )}
      src={src}
      preload="metadata"
      controls={!!controls}
      autoPlay={!!autoplay}
      muted={muted ?? !!autoplay}
      playsInline
    />
  );
};
