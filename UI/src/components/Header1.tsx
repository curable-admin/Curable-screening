// src/components/Header1.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { selectMenus, selectTenantName, selectUserName, selectShowLocalName, setShowLocalName, logout } from '../store/userSlice';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faUserEdit } from '@fortawesome/free-solid-svg-icons';
import './ResponsiveCancerInstitute.css';
import { toRoute } from '../utils/routeMap';
import { useInsideAppShell } from './AppShell';

interface HeaderProps {
  showwidth?: boolean;
}

const Header1: React.FC<HeaderProps> = ({ showwidth = false }) => {
  const insideAppShell = useInsideAppShell();
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);

  const tenantName = useSelector(selectTenantName);
  const userNameFromState = useSelector(selectUserName);
  const showLocalName = useSelector(selectShowLocalName);
  const userName = showLocalName ? (localStorage.getItem('userName') || userNameFromState) : userNameFromState;
  const menus = useSelector(selectMenus);
  console.log(menus,"selectMenus")

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleNavigation = (url: string) => {
    setIsLeftSidebarOpen(false);
    setIsRightSidebarOpen(false);
    navigate(toRoute(url));
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    // also stop using localStorage username on logout
    dispatch(setShowLocalName(false));
    dispatch(logout());
    navigate('/');
  };

  if (insideAppShell) {
    return null;
  }

  return (
    <div>
      <header className={`header d-flex justify-content-between align-items-center ${showwidth ? 'p-3' : ''}`}>
        <span
          className="menu-icon fas fa-bars"
          onClick={() => { setIsLeftSidebarOpen(true); setIsRightSidebarOpen(false); }}
          aria-label="Open Left Sidebar"
          style={{ color: '#003366', cursor: 'pointer', marginTop: -12 }}
        />
        <span className="title text-center flex-grow-1" style={{ fontSize: 20, color: '#003366',marginTop:"7px" }}>
          {/* <img src="./Curable Icons/PNG/Earth.png" style={{ height: 30, width: 30, marginTop: -7 }} alt="Earth" /> */}
          {tenantName}
        </span>
        <span
          className="account-icon fas fa-user-circle"
          onClick={() => { setIsLeftSidebarOpen(false); setIsRightSidebarOpen(true); }}
          aria-label="Account Settings"
          style={{ color: '#003366', cursor: 'pointer', marginTop: -12 }}
        />
      </header>

      {/* Left Sidebar — dynamic menu from Redux */}
      <div className={`sidebar left ${isLeftSidebarOpen ? 'active' : ''}`}>
        <div className="sidebar-header d-flex align-items-center">
          <button className="close-btn" onClick={() => setIsLeftSidebarOpen(false)}>
            <FontAwesomeIcon icon={faChevronLeft} /> Back
          </button>
          <h6>Menu</h6>
        </div>
        <div className="sidebar-content p-3">
          {[...menus]
            .sort((a, b) => {
              // Pin "Modify Patient Information" above "Modify Screening"
              // and keep both as the LAST two items in the sidebar,
              // regardless of the order returned by the backend.
              const aName = (a?.menu || '').trim().toLowerCase();
              const bName = (b?.menu || '').trim().toLowerCase();
              const order: Record<string, number> = {
                'modify patient information': 1,
                'modify screening': 2,
              };
              return (order[aName] ?? 0) - (order[bName] ?? 0);
            })
            .map((m) => {
            const isModify = (m?.menu === 'Reports');
            const menuKey = (m.menu || '').trim().toLowerCase();
            const displayLabel =
              menuKey === "modify patient information" ? "Patients" : m.menu;
            const imageName =
    menuKey === "modify patient information"
      ? "modify patient information"
      : menuKey === "modify screening"
        ? "modify screening"
        : m.menu;
            console.log(isModify,"isModify",m,m?.menu=== 'Reports') 
            return (
              <button key={m.menu} className="sidebar-btn" onClick={() => handleNavigation(m.url)}>
                {isModify ? (
                  <img
                    src={`./HomeScreenIcons/PNG/Reports2.png`}
                    onError={(e: any) => { e.currentTarget.style.visibility = 'hidden'; }}
                    alt={`${displayLabel} Icon`}
                    style={{ width: 20, height: 20, marginRight: 4 }}
                  />
                ) : (
                  <img
                    src={`./HomeScreenIcons/PNG/${imageName}.png`}
                    onError={(e: any) => { e.currentTarget.style.visibility = 'hidden'; }}
                    alt={`${displayLabel} Icon`}
                    style={{ width: 20, height: 20, marginRight: 4 }}
                  />
                )}
                {displayLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Sidebar — account */}
      <div className={`sidebar right ${isRightSidebarOpen ? 'active' : ''}`}>
        <div className="sidebar-header d-flex align-items-center">
          <button className="close-btn" onClick={() => setIsRightSidebarOpen(false)}>
            <FontAwesomeIcon icon={faChevronLeft} /> Back
          </button>
          <h6>{userName}</h6>
        </div>
        <div className="sidebar-content p-3">
          <button className="sidebar-btn" onClick={() => handleNavigation('/responsive-cancer-institute')}>
            <i className="fas fa-home" /> Home
          </button>
          <button className="sidebar-btn" onClick={() => handleNavigation('/ProfileScreen')}>
            <i className="fas fa-user-edit" /> Edit Profile
          </button>
          <button className="sidebar-logout" onClick={handleLogout}>
            <i className="fas fa-sign-out-alt" /> Log Out
          </button>
        </div>
      </div>
    </div>
  );
};

export default Header1;
