import type { ReactNode } from 'react';
import { useShelby } from '../store';

interface ScreenHeaderProps {
  title: string;
  sub?: string;
  actions?: ReactNode;
  showBack?: boolean;
}

/**
 * One header for every non-cockpit screen: BACK on the left, identity in the
 * middle, screen-specific actions on the right. The back stack lives in the
 * store, so this stays a pure render.
 */
export function ScreenHeader({ title, sub, actions, showBack = true }: ScreenHeaderProps) {
  const back = useShelby((s) => s.back);

  return (
    <div className="screen-head">
      <div className="screen-head-left">
        {showBack && (
          <button className="btn back-btn" onClick={back} title="Back (Esc)">
            <svg width="9" height="9" viewBox="0 0 9 9" fill="none" aria-hidden>
              <path
                d="M5.5 1.5 L2 4.5 L5.5 7.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Back
          </button>
        )}
        <div className="screen-head-text">
          <div className="screen-title">{title}</div>
          {sub && <div className="screen-sub">{sub}</div>}
        </div>
      </div>
      {actions && <div className="row screen-actions">{actions}</div>}
    </div>
  );
}
