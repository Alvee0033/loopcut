'use client';

export const Logo = () => {
  return (
    <div className="mt-[6px] flex flex-col items-center gap-[4px] select-none">
      <img
        src="/loopcut-logo.png"
        alt="LoopCut"
        width={44}
        height={44}
        className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-[10px] object-contain"
        style={{ imageRendering: 'pixelated' }}
      />
      <span className="text-[11px] font-bold tracking-tight leading-none">
        <span className="text-[#FFFFFF]">Loop</span>
        <span className="text-[#C084FC]">Cut</span>
      </span>
    </div>
  );
};
