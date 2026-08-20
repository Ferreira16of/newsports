import React from 'react';
import officialLogoImg from '../assets/images/official_logo.png';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ 
  size = 'md', 
  showText = true,
  className = '' 
}) => {
  const sizeMap = {
    sm: { icon: 'w-8 h-8', text: 'text-lg', sub: 'text-[9px]' },
    md: { icon: 'w-10 h-10', text: 'text-xl', sub: 'text-[10px]' },
    lg: { icon: 'w-16 h-16', text: 'text-2xl', sub: 'text-xs' },
    xl: { icon: 'w-24 h-24 sm:w-28 sm:h-28', text: 'text-3xl sm:text-4xl', sub: 'text-sm' }
  };

  const current = sizeMap[size];

  return (
    <div className={`flex items-center gap-3 group select-none ${className}`}>
      {/* Official NS Logo Image From Attachment */}
      <div className={`relative ${current.icon} shrink-0 rounded-2xl overflow-hidden shadow-xl shadow-emerald-950/70 border border-emerald-500/50 bg-[#061412] flex items-center justify-center transition-transform group-hover:scale-105 duration-200`}>
        <img
          src={officialLogoImg}
          alt="New Sports"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        {/* Subtle glowing ring overlay */}
        <div className="absolute inset-0 rounded-2xl border border-emerald-400/20 pointer-events-none" />
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className={`font-display font-black tracking-tight text-white uppercase ${current.text}`}>
              NEW <span className="text-emerald-400">SPORTS</span>
            </span>
          </div>
          <span className={`font-sans tracking-widest uppercase text-emerald-500 font-bold ${current.sub}`}>
            PORTAL & PLACARES AO VIVO
          </span>
        </div>
      )}
    </div>
  );
};
