import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarAlt } from '@fortawesome/free-solid-svg-icons';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Calendar } from 'primereact/calendar';
import 'primereact/resources/themes/saga-blue/theme.css'; // Theme
import 'primereact/resources/primereact.min.css'; // Core CSS
import 'primeicons/primeicons.css'; // Icons
const EditOutreachClinic: React.FC = () => {
  const location = useLocation();
  const clinic = location.state;  // Getting the passed clinic data

  // Ensure that the date values are valid Date objects
  const [startDate, setStartDate] = useState<Date | null>(
    clinic.startDate ? new Date(clinic.startDate) : null
  );
  const [endDate, setEndDate] = useState<Date | null>(
    clinic.endDate ? new Date(clinic.endDate) : null
  );

  // Check if the dates are valid before rendering
  const isValidDate = (date: Date | null) => {
    return date && !isNaN(date.getTime());
  };

  useEffect(() => {
    if (startDate && !isValidDate(startDate)) {
      setStartDate(null);
    }
    if (endDate && !isValidDate(endDate)) {
      setEndDate(null);
    }
  }, [startDate, endDate]);

  const handleSave = async () => {
    // Handle the form submission logic here
    console.log('Updated clinic data:', {
      ...clinic,
      startDate,
      endDate
    });
  };

  return (
    <div className="app-card">
      <h1 className="app-page-title">Edit Outreach Clinic Information</h1>

      <div className="app-form">
        <div className="app-form-group">
          <label className="app-label">Outreach Clinic ID:</label>
          <span className="value">{clinic.id}</span>
        </div>
        <div className="app-form-group">
          <label className="app-label">Outreach Clinic Name:</label>
          <input
            type="text"
            value={clinic.name}
            onChange={(e) => clinic.name = e.target.value}
            className="app-input"
          />
        </div>
        <div className="app-form-group">
          <label className="app-label">Pincode:</label>
          <input
            type="text"
            value={clinic.pincode}
            onChange={(e) => clinic.pincode = e.target.value}
            className="app-input"
          />
        </div>
        <div className="app-form-group">
          <label className="app-label">State Name:</label>
          <input
            type="text"
            value={clinic.state}
            onChange={(e) => clinic.state = e.target.value}
            className="app-input"
          />
        </div>
        <div className="app-form-group">
          <label className="app-label">District Name:</label>
          <input
            type="text"
            value={clinic.district}
            onChange={(e) => clinic.district = e.target.value}
            className="app-input"
          />
        </div>
        <div className="app-form-group">
          <label className="app-label">Taluk/Block Name:</label>
          <input
            type="text"
            value={clinic.taluk}
            onChange={(e) => clinic.taluk = e.target.value}
            className="app-input"
          />
        </div>
        <div className="app-form-group">
          <label className="app-label">Panchayat/Village Name:</label>
          <input
            type="text"
            value={clinic.village}
            onChange={(e) => clinic.village = e.target.value}
            className="app-input"
          />
        </div>
        <div className="app-form-group">
          <label className="app-label">Camp Start Date:</label>
          <div className="input-with-icon">
            <Calendar
              value={startDate}
              onChange={(e) => setStartDate(e.value as Date | null)}
              placeholder="Select Camp Start Date"
              className="date-picker-input"
              showIcon
              minDate={new Date()}
            />
            <FontAwesomeIcon icon={faCalendarAlt} className="date-icon" />
          </div>
        </div>

        <div className="app-form-group">
          <label className="app-label">Camp End Date:</label>
          <div className="input-with-icon">
            <Calendar
              value={endDate}
              onChange={(e) => setEndDate(e.value as Date | null)}
              placeholder="Select Camp End Date"
              className="date-picker-input"
              showIcon
              minDate={new Date()}
            />
            <FontAwesomeIcon icon={faCalendarAlt} className="date-icon" />
          </div>
        </div>

        <div className="app-form-actions is-single">
          <button type="button" className="app-btn-primary" onClick={handleSave}>
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditOutreachClinic;