import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { canAll } from '../store/userSlice';

const UserManagement: React.FC = () => {
  const navigate = useNavigate();
  const allowAllThree = useSelector(canAll('/Outrich Clinic', 'CREATE', 'VIEW', 'EDIT'));

  return (
    <section className="app-menu-card" aria-label="User Data Management">
      <h2 className="app-page-title">User Data Management</h2>

      <div className="app-action-stack">
        <button
          type="button"
          className={`app-btn-primary ${!allowAllThree ? 'app-btn-disabled' : ''}`}
          disabled={!allowAllThree}
          onClick={() => navigate('/create-new-user')}
        >
          <span className="app-btn-text">Create New User</span>
        </button>

        <button
          type="button"
          className={`app-btn-outline ${!allowAllThree ? 'app-btn-disabled' : ''}`}
          onClick={() => navigate('/edit-user-management')}
        >
          <span className="app-btn-text">Edit Existing User</span>
        </button>
      </div>
    </section>
  );
};

export default UserManagement;
