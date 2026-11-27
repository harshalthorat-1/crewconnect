'use client';

import React from 'react';
import {
  Cog,
  Droplets,
  Flame,
  HardHat,
  Shield,
  Sparkles,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';

export function DesignationIcon({
  name,
  className = 'h-4 w-4 text-[#475467]',
}: {
  name: string;
  className?: string;
}) {
  const lower = name.toLowerCase();
  if (lower.includes('electric')) return <HardHat className={className} />;
  if (lower.includes('tech')) return <Wrench className={className} />;
  if (lower.includes('weld')) return <Flame className={className} />;
  if (lower.includes('plumb')) return <Droplets className={className} />;
  if (lower.includes('operat')) return <Cog className={className} />;
  if (lower.includes('security')) return <Shield className={className} />;
  if (lower.includes('house')) return <Sparkles className={className} />;
  if (lower.includes('supervis')) return <UserCheck className={className} />;
  return <Users className={className} />;
}
