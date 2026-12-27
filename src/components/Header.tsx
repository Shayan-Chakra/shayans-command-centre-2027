import React from 'react';
import { LangCode, PlannerData, RouteId } from '../types/planner';
import { t } from '../utils/i18n';
import { IconMoon, IconSliders, IconSun } from './Icons';

const ROUTES: RouteId[] = [
  'today',
  'work',
  'calendar',
  'groceries',
  'self',
  'fitness',
  'notes',
  'money',
  'goals',
  'vision',
  'assistant',
];

interface HeaderProps {
  data: PlannerData;
  route: RouteId;
  savedFlash: boolean;
  onNavigate: (r: RouteId) => void;
  onOpenSettings: () => void;
  onChangeLang: (lang: LangCode) => void;
  onToggleTheme: () => void;
  onStartOwn: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  data,
  route,
  savedFlash,
  onNavigate,
  onOpenSettings,
  onChangeLang,
  onToggleTheme,
  onStartOwn,
}) => {
  const tr = t(data.settings.lang);
  const initial = (data.settings.name.trim()[0] || 'S').toUpperCase();

  return (
    <>
      <header className="hd">
        <div className="hd-in">
          <button
            type="button"
            className="me"
            aria-label={`Open settings for ${data.settings.name}`}
            onClick={onOpenSettings}
          >
            <span className="av">{initial}</span>
            <span className="me-name">{data.settings.name}</span>
          </button>

          <nav className="nav" aria-label="Sections">
            {ROUTES.map((r) => (
              <button
                key={r}
                type="button"
                className={route === r ? 'on' : ''}
                onClick={() => onNavigate(r)}
              >
                {tr.tabs[r]}
              </button>
            ))}
          </nav>

          <div className="tools">
            <span className={`saved${savedFlash ? ' fl' : ''}`}>{tr.saved}</span>
            <select
              className="lang-sel"
              aria-label="Language"
              value={data.settings.lang}
              onChange={(e) => onChangeLang(e.target.value as LangCode)}
            >
              <option value="en">EN</option>
              <option value="hi">हिं</option>
              <option value="es">ES</option>
            </select>
            <button
              type="button"
              className="ibtn"
              aria-label={
                data.settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              onClick={onToggleTheme}
            >
              {data.settings.theme === 'dark' ? <IconSun /> : <IconMoon />}
            </button>
            <button
              type="button"
              className="ibtn"
              aria-label="Settings"
              onClick={onOpenSettings}
            >
              <IconSliders />
            </button>
          </div>
        </div>
      </header>

      {data.settings.demo && (
        <div className="wrap" style={{ paddingBottom: 0 }}>
          <div id="note">
            <span>{tr.sampleBanner}</span>
            <button
              type="button"
              className="btn p sm"
              onClick={onStartOwn}
            >
              {tr.startMyOwn}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
