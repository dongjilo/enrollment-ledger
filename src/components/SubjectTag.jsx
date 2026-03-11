import { useState, useRef, useEffect } from 'react';

export default function SubjectTag({ code, name, colorCls }) {
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0, align: 'center' });
  const tagRef = useRef(null);
  const hideTimer = useRef(null);
  const copyTimer = useRef(null);

  const computePos = () => {
    if (!tagRef.current) return;
    const rect = tagRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const vw = window.innerWidth;
    const align = centerX < 100 ? 'left' : centerX > vw - 100 ? 'right' : 'center';
    setPos({ x: centerX, y: rect.top, align });
  };

  const showTooltip = () => {
    clearTimeout(hideTimer.current);
    computePos();
    setTooltipVisible(true);
  };

  const hideTooltip = () => {
    hideTimer.current = setTimeout(() => setTooltipVisible(false), 80);
  };

  const handleClick = () => {
    navigator.clipboard?.writeText(code).catch(() => {
      const ta = Object.assign(document.createElement('textarea'), {
        value: code, style: 'position:fixed;opacity:0',
      });
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
    setCopied(true);
    computePos();
    setTooltipVisible(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1200);
  };

  useEffect(() => () => {
    clearTimeout(hideTimer.current);
    clearTimeout(copyTimer.current);
  }, []);

  const tooltipText = copied ? 'Copied!' : name || null;

  return (
    <>
      <span
        ref={tagRef}
        onClick={handleClick}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        className={`mono text-xs font-medium px-2 py-0.5 border rounded-md cursor-pointer select-none transition-opacity ${colorCls}`}
      >
        {code}
      </span>

      {tooltipVisible && tooltipText && (
        <TooltipPortal
          x={pos.x} y={pos.y} align={pos.align}
          onMouseEnter={() => clearTimeout(hideTimer.current)}
          onMouseLeave={hideTooltip}
          highlight={copied}
        >
          {tooltipText}
        </TooltipPortal>
      )}
    </>
  );
}

function TooltipPortal({ x, y, align, children, onMouseEnter, onMouseLeave, highlight }) {
  const style = {
    position: 'fixed',
    top: y - 8,
    transform: `translateY(-100%) ${align === 'center' ? 'translateX(-50%)' :
      align === 'right' ? 'translateX(-100%)' : ''
      }`,
    left: x,
    zIndex: 9999,
    pointerEvents: 'none',
  };

  return (
    <div style={style} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
      <div className={`
        text-white text-xs font-medium
        px-2.5 py-1.5 rounded-lg shadow-lg
        whitespace-nowrap max-w-xs
        pointer-events-none animate-fade-in
        transition-colors
        ${highlight ? 'bg-green-700' : 'bg-slate-900'}
      `}>
        {children}
        <div className="absolute left-1/2 -translate-x-1/2 top-full border-4 border-transparent border-t-slate-900" />
      </div>
    </div>
  );
}
