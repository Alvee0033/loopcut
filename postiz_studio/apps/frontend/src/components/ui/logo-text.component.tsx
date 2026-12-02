import React from 'react';

export const LogoTextComponent = () => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/loopcut-logo.png"
        alt="LoopCut"
        width={36}
        height={36}
        className="w-[36px] h-[36px] rounded-[8px] object-contain"
        style={{ imageRendering: 'pixelated' }}
      />
      <span className="text-[20px] font-bold tracking-tight leading-none">
        <span className="text-[#FFFFFF]">Loop</span>
        <span className="text-[#C084FC]">Cut</span>
      </span>
    </div>
  );
};
