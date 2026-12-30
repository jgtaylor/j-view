import { Film, Music, Tv } from 'lucide-react';
import { useState } from 'react';
import { MediaItem } from '../types/vesper';

interface MediaPosterProps {
  item: MediaItem;
  aspect?: 'poster' | 'square' | 'landscape';
  className?: string;
}

export function MediaPoster({ item, aspect = 'poster', className = '' }: MediaPosterProps) {
  const [failed, setFailed] = useState(false);

  const aspectClass =
    aspect === 'square'
      ? 'aspect-square'
      : aspect === 'landscape'
      ? 'aspect-video'
      : 'aspect-[3/4]';

  const TypeIcon = item.type === 'series' ? Tv : item.type === 'music' ? Music : Film;

  if (item.imageUrl && !failed) {
    return (
      <div className={`relative overflow-hidden rounded-lg bg-[#171B22] ${aspectClass} ${className}`}>
        <img
          src={item.imageUrl}
          alt={item.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        {item.watchedProgress > 0 && item.watchedProgress < 100 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/50">
            <div
              className="h-full bg-[#E5A93B]"
              style={{ width: `${item.watchedProgress}%` }}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-lg border border-[#20252F] p-4 ${aspectClass} ${className}`}
      style={{
        background: `linear-gradient(155deg, ${item.accentTint} 0%, #101318 78%)`,
      }}
    >
      <div className="flex items-center justify-between text-[#94A3B8]">
        <TypeIcon className="h-4 w-4 opacity-75" strokeWidth={1.6} />
        <span className="font-mono text-[11px] tabular-nums opacity-75">{item.year}</span>
      </div>
      <div>
        <p className="font-display text-lg font-semibold leading-tight tracking-tight text-[#F1F5F9]">
          {item.title}
        </p>
        <p className="mt-1 truncate text-xs text-[#94A3B8]">{item.directorOrArtist}</p>
      </div>
      {item.watchedProgress > 0 && item.watchedProgress < 100 && (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-black/50">
          <div className="h-full bg-[#E5A93B]" style={{ width: `${item.watchedProgress}%` }} />
        </div>
      )}
    </div>
  );
}
