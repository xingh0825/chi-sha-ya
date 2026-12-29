import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface HoverCollapsibleProps {
  label: string;
  summary?: string;
  children: ReactNode;
}

export function HoverCollapsible({ label, summary, children }: HoverCollapsibleProps) {
  const panelId = useId();
  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [hasFocusInside, setHasFocusInside] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const leaveTimerRef = useRef<number | null>(null);

  const isOpen = isHovered || isPinned || hasFocusInside;

  const clearLeaveTimer = () => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearLeaveTimer();
  }, []);

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    if (isOpen) {
      el.removeAttribute('inert');
    } else {
      el.setAttribute('inert', '');
    }
  }, [isOpen]);

  const handleMouseEnter = () => {
    clearLeaveTimer();
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    clearLeaveTimer();
    leaveTimerRef.current = window.setTimeout(() => {
      setIsHovered(false);
    }, 160);
  };

  const handleTogglePin = () => {
    clearLeaveTimer();
    if (isOpen && isPinned) {
      setIsPinned(false);
      setIsHovered(false);
      setHasFocusInside(false);
    } else if (isOpen && !isPinned) {
      setIsPinned(true);
    } else {
      setIsPinned(true);
    }
  };

  const handleFocusCapture = () => {
    clearLeaveTimer();
    if (containerRef.current && innerRef.current?.contains(document.activeElement)) {
      setHasFocusInside(true);
    }
  };

  const handleBlurCapture = () => {
    window.setTimeout(() => {
      if (!innerRef.current?.contains(document.activeElement)) {
        setHasFocusInside(false);
      }
    }, 0);
  };

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={handleTogglePin}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-subtle/60 sm:px-5"
      >
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="flex min-w-0 items-center gap-2">
          {summary && (
            <span className="truncate text-xs text-ink-muted tabular-nums">{summary}</span>
          )}
          <ChevronDown
            className={`size-4 shrink-0 text-ink-muted transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-ink-soft' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      <div
        id={panelId}
        data-open={isOpen}
        aria-hidden={!isOpen}
        className="collapsible-content"
      >
        <div ref={innerRef} className="collapsible-inner">
          <div className="border-t border-line/70 px-4 pt-3.5 pb-4 sm:px-5">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
