import { FC } from 'react';
import { clsx } from 'clsx';
import { isVideoFile } from '@gitroom/helpers/utils/has.extension';

export const VideoOrImage: FC<{
  src: string;
  autoplay: boolean;
  isContain?: boolean;
  imageClassName?: string;
  videoClassName?: string;
}> = (props) => {
  const { src, autoplay, isContain, imageClassName, videoClassName } = props;
  if (isVideoFile(src)) {
    return (
      <video
        src={src}
        autoPlay={autoplay}
        controls
        playsInline
        className={clsx('w-full h-full object-contain bg-black', videoClassName)}
        muted={autoplay}
        loop={true}
        onClick={(e) => e.stopPropagation()}
      />
    );
  }
  return (
    <img
      className={clsx(
        isContain ? 'object-contain' : 'object-cover',
        'w-full h-full',
        imageClassName
      )}
      src={src}
    />
  );
};
