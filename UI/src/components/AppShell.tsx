// src/components/AppShell.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './AppShell.css';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft } from '@fortawesome/free-solid-svg-icons';
import {
  logout,
  selectMenus,
  selectRoleName,
  selectShowLocalName,
  selectTenantName,
  selectUserName,
  setShowLocalName,
} from '../store/userSlice';
import { normalize, toRoute } from '../utils/routeMap';

const AppShellContext = createContext(false);

export const useInsideAppShell = (): boolean => useContext(AppShellContext);

// Menu label -> icon file name (without extension) in /HomeScreenIcons/PNG
const ICON_MAP: Record<string, string> = {
  'modify screening': 'modify screening',
  'modify screening information': 'modify screening',
  'modify patient information': 'modify patient information',
  'clinical evaluvation': 'Clinical Evaluvation',
  'clinical evaluation': 'Clinical Evaluation',
};

const DEFAULT_ICON = 'Patient Registration';

export const resolveMenuIcon = (menu?: string): string => {
  const raw = (menu || '').trim();
  if (!raw) return DEFAULT_ICON;
  return ICON_MAP[raw.toLowerCase()] || raw;
};

export const isPatientsMenu = (menu?: string, url?: string): boolean =>
  (menu || '').trim().toLowerCase() === 'modify patient information' ||
  normalize(url || '') === normalize('/PatientEdit');

const isModifyScreeningMenu = (menu?: string): boolean => {
  const key = (menu || '').trim().toLowerCase();
  return key === 'modify screening' || key === 'modify screening information';
};

export const handleIconError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const el = e.currentTarget;
  if (
    !el.dataset.fallbackApplied &&
    !el.src.includes(encodeURIComponent(DEFAULT_ICON)) &&
    !el.src.includes(DEFAULT_ICON)
  ) {
    el.dataset.fallbackApplied = 'true';
    el.src = `/HomeScreenIcons/PNG/${DEFAULT_ICON}.png`;
  } else {
    el.style.visibility = 'hidden';
  }
};

const HomeNavIcon: React.FC = () => (
  <svg
    className="rci-nav-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#d27cb2"
    strokeWidth="1.35"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 10.5L12 3l9 7.5" />
    <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
  </svg>
);

const ModifyScreeningIcon: React.FC<{ className: string }> = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    strokeWidth="1.35"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path
      d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"
      stroke="#f59c5b"
    />
    <path
      d="M17.5 3.5a2.121 2.121 0 0 1 3 3L11 16l-4 1 1-4 9.5-9.5z"
      stroke="#d27cb2"
    />
  </svg>
);

const PatientsEditIcon: React.FC<{ className: string }> = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    strokeWidth="1.35"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="10" cy="7.5" r="3.5" stroke="#f59c5b" />
    <path
      d="M3.5 19.5c0-3.1 2.9-5.2 6.5-5.2 1.15 0 2.2.22 3.1.62"
      stroke="#d27cb2"
    />
    <path
      d="M18.2 13.8a1.55 1.55 0 0 1 2.2 2.2l-4.9 4.9-2.8.65.65-2.8 4.85-4.95z"
      stroke="#d27cb2"
    />
  </svg>
);

export const renderMenuIcon = (
  menu: string | undefined,
  url: string | undefined,
  className: string
) => {
  if (isPatientsMenu(menu, url)) {
    return <PatientsEditIcon className={className} />;
  }
  if (isModifyScreeningMenu(menu)) {
    return <ModifyScreeningIcon className={className} />;
  }
  return (
    <img
      src={`/HomeScreenIcons/PNG/${resolveMenuIcon(menu)}.png`}
      onError={handleIconError}
      alt=""
      className={className}
    />
  );
};

