import React from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePage.css';
import Header1 from './Header1';
import { useSelector } from 'react-redux';
import { canAll, canAny } from '../store/userSlice';

const HomePage: React.FC = () => {
    const navigate = useNavigate();
    const allowAllThree = useSelector(canAll('/Outrich Clinic', 'CREATE', 'VIEW', 'EDIT'));
    const canSetUpQuestionnaire = useSelector(
      canAny('Outreach Clinic', 'EDIT_ADMIN', 'VIEW_ADMIN', 'CREATE_ADMIN')
    );
    return (
        <div className="container1">
            <Header1/>
   <div className="title">
          
        <h1 style={{ color: 'darkblue' }}>Outreach Clinic</h1>
      </div>
   <div className="button-container">
                    <button className={`primary-button ${!allowAllThree ? 'disabled-button' : ''}`}
                     disabled={!allowAllThree }  onClick={() => navigate('/create-outreach-clinic')}>
                        Create New Outreach Clinic
                    </button>
                    <button className={`secondary-button ${!allowAllThree ? 'disabled-button' : ''}`}
                      onClick={() => navigate('/outreach-clinic-info')}>
                        Edit Existing Outreach Clinic
                    </button>
                    {canSetUpQuestionnaire && (
                        <button
                            type="button"
                            className="secondary-button questionnaire-button"
                            onClick={() => navigate('/QuestionnaireSetup')}
                        >
                            Set up Questionnaire <span className="new-badge">New</span>
                        </button>
                    )}
                </div>
          
            <main className="content">
               
            </main>

            {/* <center>
                <span className="curable-logo">Powered By</span>
                <img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="curable-logo" />
            </center> */}
            <footer className="footer-container-fixed">
        <div className="footer-content">
          <p className="footer-text">Powered By</p>
          <img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" />
        </div>
      </footer>
        </div>
    );
};

export default HomePage;
