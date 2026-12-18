import React from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';

const UserAccountInfo: React.FC = () => {
    const togglePasswordVisibility = () => {
        const passwordInput = document.getElementById('change-password') as HTMLInputElement;
        const eyeIcon = document.querySelector('.eye-icon') as HTMLElement;
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            eyeIcon.classList.remove('fa-eye');
            eyeIcon.classList.add('fa-eye-slash');
        } else {
            passwordInput.type = 'password';
            eyeIcon.classList.remove('fa-eye-slash');
            eyeIcon.classList.add('fa-eye');
        }
    };

    return (
        <div className="app-card">
            <h1 className="app-page-title">Account Information</h1>
            <form className="app-form">
                <div className="app-form-group">
                    <label htmlFor="username" className="app-label">Username</label>
                    <input type="text" className="app-input" id="username" placeholder="Enter your username" required />
                </div>
                <div className="app-form-group">
                    <label htmlFor="gender" className="app-label">Gender</label>
                    <select className="app-input" id="gender" defaultValue="" required>
                        <option value="" disabled>Select your gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                    </select>
                </div>
                <div className="app-form-group">
                    <label htmlFor="alt-mobile" className="app-label">Alternate Mobile Number</label>
                    <input type="tel" className="app-input" id="alt-mobile" placeholder="Enter alternate mobile number" required />
                </div>
                <div className="app-form-group">
                    <label htmlFor="change-password" className="app-label">Change Password</label>
                    <div className="app-password-wrap">
                        <input type="password" className="app-input" id="change-password" placeholder="Enter new password" required />
                        <button type="button" className="app-password-toggle" onClick={togglePasswordVisibility} aria-label="Toggle password visibility">
                            <i className="eye-icon fas fa-eye"></i>
                        </button>
                    </div>
                </div>
                <div className="app-form-actions is-single">
                    <button type="submit" className="app-btn-primary">Update</button>
                </div>
            </form>
        </div>
    );
};

export default UserAccountInfo;