// Maps sub-routes to their parent top-level menu route so sidebar highlighting stays accurate
const SUBROUTE_TO_MENU_ROUTE: Record<string, string> = {
  '/homepage': '/homepage',
  '/create-outreach-clinic': '/homepage',
  '/outreach-clinic-info': '/homepage',
  '/editoutreachclinic': '/homepage',
  '/questionnairesetup': '/homepage',
  '/resource-planning': '/homepage',
  '/resource-allocation': '/homepage',
  '/success-message': '/homepage',
  '/success-messageedit': '/homepage',
  '/patientregistrationsearch': '/patientregistrationsearch',
  '/newscreeningenrollment': '/patientregistrationsearch',
  '/participantdetails': '/patientregistrationsearch',
  '/familypersonaldetails': '/patientregistrationsearch',
  '/familymedicaldetails': '/patientregistrationsearch',
  '/medicalomenhealthdetails': '/patientregistrationsearch',
  '/diseasespecificdetails': '/patientregistrationsearch',
  '/successmessagepatient': '/patientregistrationsearch',
  '/successmessageprfinal': '/patientregistrationsearch',
  '/patientsearchpage': '/patientsearchpage',
  '/diseasespecificdetailsscreening': '/patientsearchpage',
  '/successmessagescreeningfinal': '/patientsearchpage',
  '/clinicsearchpage': '/clinicsearchpage',
  '/clinicaldetails': '/clinicsearchpage',
  '/diseasespecificdetailsclinical': '/clinicsearchpage',
  '/examinationscreen': '/clinicsearchpage',
  '/oralexaminationpage': '/clinicsearchpage',
  '/patientview': '/clinicsearchpage',
  '/successmessageclinicalfinal': '/clinicsearchpage',
  '/usermanagement': '/usermanagement',
  '/create-new-user': '/usermanagement',
  '/edit-user-management': '/usermanagement',
  '/reports': '/reports',
  '/modifypatientsearchpage': '/modifypatientsearchpage',
  '/modifypatientsearchpageprefill': '/modifypatientsearchpageprefill',
  '/modifypatientprefill': '/modifypatientsearchpageprefill',
  '/successmessagemodifyfinal': '/modifypatientsearchpage',
  '/patientedit': '/patientedit',
};

const getActiveRouteKey = (pathname: string): string => {
  const normalized = normalize(pathname).toLowerCase();
  return SUBROUTE_TO_MENU_ROUTE[normalized] || normalized;
};

interface AppShellProps {
  children: React.ReactNode;
}

