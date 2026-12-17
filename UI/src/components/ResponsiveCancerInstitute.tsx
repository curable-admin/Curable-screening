// src/components/ResponsiveCancerInstitute.tsx
import React, { useState } from 'react';
import './LandingPage.css';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectMenus } from '../store/userSlice';
import { toRoute } from '../utils/routeMap';
import { isPatientsMenu, renderMenuIcon } from './AppShell';
import SearchBox from './SearchBox';

const ResponsiveCancerInstitute: React.FC = () => {
  const navigate = useNavigate();
  const menus = useSelector(selectMenus) || [];
  const [isSearchActive, setIsSearchActive] = useState(false);

  const visibleMenus = menus.filter((m) => !isPatientsMenu(m?.menu, m?.url));

  return (
    <div className="rci-inner">
      <div className="rci-search-wrap">
        <SearchBox onSearchActiveChange={setIsSearchActive} />
      </div>

      {!isSearchActive && (
        <section className="rci-grid" aria-label="Modules">
          {visibleMenus.map((m) => (
            <button
              key={m.menu}
              type="button"
              className="rci-card"
              onClick={() => navigate(toRoute(m.url))}
            >
              {renderMenuIcon(m.menu, m.url, 'rci-card-icon')}
              <span className="rci-card-label">{m.menu}</span>
            </button>
          ))}

          {visibleMenus.length === 0 && (
            <div className="rci-empty-state">No menus available.</div>
          )}
        </section>
      )}
    </div>
  );
};

export default ResponsiveCancerInstitute;
