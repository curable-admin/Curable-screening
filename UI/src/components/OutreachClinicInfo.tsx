import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material';
import Header from './Header';
import Header1 from './Header1';
import config from '../config';  // Import the config file
import { useSelector } from 'react-redux';
import { selectPrivilegeFlags } from '../store/userSlice';

import { canAll, can, Privilege } from '../store/userSlice';
import Loader from "../components/common/Loader";


interface Clinic {
  id: string;
  name: string;
  pincode: string;
  state: string;
  district: string;
  taluk: string;
  village: string;
  startDate: string;
  endDate: string;
  noCampcordinators?: number;
  noDoctors?: number;
  noNurses?: number;
  noProgramCoordinators?: number;
  noSocialWorkers?: number;
  displayStartDate: string;
  displayEndDate: string;
  campIdPrefix : string;
}

interface ClinicAPIResponse {
  campIdPrefix: string;
  campId: string;
  pincode: string;
  stateName: string;
  campName: string;
  districtName: string;
  talukName: string;
  panchayatName: string;
  startDate: string;
  endDate: string;
  noCampcordinators?: number;
  noDoctors?: number;
  noNurses?: number;
  noProgramCoordinators?: number;
  noSocialWorkers?: number;
  displayStartDate: string;
  displayEndDate: string;
}

