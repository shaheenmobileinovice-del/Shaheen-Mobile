import React, { useState } from 'react';
import {
  Battery,
  BatteryCharging,
  Cable,
  Camera,
  Cpu,
  Headphones,
  MonitorSmartphone,
  PlugZap,
  Shield,
  Smartphone,
  Watch,
  Wrench,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function CategoryIcon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  switch (name) {
    case 'Shield':
      return <Shield className={className} />;
    case 'PlugZap':
      return <PlugZap className={className} />;
    case 'Cable':
      return <Cable className={className} />;
    case 'Headphones':
      return <Headphones className={className} />;
    case 'BatteryCharging':
      return <BatteryCharging className={className} />;
    case 'Watch':
      return <Watch className={className} />;
    case 'Battery':
      return <Battery className={className} />;
    case 'MonitorSmartphone':
      return <MonitorSmartphone className={className} />;
    case 'Cpu':
      return <Cpu className={className} />;
    case 'Camera':
      return <Camera className={className} />;
    case 'Wrench':
      return <Wrench className={className} />;
    default:
      return <Smartphone className={className} />;
  }
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'lazy' | 'eager';
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EAEFF5] text-[#0B1F3A]/60 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <Smartphone className="w-8 h-8 mb-1.5 opacity-60" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="text-[11px] font-medium px-3 text-center leading-tight line-clamp-2">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export const LOGO_URL = '/assets/aistudio/website_logo_51195f3a.png';
export const PROFILE_LOGO_URL = '/assets/aistudio/650119ed-a034-48a2-b13c-f1ef39b1012d_8c331c53.png';

export function ProfileAvatar({
  size = 'md',
  alt = 'Shaheen Mobile Center profile emblem',
  srcOverride,
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  alt?: string;
  srcOverride?: string;
}) {
  const { state } = useStore();
  const src = srcOverride || state.settings.profileImage || PROFILE_LOGO_URL;
  const isDefaultEmblem = src === PROFILE_LOGO_URL;
  const dims =
    size === 'xs'
      ? 'w-7 h-7'
      : size === 'sm'
      ? 'w-11 h-11'
      : size === 'lg'
      ? 'w-16 h-16'
      : 'w-14 h-14';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-black border border-amber-400/60 shadow-sm shrink-0 overflow-hidden ${
        isDefaultEmblem ? 'p-0.5' : ''
      } ${dims}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`w-full h-full ${isDefaultEmblem ? 'object-contain' : 'object-cover'}`}
      />
    </span>
  );
}

export function BrandLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span
      className={`inline-flex items-center shrink-0 whitespace-nowrap ${
        inverted ? 'bg-white rounded-xl p-1.5 shadow-sm' : ''
      }`}
    >
      <img
        src={LOGO_URL}
        alt="SHAHEEN MOBILE — Smart Choice, Better Technology"
        referrerPolicy="no-referrer"
        className={
          inverted
            ? 'h-16 w-auto max-w-[210px] object-contain rounded-lg block'
            : 'h-11 sm:h-14 w-auto max-w-[200px] object-contain block'
        }
      />
    </span>
  );
}
