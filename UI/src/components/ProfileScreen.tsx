import React, { useState, useEffect } from "react";
import axios from "axios";
import "./ProfileScreen.css";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { useDispatch, useSelector } from 'react-redux';
import { setShowLocalName } from '../store/userSlice';
import './HomePage.css';
import config from '../config';
import Header1 from "./Header1";
import Loader from "./common/Loader";
interface ProfileData {
  gender: string;
  id: number;
  name: string;
  phoneNo: string;
  password: string;
  keycloakUserId:string;
}
const ProfilePage: React.FC = () => {
  const [name, setName] = useState<string>("");
  const [gender, setGender] = useState<string>("");
  const [phoneNo, setPhoneNo] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [keycloakUserId, setkeycloakUserId] = useState<string>("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const userId = localStorage.getItem("userId");
  const dispatch = useDispatch();
  const roleName = useSelector((state: any) => state.user?.roleName || '');
  const reduxState = useSelector((state: any) => state);
  console.log('Redux full state:', reduxState);
  console.log('Redux roleName state:', roleName);
  useEffect(() => {
    const fetchProfileData = async () => {
      const token = localStorage.getItem("token");
      
      if (!token) {
        alert("No token found. Please log in again.");
        return;
      }

      try {
        const response = await axios.get<ProfileData>(
          `${config.appURL}/curable/hospitalemployee/${userId}`,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.status === 200) {
          const { gender, name, phoneNo, password,keycloakUserId } = response.data;
          setName(name);
          setGender(gender);
          setPhoneNo(phoneNo);
          setPassword(password);
          setkeycloakUserId(keycloakUserId);
        }

        setLoading(false);
      } catch (err) {
        setLoading(false);
        setError("Failed to fetch profile data. Please try again.");
      }
    };

    fetchProfileData();
  }, []);

  const handleUpdate = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      alert("No token found. Please log in again.");
      return;
    }

    const payload = {
      gender: gender.toUpperCase(),
      id: Number(userId),
      name,
      phoneNo,
      yearsExp: 0,
      password,
      keycloakUserId
    };

    try {
      const response = await axios.post(
        `${config.appURL}/curable/hospitalemployee`,
        payload,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 200) {
        alert("Profile updated successfully!");
        localStorage.setItem('userName', name);
        // tell redux to prefer localStorage userName for display
        try { dispatch(setShowLocalName(true)); } catch (e) { /* ignore in tests */ }
      }
    } catch (err) {
      console.error("Error updating profile:", err);
      alert("Failed to update profile. Please try again.");
    }
  };

  return (
    <div className="container2 profile-page-container">
      <Loader isLoading={loading} />
      <Header1 />

      <div className="profile-page-top">
        <h1 className="new-screening-title">Edit Profile</h1>
        <div className="profile-header-container">
          <div className="profile-account-icon-wrapper">
            <div className="profile-account-icon">
              <i className="fa fa-user-circle" aria-hidden="true"></i>
            </div>
          </div>
        </div>
      </div>

      {error && <p className="errors_message">{error}</p>}

      <form
        className="clinic-details-form-newscreening profile-form-container"
        onSubmit={(e) => {
          e.preventDefault();
          handleUpdate();
        }}
      >
        <div className="form-group">
          <label htmlFor="profile-username">Username:</label>
          <input
            id="profile-username"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Gender:</label>
          <div className="gender-button-group">
            {["MALE", "FEMALE", "OTHER"].map((option) => (
              <button
                key={option}
                type="button"
                className={`gender-btn gender-button ${
                  (gender || "").toUpperCase() === option ? "active" : ""
                }`}
                onClick={() => setGender(option)}
              >
                {option.charAt(0) + option.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="profile-mobile">Mobile Number:</label>
          <input
            id="profile-mobile"
            type="text"
            inputMode="numeric"
            value={phoneNo}
            onChange={(e) => setPhoneNo(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="profile-role">Role:</label>
          <input
            id="profile-role"
            type="text"
            value={roleName}
            disabled
            className="profile-disabled-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="profile-password">Change Password:</label>
          <div className="password-field-wrapper">
            <input
              id="profile-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="profile-eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <VisibilityOff className="eye-icon" />
              ) : (
                <Visibility className="eye-icon" />
              )}
            </button>
          </div>
        </div>

        <div className="profile-actions">
          <button type="submit" className="app-btn-primary profile-update-btn">
            Update
          </button>
        </div>
      </form>

      <footer className="footer-container-fixed">
        <div className="footer-content">
          <p className="footer-text">Powered By</p>
          <img
            src="/assets/Curable logo - rectangle with black text.png"
            alt="Curable Logo"
            className="footer-logo"
          />
        </div>
      </footer>
    </div>
  );
};

export default ProfilePage;
