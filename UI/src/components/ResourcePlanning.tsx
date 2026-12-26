import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from './Header';
import SuccessMessage from './SuccessMessage';
import ResourceAllocation from './ResourceAllocation';
import Header1 from './Header1';
import config from '../config';
import { attachGlobalLoader } from '../utils/globalLoader';
import Loader from "../components/common/Loader";

const ResourcePlanning: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { startDate, endDate, panchayatId,pincode, clinicName, clinicCode, selectedScreenings } = location.state || {};
  const [clickId, setClickId] = useState('');

  const [formData, setFormData] = useState({
    noProgramCoordinators: '',
    noCampcordinators: '',
    noSocialWorkers: '',
    noNurses: '',
    noDoctors: '',
  });
  const hospitalId = localStorage.getItem('hospitalId');

  const [reviewData, setReviewData] = useState({
   
    panchayatMasterId: panchayatId || 0, 
    outreachClinicStartDate: startDate || '',
    outreachClinicEndDate: endDate || null,
    noCampCoordinators: 0,
    noDoctors: 0,
    noNurses: 0,
    noProgramCoordinators: 0,
    noSocialWorkers: 0,
    pincode: pincode || ''
  });

const [loading, setLoading] = useState<boolean>(false);

const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  const { name, value } = e.target;
  const numberOnlyFields = [
    'noProgramCoordinators',
    'noCampcordinators',
    'noSocialWorkers',
    'noNurses',
    'noDoctors',
  ];

  if (numberOnlyFields.includes(name)) {
    if (!/^\d*$/.test(value)) return; 
  }

  setFormData((prev) => ({
    ...prev,
    [name]: value,
  }));
};
  const { noProgramCoordinators, noCampcordinators, noSocialWorkers, noNurses, noDoctors } = formData;
    const requestData = {
    campDTO: {
      name: clinicName || '',
      campIdPrefix: clinicCode || '',
      hospitalId,
      startDate: reviewData.outreachClinicStartDate,
      endDate: reviewData.outreachClinicEndDate,
      panchayatMasterId: reviewData.panchayatMasterId,
      pincode: reviewData.pincode,
      noCampcordinators: noCampcordinators,
      noDoctors: noDoctors,
      noNurses: noNurses,
      noProgramcordinators: noProgramCoordinators,
      noSocialworkers: noSocialWorkers,
      dieaseList: selectedScreenings || [],
    },
    campStaffs: [],
  };
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
  
  
    // if (!noProgramCoordinators || !noCampcordinators || !noSocialWorkers || !noNurses || !noDoctors) {
    //   alert('Please fill out all required fields.');
    //   return;
    // }
  

  
    setLoading(true); // Start loading
  
    const axiosInstance = attachGlobalLoader(
      axios.create({
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
    );
  
    try {
      const response = await axiosInstance.post<string>(`${config.appURL}/curable/newcamp`, requestData);
  
      if (response.status === 200) {
        navigate('/success-message', {
          state: { clickId: response.data }, // Directly pass the response data
        });
      } else {
        alert('Failed to submit data.');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Something went wrong, please try again later.');
    } finally {
      setLoading(false); // Stop loading
    }
  };
  
  const handleAllocateResources = () => {

    navigate('/resource-allocation', { state: { startDate,endDate,panchayatId,pincode,noCampcordinators,noDoctors,noNurses,noProgramCoordinators,noSocialWorkers,clinicName,clinicCode} });
  };
  return (
    <div className="app-card">
      <Header1 />
      <Loader isLoading={loading} />

      <h1 className="app-page-title">Resource Planning</h1>
      <form className="app-form" onSubmit={handleSubmit}>
        <div className="app-form-group">
          <label className="app-label">Program Co-ordinator:</label>
          <input
            className="app-input"
            type="text"
            inputMode="numeric"
            placeholder="Enter No of Program Co-ordinators"
            name="noProgramCoordinators"
            value={formData.noProgramCoordinators}
            onChange={handleChange}
          />
        </div>

        <div className="app-form-group">
          <label className="app-label">Outreach Clinic Coordinator:</label>
          <input
            className="app-input"
            type="text"
            inputMode="numeric"
            placeholder="Enter No of Outreach Clinic Coordinators"
            name="noCampcordinators"
            value={formData.noCampcordinators}
            onChange={handleChange}
          />
        </div>

        <div className="app-form-group">
          <label className="app-label">Social Workers:</label>
          <input
            className="app-input"
            type="text"
            inputMode="numeric"
            placeholder="Enter No of Social Workers"
            name="noSocialWorkers"
            value={formData.noSocialWorkers}
            onChange={handleChange}
          />
        </div>

        <div className="app-form-group">
          <label className="app-label">Nurses:</label>
          <input
            className="app-input"
            type="text"
            inputMode="numeric"
            placeholder="Enter No of Nurses"
            name="noNurses"
            value={formData.noNurses}
            onChange={handleChange}
          />
        </div>

        <div className="app-form-group">
          <label className="app-label">Doctors:</label>
          <input
            className="app-input"
            type="text"
            inputMode="numeric"
            placeholder="Enter No of Doctors"
            name="noDoctors"
            value={formData.noDoctors}
            onChange={handleChange}
          />
        </div>

        <div className="app-form-actions">
          <button
            type="button"
            className="app-btn-outline"
            onClick={handleAllocateResources}
          >
            Allocate Resources
          </button>
          <button type="submit" className="app-btn-primary">
            Submit
          </button>
        </div>
      </form>
    </div>
  );
};

export default ResourcePlanning;