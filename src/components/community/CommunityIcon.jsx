import {
  HeartPulse, Brain, Activity, Sparkles, Droplets, Stethoscope, Users, Heart,
  Shield, Apple, Baby, Bone, Eye, Pill, Moon, Dumbbell,
} from 'lucide-react';
import { COMMUNITY_ACCENTS } from '@/lib/community/directory';

const ICONS = {
  HeartPulse, Brain, Activity, Sparkles, Droplets, Stethoscope, Users, Heart,
  Shield, Apple, Baby, Bone, Eye, Pill, Moon, Dumbbell,
};

/** Round emblem for a community: uploaded image when set, otherwise the chosen icon on its accent colour. */
export function CommunityIcon({ community, size = 64 }) {
  const accent = COMMUNITY_ACCENTS[community.accentColor] || COMMUNITY_ACCENTS.green;
  const Icon = ICONS[community.icon] || Users;
  return (
    <div
      className="rounded-full flex items-center justify-center overflow-hidden shrink-0"
      style={{ width: size, height: size, backgroundColor: accent.bg }}
    >
      {community.iconUrl ? (
        <img src={community.iconUrl} alt="" className="w-full h-full object-cover" />
      ) : (
        <Icon
          aria-hidden="true"
          strokeWidth={1.6}
          style={{ width: size * 0.55, height: size * 0.55, color: accent.color }}
        />
      )}
    </div>
  );
}
