import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { canAll, canAny } from '../store/userSlice';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const allowAllThree = useSelector(canAll('/Outrich Clinic', 'CREATE', 'VIEW', 'EDIT'));
  const canSetUpQuestionnaire = useSelector(
    canAny('Outreach Clinic', 'EDIT_ADMIN', 'VIEW_ADMIN', 'CREATE_ADMIN')
  );

  return (
    <section className="app-menu-card" aria-label="Outreach Clinic">
      <h2 className="app-page-title">Outreach Clinic</h2>

      <div className="app-action-stack">
        <button
          type="button"
          className={`app-btn-primary ${!allowAllThree ? 'app-btn-disabled' : ''}`}
          disabled={!allowAllThree}
          onClick={() => navigate('/create-outreach-clinic')}
        >
          <span className="app-btn-text">Create Outreach Clinic</span>
        </button>

        <button
          type="button"
          className={`app-btn-outline ${!allowAllThree ? 'app-btn-disabled' : ''}`}
          onClick={() => navigate('/outreach-clinic-info')}
        >
          <span className="app-btn-text">Edit Outreach Clinic</span>
        </button>

        {canSetUpQuestionnaire && (
          <button
            type="button"
            className="app-btn-outline"
            onClick={() => navigate('/QuestionnaireSetup')}
          >
            <span className="app-btn-text">Set up Questionnaire</span>
          </button>
        )}
      </div>
    </section>
  );
};

export default HomePage;