const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();

  const menus = useSelector(selectMenus) || [];
  const tenantName = useSelector(selectTenantName);
  const roleName = useSelector(selectRoleName);
  const userNameFromState = useSelector(selectUserName);
  const showLocalName = useSelector(selectShowLocalName);
  const userName = showLocalName
    ? localStorage.getItem('userName') || userNameFromState
    : userNameFromState;

  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState(false);
  const [isAccountDrawerOpen, setIsAccountDrawerOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('appTheme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem('appTheme', theme);
    } catch {
      /* ignore storage errors */
    }
  }, [theme]);

  useEffect(() => {
    return () => {
      document.documentElement.removeAttribute('data-theme');
    };
  }, []);

  const visibleMenus = menus.filter((m) => !isPatientsMenu(m?.menu, m?.url));
  const patientsMenu = menus.find((m) => isPatientsMenu(m?.menu, m?.url));

  const activeRouteKey = getActiveRouteKey(location.pathname);
  const isHomeActive = activeRouteKey === '/responsive-cancer-institute';

  const closeDrawers = () => {
    setIsNavDrawerOpen(false);
    setIsAccountDrawerOpen(false);
  };

  useEffect(() => {
    closeDrawers();
  }, [location.pathname]);

  useEffect(() => {
    if (!isNavDrawerOpen && !isAccountDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDrawers();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isNavDrawerOpen, isAccountDrawerOpen]);

  const handleNavigate = (url: string) => {
    closeDrawers();
    navigate(toRoute(url));
  };

  const handleHomeClick = () => {
    closeDrawers();
    navigate('/responsive-cancer-institute');
  };

  const handleLogout = () => {
    closeDrawers();
    localStorage.removeItem('token');
    dispatch(setShowLocalName(false));
    dispatch(logout());
    navigate('/');
  };

  const isMenuActive = (url: string): boolean => {
    const target = normalize(toRoute(url)).toLowerCase();
    return target === activeRouteKey;
  };

  const anyDrawerOpen = isNavDrawerOpen || isAccountDrawerOpen;

  return (
    <AppShellContext.Provider value={true}>
      <div className="rci-shell">
        <div
          className={`rci-backdrop ${anyDrawerOpen ? 'is-open' : ''}`}
          onClick={closeDrawers}
          aria-hidden={!anyDrawerOpen}
        />

        {/* Persistent Sidebar on Web (>= 992px) / Slide-over Drawer on Mobile */}
        <aside
          className={`rci-sidebar ${isNavDrawerOpen ? 'is-open' : ''}`}
          aria-label="Primary Navigation"
        >
          <div
            className="rci-sidebar-brand"
            onClick={handleHomeClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleHomeClick();
              }
            }}
          >
            <img
              src="/assets/Curable - logo.png"
              alt="Curable"
              className="rci-sidebar-logo"
            />
            <span className="rci-sidebar-wordmark">Curable</span>
          </div>

          <div className="rci-sidebar-mobile-top">
            <button
              type="button"
              className="rci-drawer-back"
              onClick={() => setIsNavDrawerOpen(false)}
            >
              <FontAwesomeIcon icon={faChevronLeft} />
              <span>Back</span>
            </button>
            <span className="rci-drawer-username">Menu</span>
          </div>

          <nav className="rci-sidebar-nav">
            <button
              type="button"
              className={`rci-nav-item ${isHomeActive ? 'is-active' : ''}`}
              aria-current={isHomeActive ? 'page' : undefined}
              onClick={handleHomeClick}
            >
              <HomeNavIcon />
              <span className="rci-nav-label">Home</span>
            </button>

            {visibleMenus.map((m) => {
              const active = isMenuActive(m.url);
              return (
                <button
                  key={m.menu}
                  type="button"
                  className={`rci-nav-item ${active ? 'is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleNavigate(m.url)}
                >
                  {renderMenuIcon(m.menu, m.url, 'rci-nav-icon')}
                  <span className="rci-nav-label">{m.menu}</span>
                </button>
              );
            })}

            {patientsMenu && (
              <button
                type="button"
                className={`rci-nav-item ${isMenuActive(patientsMenu.url) ? 'is-active' : ''}`}
                aria-current={isMenuActive(patientsMenu.url) ? 'page' : undefined}
                onClick={() => handleNavigate(patientsMenu.url)}
              >
                {renderMenuIcon(patientsMenu.menu, patientsMenu.url, 'rci-nav-icon')}
                <span className="rci-nav-label">Patients</span>
              </button>
            )}
          </nav>
        </aside>

        {/* Main Content Shell */}
        <div className="rci-main">
          <header className="rci-header">
            <div className="rci-header-left">
              <button
                type="button"
                className="rci-hamburger-btn"
                aria-label="Open navigation menu"
                aria-expanded={isNavDrawerOpen}
                onClick={() => {
                  setIsNavDrawerOpen(true);
                  setIsAccountDrawerOpen(false);
                }}
              >
                <i className="fas fa-bars" aria-hidden="true" />
              </button>
              <h1 className="rci-tenant-title">{tenantName}</h1>
            </div>

            <div className="rci-header-right">
              {roleName && <span className="rci-role-label">{roleName}</span>}
              <button
                type="button"
                className="rci-theme-btn"
                onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                aria-label={theme === 'dark' ? 'Switch to normal mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Normal mode' : 'Dark mode'}
              >
                <i className={theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon'} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="rci-avatar-btn"
                aria-label="Account settings"
                aria-expanded={isAccountDrawerOpen}
                onClick={() => {
                  setIsAccountDrawerOpen(true);
                  setIsNavDrawerOpen(false);
                }}
              >
                <i className="fas fa-user" aria-hidden="true" />
              </button>
            </div>
          </header>

          <main className="rci-content">
            <div className="rci-page-host">{children}</div>
          </main>

          <footer className="rci-footer">
            <p className="rci-footer-text">Powered By</p>
            <span className="rci-footer-brand">
              <img
                src="/assets/Curable - logo.png"
                alt="Curable Logo"
                className="rci-footer-logo"
              />
              <span className="rci-footer-wordmark">Curable</span>
            </span>
          </footer>
        </div>

        {/* Right Account Drawer */}
        <aside
          className={`rci-account-drawer ${isAccountDrawerOpen ? 'is-open' : ''}`}
          aria-label="Account Menu"
        >
          <div className="rci-drawer-header">
            <button
              type="button"
              className="rci-drawer-back"
              onClick={() => setIsAccountDrawerOpen(false)}
            >
              <FontAwesomeIcon icon={faChevronLeft} />
              <span>Back</span>
            </button>
            <div className="rci-drawer-user">
              <div className="rci-drawer-username">{userName}</div>
              {roleName && <div className="rci-drawer-role">{roleName}</div>}
            </div>
          </div>

          <div className="rci-drawer-body">
            <button
              type="button"
              className="rci-drawer-action"
              onClick={handleHomeClick}
            >
              <i className="fas fa-home" aria-hidden="true" />
              <span>Home</span>
            </button>
            <button
              type="button"
              className="rci-drawer-action"
              onClick={() => handleNavigate('/ProfileScreen')}
            >
              <i className="fas fa-user-edit" aria-hidden="true" />
              <span>Edit Profile</span>
            </button>
          </div>

          <div className="rci-drawer-footer">
            <button
              type="button"
              className="rci-logout-btn"
              onClick={handleLogout}
            >
              <i className="fas fa-sign-out-alt" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          </div>
        </aside>
      </div>
    </AppShellContext.Provider>
  );
};

export default AppShell;
