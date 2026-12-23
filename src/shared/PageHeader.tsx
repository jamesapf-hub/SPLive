import type { ReactNode } from "react";
import { A11yBar, type A11yExtraTool } from "./A11yBar";
import type { A11yPrefs } from "./a11y";

interface PageHeaderProps {
  left?: ReactNode;
  center?: ReactNode;
  allowReadAloud?: boolean;
  onPrefsChange?: (prefs: A11yPrefs) => void;
  extraTools?: A11yExtraTool[];
  hideA11y?: boolean;
}

export function PageHeader({
  left,
  center,
  allowReadAloud = false,
  onPrefsChange,
  extraTools,
  hideA11y = false,
}: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-header-left">{left ?? <span />}</div>
      {center ? <div className="page-header-center">{center}</div> : <span />}
      {!hideA11y ? (
        <div className="page-header-right">
          <A11yBar
            allowReadAloud={allowReadAloud}
            onPrefsChange={onPrefsChange}
            extraTools={extraTools}
          />
        </div>
      ) : (
        <span />
      )}
    </header>
  );
}