const OutreachClinicInfo: React.FC = () => {
  const navigate = useNavigate();

  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [searchInput, setSearchInput] = useState<string>('');
  const [searchError, setSearchError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedClinicId, setSelectedClinicId] = useState<string>('');
  const [openNoClinicDialog, setOpenNoClinicDialog] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
    const { canView, canCreate, canEdit } = useSelector(
      selectPrivilegeFlags('Patient Registration') // or selectPrivilegeFlags('/preg')
    );
  
    const allowAllThree = useSelector(canAll('/Outrich Clinic', 'CREATE', 'VIEW', 'EDIT'));
  

  const handleSearch = async () => {
    if (searchInput.trim().length < 3) {
      setSearchError('Please enter a minimum of 3 characters.');
      return;
    } else {
      setSearchError('');
    }

    setLoading(true);
    setMessage('');

    const token = localStorage.getItem('token');
    if (!token) {
      setMessage('Authorization token not found. Please log in again.');
      setLoading(false);
      return;
    }

    try {
      let userIds = localStorage.getItem('userId');
      let roleId = localStorage.getItem('roleId');
      let hospitalId = localStorage.getItem('hospitalId');
      const response = await axios.post<ClinicAPIResponse[]>(
        `${config.appURL}/curable/activecamp`,
        { search: searchInput, userId: Number(userIds), roleId: Number(roleId), hospitalId: Number(hospitalId), stage: 1 },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.length > 0) {
        const clinicsData = response.data.map((clinicData) => {
          const startDate = clinicData.startDate.replace(" ", "T") + "Z";
          const endDate = clinicData.endDate != null ? clinicData.endDate.replace(" ", "T") + "Z" : clinicData.endDate;

          return {
            id: clinicData.campId,
            name: clinicData.campName,
            pincode: clinicData.pincode,
            state: clinicData.stateName,
            district: clinicData.districtName,
            taluk: clinicData.talukName,
            village: clinicData.panchayatName,
            startDate: startDate,
            endDate: endDate,
            noCampcordinators: clinicData.noCampcordinators,
            noDoctors: clinicData.noDoctors,
            noNurses: clinicData.noNurses,
            noProgramCoordinators: clinicData.noProgramCoordinators,
            noSocialWorkers: clinicData.noSocialWorkers,
            displayStartDate: clinicData.displayStartDate,
            displayEndDate: clinicData.displayEndDate,
            campIdPrefix: clinicData.campIdPrefix,
          };
        });

        setClinics(clinicsData);
      } else {
        setOpenNoClinicDialog(true);
      }
    } catch (error) {
      console.error('Error fetching clinic data:', error);
      setMessage('Failed to fetch clinic details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClinic = () => {
    setOpenNoClinicDialog(false);
    navigate('/create-outreach-clinic');
  };

  const handleCloseNoClinicDialog = () => {
    setOpenNoClinicDialog(false);
  };

  const handleEditClick = (clinic: Clinic) => {
    navigate('/resource-allocation', {
      state: {
        startDate: clinic.startDate,
        endDate: clinic.endDate,
        panchayatId: 1,
        pincode: clinic.pincode,
        noCampcordinators: clinic.noCampcordinators,
        noDoctors: clinic.noDoctors,
        noNurses: clinic.noNurses,
        noProgramCoordinators: clinic.noProgramCoordinators,
        noSocialWorkers: clinic.noSocialWorkers,
        clinicName : clinic.name,
        clinicCode : clinic.campIdPrefix,
        id: clinic.id

      },
    });
  };

  const handleClinicSelect = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = event.target.value;
    setSelectedClinicId(selectedId);
  };

  const filteredClinics = clinics.filter(
    (clinic) => !selectedClinicId || clinic.id === selectedClinicId
  );

  const hasDuplicateNames = clinics.some(
    (clinic, index, self) =>
      self.findIndex((c) => c.name === clinic.name) !== index
  );

  return (
    <div className="app-card">
      <Loader isLoading={loading} />
      <Header1 />

      <h1 className="app-page-title">Edit Existing Outreach Clinic:</h1>

      <div className="app-search-bar">
        <input
          id="search"
          type="text"
          className="app-search-input"
          placeholder="Enter Clinic ID/Name"
          value={searchInput}
          onChange={(e) => {
            setSearchInput(e.target.value);
            if (e.target.value.trim().length < 3) {
              setSearchError('Please enter a minimum of 3 characters.');
            } else {
              setSearchError('');
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSearch();
            }
          }}
        />
        <button
          className="app-search-btn"
          onClick={handleSearch}
          aria-label="Search"
          disabled={loading}
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>
      {searchError && <p className="app-error-text errors_message">{searchError}</p>}

      <main className="contentPatient">
        {message && <div className="app-error-text message">{message}</div>}

        {/* {hasDuplicateNames && (
          <div className="clinic-select-container">
            <label>Select Clinic ID:</label>
            <select onChange={handleClinicSelect} value={selectedClinicId}>
              <option value="">All</option>
              {clinics.map((clinic) => (
                <option key={clinic.id} value={clinic.id}>
                  {clinic.id} - {clinic.name}
                </option>
              ))}
            </select>
          </div>
        )} */}

        {filteredClinics.length > 0 && (
          <div className="app-record-list">
            {filteredClinics.map((clinic) => (
              <div className="app-record-card" key={clinic.id}>
                <p className="app-record-row">
                  <strong>Outreach Clinic ID:</strong> <span>{clinic.campIdPrefix}</span>
                </p>
                <p className="app-record-row">
                  <strong>Outreach Clinic Name:</strong> <span>{clinic.name}</span>
                </p>
                <p className="app-record-row">
                  <strong>Pincode:</strong> <span>{clinic.pincode}</span>
                </p>
                <p className="app-record-row">
                  <strong>State Name:</strong> <span>{clinic.state}</span>
                </p>
                <p className="app-record-row">
                  <strong>District Name:</strong> <span>{clinic.district}</span>
                </p>
                <p className="app-record-row">
                  <strong>Taluk/Block Name:</strong> <span>{clinic.taluk}</span>
                </p>
                <p className="app-record-row">
                  <strong>Panchayat/Village Name:</strong> <span>{clinic.village}</span>
                </p>
                <p className="app-record-row">
                  <strong>Start Date:</strong> <span>{clinic.displayStartDate}</span>
                </p>
                <p className="app-record-row">
                  <strong>End Date:</strong> <span>{clinic.displayEndDate}</span>
                </p>
                <div className="app-record-actions">
                  <button
                    className={`app-btn-primary ${!allowAllThree ? 'app-btn-disabled' : ''}`}
                    disabled={!allowAllThree}
                    onClick={() => handleEditClick(clinic)}
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* No Clinics Found Dialog */}
        <Dialog open={openNoClinicDialog} onClose={handleCloseNoClinicDialog}>
          <DialogTitle style={{ textAlign: 'center' }}>
            This Outreach Clinic does not exist
          </DialogTitle>
          <DialogContent>
            <Typography variant="body1" style={{ textAlign: 'center' }}>
              Do you want to create a new Outreach Clinic?
            </Typography>
          </DialogContent>
          <DialogActions style={{ justifyContent: 'center' }}>
            <Button
              onClick={handleCreateClinic}
              variant="contained"
              color="primary"
              style={{ backgroundColor: '#d774ad', color: 'white' }}
            >
              Yes
            </Button>
            <Button
              onClick={handleCloseNoClinicDialog}
              variant="outlined"
              style={{ color: '#d774ad', borderColor: '#d774ad' }}
            >
              No
            </Button>
          </DialogActions>
        </Dialog>
        <br/>
      </main>
      <footer className="footer-container-fixed">
        <div className="footer-content">
          <p className="footer-text">Powered By</p>
          <img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" />
        </div>
      </footer>
    </div>
  );
};

export default OutreachClinicInfo;
