import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Header1 from './Header1';
import './HomePage.css';
import './NewScreeningEnrollment.css';
import config from '../config';  // Import the config file
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { useNavigate, useLocation } from 'react-router-dom';
import { Calendar } from 'primereact/calendar';
import 'primereact/resources/themes/saga-blue/theme.css'; // Theme
import 'primereact/resources/primereact.min.css'; // Core CSS
import 'primeicons/primeicons.css'; // Icons
import './Common.css';
import Loader from './common/Loader';


interface FinalVisitscall {
  id: number;
  name: string;
  registraionId: string;
  age: number;
  gender: string;
  mobileNo: string;
  eligibleDiseases: {
    candidateId: number;
    stage: string;
    name: string;
    diseaseTestId: number;
  }[] | null;
}


interface PrefillApiResponse {
  id: number;
  registraionId: string;
  campId: number;
  optionalId: any;
  name: string;
  gender: string;
  age: number;
  maritalStatus: any;
  spouseName: string;
  mobileNo: string;
  aadhar: string;
  address: string;
  email: any;
  tobaccoUser: boolean;
  parentCandidateId: any;
  surveyStatus: any;
  consentDate: any;
  consentSign: any;
  dob: string;
  streetId: number;
  fatherName: string;
  alternateMobileNo: string;
  occupation: string;
  monthlyIncome: number;
  houseType: string;
  voterId: string;
  education: string;
  rationCard: string;
  hospitalId: number;
  reason: any;
  eligibleDiseases: any;
  candidateHabitDTOs: any; 
}

// Format a date value (string/number/Date) as yyyy-mm-dd; returns '' if invalid.
const formatToYmd = (value: any): string => {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const NewScreeningEnrollment: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [navCandidateId, setNavCandidateId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [gender, setGender] = useState<string>('');
  const [dob, setDob] = useState<Date | null>(null);
  const [address, setAddress] = useState('');
  const [streetId, setStreetId] = useState('');
  const [isSaveButtonEnabled, setIsSaveButtonEnabled] = useState(false); // State for Save button
  const [showModal, setShowModal] = useState(false);
  const [reason, setReason] = useState<string>('');
  const [registraionId, setRegistraionId] = useState('');
  const [mobileError, setMobileError] = useState('');
const [streetIdError, setStreetIdError] = useState('');
const [genderError, setGenderError] = useState('');
  const [isEditMode, setIsEditMode] = useState(false); // NEW
  const [age, setAge] = useState<number | ''>('');
  const [nameError, setNameError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
    const [loadingText, setLoadingText] = useState('Loading...');
    const [showDuplicatePopup, setShowDuplicatePopup] = useState(false);
    const [duplicatePatients, setDuplicatePatients] = useState<any[]>([]);
    const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);
    const [existingPatientInfo, setExistingPatientInfo] = useState<any>(null);
    const [isNewPatientOnNumber, setIsNewPatientOnNumber] = useState(false);
    // True when the user picked an existing patient from the duplicate popup.
    // In that case Enroll uses the save API but with a normal-enroll payload (id present).
    const [selectedFromDuplicate, setSelectedFromDuplicate] = useState(false);
  const searchNameFromBox = location.state?.searchName || "";
const searchflow = location.state?.searchflow || false;
const [searchNameValue] = useState(
  location.state?.searchName ||
  location.state?.searchNameFromBox ||
  ""
);

const enrolled = location.state?.enrolledstatus || "";
console.log(location.state,searchflow &&enrolled,"searchNameFromBox2")







useEffect(() => {
  const prefillData = async () => {
    const token = localStorage.getItem('token');
    const prefillNeeds = localStorage.getItem('prefill');
    const patientId = localStorage.getItem('patientId');
    const shouldPrefill = prefillNeeds === 'true';

    if (!token || !patientId) return;

    // If navigation state indicates edit, respect it (PatientEdit passes state)
    const navState: any = location.state;
    if (navState && navState.edit) {
      setIsEditMode(true);
      // capture candidateId from navigation state (do NOT persist to localStorage)
      if (navState.candidateId) {
        setNavCandidateId(Number(navState.candidateId));
      }
      // capture registration id if supplied (registrationId / registraionId)
      if (navState.registrationId && navState.edit) {
        setRegistraionId(String(navState.registrationId));
      }
    }

    console.log(prefillNeeds,"prefillNeeds")
    if (shouldPrefill) {
      setLoadingText('Loading enrollment...');
      setIsLoading(true);
      localStorage.setItem('prefill', 'false');
      localStorage.setItem('prefillId', patientId);

      try {
        const res = await axios.post<PrefillApiResponse>(
          `${config.appURL}/curable/candidatehistoryForPrefil`,
          { candidateId: patientId, type: 6 },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (res.status !== 200) return; 

        const data = res.data;

        if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {
          console.log('Prefill: empty body'); 
          return;
        }

  setIsEditMode(true);
        if (data.name) setName(data.name);
        if (data.mobileNo) setMobile(data.mobileNo);
        if (data.gender) {
          const g = String(data.gender);
          setGender(g.charAt(0).toUpperCase() + g.slice(1).toLowerCase());
        }
        if (data.dob) setDob(new Date(data.dob));
        setAge(data.age ?? '');
        if (data.address) setAddress(data.address);
        if (data.streetId != null) {
          if (data.streetId === 0) {
            setStreetId('000');
          } else {
            setStreetId(String(data.streetId));
          }
        }
        if (data.registraionId) setRegistraionId(data.registraionId);
        // persist campId from prefill response so it is available for createRevisit API
        if (data.campId != null) {
          localStorage.setItem('campId', String(data.campId));
        }
      } catch (err: any) {
        if (err?.response?.status && err.response.status !== 200) {
          alert('Failed to fetch prefill data. Please try again.');
        } else if (!err?.response) {
          alert('Network error fetching prefill data. Please try again.');
        }
        console.error('Prefill error:', err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  prefillData();
}, []);


  const handleGenderChange = (value: string) => setGender(value);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setName(value);
    if (value.length > 0 && value.length < 3) {
      setNameError('Please enter a minimum of 3 characters.');
    } else {
      setNameError('');
    }
  };

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    if (/^\d*$/.test(input)) setMobile(input); // Only numeric input
    if (input.length === 10) {
      checkDuplicateMobile(input);
    } else {
      setExistingPatientInfo(null);
      setShowDuplicatePopup(false);
    }
  };

  const checkDuplicateMobile = async (mobileNo: string) => {
    const token = localStorage.getItem('token');
    const campId = localStorage.getItem('campId');
    const hospitalId = localStorage.getItem('hospitalId');
    if (!token || !campId || !hospitalId) return;
    setIsCheckingDuplicate(true);
    try {
      const res = await axios.get(
        `${config.appURL}/curable/candidate/checkDuplicate?campId=${campId}&hospitalId=${hospitalId}&mobileNo=${mobileNo}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data: any = res.data;
      const isDuplicate = data && (data.duplicate === true || data.duplicate === 'true' || data.duplicate === 1);
      if (isDuplicate) {
        const patients = Array.isArray(data.candidateList) ? data.candidateList : [];
        setDuplicatePatients(patients);
        setShowDuplicatePopup(true);
      } else {
        setDuplicatePatients([]);
        setShowDuplicatePopup(false);
        setExistingPatientInfo(null);
      }
    } catch (err: any) {
      console.error('Duplicate check error:', err);
      setDuplicatePatients([]);
      setShowDuplicatePopup(false);
      setExistingPatientInfo(null);
    } finally {
      setIsCheckingDuplicate(false);
    }
  };

  const prefillExistingPatient = async (candidateId: number) => {
    const token = localStorage.getItem('token');
    const patientId = String(candidateId);
    if (!token) return;
    setIsLoading(true);
    setLoadingText('Loading patient details...');
    try {
      localStorage.setItem('candidateId', String(candidateId));
      localStorage.setItem('patientId', patientId);
      localStorage.setItem('prefill', 'true');
      const res = await axios.post<PrefillApiResponse>(
        `${config.appURL}/curable/candidatehistoryForPrefil`,
        { candidateId: patientId, type: 6 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.status === 200 && res.data) {
        const data = res.data;
        if (data.name) setName(data.name);
        if (data.mobileNo) setMobile(data.mobileNo);
        if (data.gender) {
          const g = String(data.gender);
          setGender(g.charAt(0).toUpperCase() + g.slice(1).toLowerCase());
        }
        if (data.dob) setDob(new Date(data.dob));
        setAge(data.age ?? '');
        if (data.address) setAddress(data.address);
        if (data.streetId != null) {
          if (data.streetId === 0) {
            setStreetId('000');
          } else {
            setStreetId(String(data.streetId));
          }
        }
        if (data.registraionId) setRegistraionId(data.registraionId);
        setIsEditMode(true);
        setNavCandidateId(candidateId);
        setExistingPatientInfo(data);
        setIsNewPatientOnNumber(false);
        setSelectedFromDuplicate(true);
        setShowDuplicatePopup(false);
      }
    } catch (err: any) {
      console.error('Prefill existing patient error:', err);
      alert('Failed to load patient details. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectPatient = (patient: any) => {
    prefillExistingPatient(patient.id);
  };

  const handleNewPatientOnNumber = () => {
    setShowDuplicatePopup(false);
    setDuplicatePatients([]);
    setExistingPatientInfo(null);
    setIsNewPatientOnNumber(true);
    setSelectedFromDuplicate(false);
    setIsEditMode(false);
    setNavCandidateId(null);
    localStorage.removeItem('candidateId');
    localStorage.removeItem('patientId');
    localStorage.removeItem('prefillId');
    localStorage.setItem('prefill', 'false');
    // Keep the entered mobile number; clear name and other prefilled fields
    setName('');
    setGender('');
    setDob(null);
    setAddress('');
    setStreetId('');
    setRegistraionId('');
  };

  const handleCancelDuplicate = () => {
    setShowDuplicatePopup(false);
    setDuplicatePatients([]);
    setExistingPatientInfo(null);
    // Clear mobile so user can re-enter or continue as new
    setMobile('');
  };

  const handleChangePatient = () => {
    // If the duplicate list was cleared (e.g. after choosing "New patient on
    // this number"), re-run the duplicate check so the popup shows patients.
    if (duplicatePatients.length === 0 && mobile.length === 10) {
      checkDuplicateMobile(mobile);
      return;
    }
    setShowDuplicatePopup(true);
  };

  const handleAddressChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setAddress(e.target.value);
    setIsSaveButtonEnabled(e.target.value.trim() !== '' && streetId.trim() !== '');
  };

  // const handleStreetIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   const input = e.target.value;
  
  //   // Only allow up to 3 digits, no letters
  //   if (/^\d{0,3}$/.test(input)) {
  //     setStreetId(input);
  //     setIsSaveButtonEnabled(address.trim() !== '' && input.trim() !== '');
  //   }
  // };
    const handleSave = async () => {
    // Validate name before save
    if (name.trim().length < 3) {
      setNameError('Please enter a minimum of 3 characters.');
            alert('Please enter a name minimum of 3 characters.');

      return;
    }
    const token = localStorage.getItem('token');
    const campId = localStorage.getItem('campId');
    const hospitalId = localStorage.getItem('hospitalId');


    // parse streetId defensively (null if empty) and skip strict validation when editing/prefill
    const streetIdValue = streetId.trim() !== '' ? parseInt(streetId, 10) : null;
    if (!isEditMode) {
      if (streetIdValue === null || !/^\d{3}$/.test(streetId) || streetId === '000') {
        alert('Street ID must be exactly 3 digits from 001 to 999.');
        return;
      }
    }

    if (!token) {
      alert('No token found. Please log in again.');
      return;
    }
       console.log(navCandidateId,"navCandidateId")

   const payload = {
  address,
  // send campId as number when present, otherwise null
  campId: campId ? parseInt(campId, 10) : null,
  streetId: streetIdValue,             // Convert to number (or null)
  reason,                              // Include reason directly in the payload
  hospitalId,
  name: name ? name : null,            // If value present, use it else null
  mobileNo: mobile ? mobile : null,    // Same check for mobile
  gender: gender ? gender.toUpperCase() : null, // Ensure uppercase only if present
  age: age ? age : null,               // Send value else null
  // include candidateId only when editing / a candidate is selected
  ...(navCandidateId ? { id: navCandidateId } : {}),
  // include registration id for prefill/edit flows when available
    ...(navCandidateId ? { registraionId: registraionId } : null),

  screenId: 2,                         // constant value for identify the screen type
      revisitStatus:searchflow && enrolled ? 1 : 0                 // constant value for identify the screen type
};
console.log(payload,"payload")

    try {
      setLoadingText('Saving enrollment...');
      setIsLoading(true);
      const response = await axios.post(`${config.appURL}/curable/saveCandidate`, payload, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 200) {
        navigate('/SuccessMessagePatient', {
          state: { clickId: response.data, hideNextEnrollment:isEditMode? true:false },
        });
      }
    } catch (error) {
      console.error('Error saving candidate:', error);
      alert('Failed to save candidate. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

 const finalvisitcall = async (e: React.FormEvent) => {
  e.preventDefault();

  const token = localStorage.getItem('token');
  const campId = localStorage.getItem('campId') || location.state?.campId;
  const hospitalId = localStorage.getItem('hospitalId');
  const patientId = localStorage.getItem('patientId');

  try {
    const response = await axios.post(
      `${config.appURL}/curable/createRevisit`,
      {
        age: age ? age : 0,
        campId: campId ? parseInt(campId, 10) : null,
        gender: gender ? gender.toUpperCase() : null,
        hospitalId: Number(hospitalId),
        id: patientId,
        dob: dob ? dob.toISOString().split('T')[0] : null,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
console.log(searchNameFromBox,"searchNameFromBox3",response.data)
    if (response.data === 1 || response.data === '1') {
      navigate('/PatientSearchPage', {
        state: {
          searchflow: true,
          registrationId: registraionId,
          searchName:searchNameValue,
          enrolled:enrolled
        },
      });
      return;
    }

    if (Array.isArray(response.data) && response.data.length > 0) {
      navigate('/ClinicSearchPage', {
        state: {
          searchflow: true,
          registrationId: response.data[0].registraionId,
                    enrolled:enrolled

        },
      });
    }

  } catch (error) {
    console.error('Error fetching patients:', error);
  }
};
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const token = localStorage.getItem('token');
    const campId = localStorage.getItem('campId');
    const hospitalId = localStorage.getItem('hospitalId');

  setMobileError('');
  setStreetIdError('');
  setGenderError('');
  let hasError = false;

  if (name.trim().length < 3) {
    setNameError('Please enter a minimum of 3 characters.');
    hasError = true;
  }

  if (mobile.length < 10) {
    setMobileError('Mobile number must be exactly 10 digits.');
    hasError = true;
  }

  if (!isEditMode && streetId.trim() !== '') {
    if (!/^\d{3}$/.test(streetId) || streetId === '000') {
      setStreetIdError('Street ID must be 3 digits from 001 to 999.');
      hasError = true;
    }
  }
  if (!gender) {
    setGenderError('Please select gender.');
    hasError = true;
  }

  if (hasError) return;

    if (!token) {
      alert('No token found. Please log in again.');
      return;
    }

    if (!hospitalId) {
      alert('No hospital ID found. Please ensure hospitalId is set in local storage.');
      return;
    }

       let getprefillid= localStorage.getItem('prefillId');
       console.log(getprefillid,isEditMode,"navCandidateId")


    const isExistingPatient = isEditMode && navCandidateId != null;
    // Picked from the duplicate popup: use the save API but with a normal-enroll
    // payload (type/screenId = 1) while still sending the selected candidate id.
    const isFromDuplicate = selectedFromDuplicate && navCandidateId != null;

    const payload = {
      name,
      mobileNo: mobile,
      gender: gender.toUpperCase(),
      registraionId: registraionId?registraionId:null,
      age,
      address,
      streetId: parseInt(streetId, 10) || 0,
      hospitalId: parseInt(hospitalId, 10),
      campId: campId ? parseInt(campId, 10) : null,
      id: isExistingPatient ? navCandidateId : null,
      type: isFromDuplicate ? 1 : (isExistingPatient ? 2 : 1),
      screenId: isFromDuplicate ? 1 : (isExistingPatient ? 2 : 1),
      // duplicate flag: true only when the patient was picked from the duplicate
      // popup; false for a brand-new patient on this number.
      duplicate: isFromDuplicate ? true : false,
      revisitStatus:searchflow && enrolled ? 1 : 0
    };
    console.log(payload,"payload")

    try {
      setLoadingText(isExistingPatient ? 'Linking patient to camp...' : 'Enrolling participant...');
      setIsLoading(true);
      const apiUrl = (isExistingPatient && !isFromDuplicate)
        ? `${config.appURL}/curable/saveCandidate`
        : `${config.appURL}/curable/candidate`;
      const response = await axios.post(apiUrl, payload, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 200) {
        if (isExistingPatient && !isFromDuplicate) {
          // Existing patient: create only CandidateCampMapping, do not create duplicate Candidate
          localStorage.setItem('patientId', String(navCandidateId));
          localStorage.setItem('patientName', existingPatientInfo?.name || name);
          localStorage.setItem('registraionId', existingPatientInfo?.registraionId || registraionId);
          const participantValue = `${existingPatientInfo?.name || name} ${existingPatientInfo?.age || age}/${existingPatientInfo?.gender || gender}`;
          localStorage.setItem('participant', participantValue);
          localStorage.setItem('participantage', `${existingPatientInfo?.age || age}`);
          localStorage.removeItem('prefillId');
          localStorage.setItem('justCreatedPatient', 'false');
          navigate('/DiseaseSpecificDetails', {
            state: {
              searchName: searchNameValue,
              searchflow,
            }
          });
        } else {
          const data = response.data as { id: number; name: string; registraionId: string; age: number; gender: string };
          localStorage.setItem('patientId', data.id.toString());
          localStorage.setItem('patientName', data.name);
          localStorage.setItem('registraionId', data.registraionId);
          const participantValue = `${data.name} ${data.age}/${data.gender}`;
          const setage = data.age;
          localStorage.setItem('participant', participantValue);
          localStorage.setItem('participantage', `${setage}`);
          localStorage.removeItem('prefillId');
          localStorage.setItem('justCreatedPatient', 'true');
          navigate('/DiseaseSpecificDetails', {
            state: {
              searchName: searchNameValue,
              searchflow,
            }
          });
        }
      }
    } catch (error) {
      console.error('Error during enrollment:', error);
      alert('Failed to enroll. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const openModal = () => {
    if (!address.trim()) {
      alert('Address cannot be empty. Enter the address and click on Save');
      return; // Prevent the save action
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
  };

  const handleReasonChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked, value } = e.target;

    setReason((prevReason) => {
      if (checked) {
        // Add the option to the reason if it's checked
        return prevReason ? `${prevReason}, ${value}` : value;
      } else {
        // Remove the option from the reason if it's unchecked
        return prevReason
          .split(', ')
          .filter((option) => option !== value)
          .join(', ');
      }
    });
  };

  return (
    <div>
      <div className="container2">
        <Loader isLoading={isLoading} text={loadingText} />
        <Header1 />
        <form className="clinic-details-form-newscreening" onSubmit={handleSubmit}>
          
          <h1 className="new-screening-title">New Screening Enrollment</h1>

          <div className="form-group">
  <label style={{ color: 'black' }}><strong>Mobile Number</strong> <span style={{ color: 'red' }}>*</span>:</label>
<input
  type="text" // Use text to enable maxLength
  inputMode="numeric" // Mobile number keyboard
  pattern="[0-9]*" // Accept only digits
  placeholder="Enter Mobile Number"
  value={mobile}
  maxLength={10}
  onChange={(e) => {
    const value = e.target.value.replace(/\D/g, ''); // Remove non-digits
    if (value.length <= 10) {
      setMobile(value);
      if (value.length < 10) {
        setMobileError('Mobile number must be 10 digits.');
        setExistingPatientInfo(null);
        setIsNewPatientOnNumber(false);
        setShowDuplicatePopup(false);
      } else {
        setMobileError('');
        checkDuplicateMobile(value);
      }
    }
  }}
  required
/>
{mobileError && <p className="errors_message">{mobileError}</p>}
</div>

{existingPatientInfo && (
  <div className="existing-patient-indicator">
    <span className="existing-patient-label">Existing patient</span>
    <span className="existing-patient-divider" aria-hidden="true">·</span>
    <span className="existing-patient-id">
      ID <strong>{existingPatientInfo?.registraionId || registraionId}</strong>
    </span>
    <button
      type="button"
      className="existing-patient-change"
      onClick={handleChangePatient}
    >
      Change
    </button>
  </div>
)}

{!existingPatientInfo && isNewPatientOnNumber && (
  <div className="existing-patient-indicator new-patient-indicator">
    <span className="new-patient-label">New patient on this number</span>
    <span className="existing-patient-divider" aria-hidden="true">·</span>
    <button
      type="button"
      className="existing-patient-change"
      onClick={handleChangePatient}
    >
      Change
    </button>
  </div>
)}

      <div className="form-group">
      <label style={{ color: 'black' }}> <strong>Name</strong><span style={{ color: 'red' }}>*</span>:</label>
      <input
        type="text"
        placeholder="Enter Name"
        value={name}
        onChange={handleNameChange}
        required
      />
      {nameError && <p className="errors_message">{nameError}</p>}
      </div>

          <div className="form-group">
            <label style={{ color: 'black' }}><strong>Gender</strong> <span style={{ color: 'red' }}>*</span>:</label>
            <div className="gender-group">
              {['Male', 'Female', 'Other'].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`gender-btn ${gender === value ? 'active' : ''}`}
                  onClick={() => handleGenderChange(value)}
                >
                  {value}
                  
                </button>
                
              ))}
              
            </div>
            {genderError && <p className="errors_message">{genderError}</p>}

          </div>
    
          <div className="form-group">
            <label style={{ color: 'black' }}><strong>Age</strong> <span style={{ color: 'red' }}>*</span>:</label>
            <input
              type="number"
              placeholder="Enter Age"
              value={age}
              onChange={(e) => {
                const value = e.target.value;
                const numeric = Number(value);
                if (value === '' || (numeric >= 1 && numeric <= 100)) {
                  setAge(value === '' ? '' : numeric);
                }
              }}
              min={1}
              max={100}
              step={1}
              required
              onWheel={(e) => e.currentTarget.blur()} // Prevent scroll change
              onKeyDown={(e) => {
                if (
                  ['e', 'E', '+', '-', '.'].includes(e.key)
                ) {
                  e.preventDefault(); // Disallow invalid characters
                }
              }}
            />
          </div>

         
        

          <div className="form-group">
            <label style={{ color: 'black' }}><strong>Address:</strong> </label>
            <textarea
              placeholder="Enter Address"
              value={address}
              onChange={handleAddressChange}
            />
          </div>

          <div className="form-group">
            <label style={{ color: 'black', marginTop:'-7px', marginBottom:'-2px' }}><strong>Street ID:</strong> </label>
      <input
  type="text"
  placeholder="Enter Street ID"
  value={streetId}
  onChange={(e) => {
    const input = e.target.value;
    setStreetId(input);

    if (!isEditMode) {
      if (!/^\d{3}$/.test(input)) {
        setStreetIdError('Street ID must be exactly 3 digits (e.g., 001, 123).');
      } else if (input === '000') {
        setStreetIdError('Street ID cannot be 000.');
      } else {
        setStreetIdError('');
      }
    }
  }}
  maxLength={3}
  inputMode="numeric"
  disabled={isEditMode}
/>


{streetIdError && !isEditMode && <p className="errors_message">{streetIdError}</p>}

          </div>
          {showModal && (
  <div className="custom-modal">
    <div className="custom-modal-content">
      <h2 className="custom-modal-title">How would you like to tag this participant?</h2>

      <div className="custom-form-group">
        <select 
          className="custom-select" 
          value={reason} 
          onChange={(e) => setReason(e.target.value)}
        >
          <option value="">Select Reason</option>
          <option value="Refused">Refused</option>
          <option value="Door Locked">Door Locked</option>
          <option value="Work Daily Worker">Work Daily Worker</option>
          <option value="Work Out Of Station">Work Out Of Station</option>
          <option value="Out Of Station - Short Visit">Out Of Station - Short Visit</option>
          <option value="Already Screened">Already Screened</option>
          <option value="Settled OutStation">Settled OutStation</option>
          <option value="Medical Reasons">Medical Reasons</option>
        </select>
      </div>

      <div className="custom-modal-buttons">
        <button 
          className="Next-button Next-button_home" 
          type="button" 
          onClick={closeModal}
        >
          Close
        </button>
        <button 
          className="custom-modal-button custom-save-button" 
          type="button" 
          onClick={handleSave}
        >
          Save
        </button>
      </div>
    </div>
  </div>
)}

          {showDuplicatePopup && (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(20,30,50,.35)',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
    }}
    onClick={handleCancelDuplicate}
  >
    <div
      style={{
        background: '#fff',
        borderRadius: '16px',
        padding: '18px 16px',
        boxShadow: '0 12px 32px rgba(0,0,0,.25)',
        color: '#1A2440',
        maxWidth: '440px',
        width: '100%',
        maxHeight: '80vh',
        overflowY: 'auto',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ fontFamily: '"Sora","Segoe UI",system-ui,sans-serif', fontSize: '16px', color: '#0B3B6F', fontWeight: '700', marginBottom: '2px' }}>
        Already registered on {mobile}
      </div>
      <div style={{ fontSize: '12.5px', color: '#5A6680', marginBottom: '10px' }}>
        Is the patient one of them?
      </div>
      {isCheckingDuplicate ? (
        <p style={{ textAlign: 'center', color: '#5A6680', fontSize: '13px', margin: '12px 0' }}>
          Checking for existing patients…
        </p>
      ) : (
        <>
          {duplicatePatients.length > 0 ? (
            duplicatePatients.map((patient, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  width: '100%',
                  textAlign: 'left',
                  background: '#fff',
                  border: '1.5px solid #D7E6F5',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  marginBottom: '8px',
                  fontSize: '14px',
                  color: '#1A2440',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                  <span style={{ fontWeight: '700', color: '#1A2440', fontSize: '14px' }}>
                    {patient.name}
                    {patient.age != null && patient.age !== '' ? ` · ${patient.age}` : ''}
                    {patient.gender ? ` · ${patient.gender}` : ''}
                  </span>
                  <span style={{ fontSize: '12.5px', color: '#5A6680' }}>
                    {patient.registraionId || 'N/A'}
                  </span>
                  <span style={{ fontSize: '12.5px', color: '#5A6680' }}>
                    Registered: {formatToYmd(patient.createdDate) || 'N/A'}
                    {patient.screeningCount != null && patient.screeningCount > 0
                      ? ` · ${patient.screeningCount} screenings`
                      : ''}
                  </span>
                </div>
                <span
                  style={{ color: '#C2449A', fontWeight: '700', fontSize: '13px', whiteSpace: 'nowrap', cursor: 'pointer' }}
                  onClick={() => handleSelectPatient(patient)}
                >
                  Select &gt;
                </span>
              </div>
            ))
          ) : (
            <p style={{ textAlign: 'center', color: '#5A6680', fontSize: '13px' }}>No matching patients found.</p>
          )}
          <button
            type="button"
            onClick={handleNewPatientOnNumber}
            disabled={isCheckingDuplicate}
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '15px',
              background: '#fff',
              border: '1.5px solid #C2449A',
              borderRadius: '8px',
              color: '#C2449A',
              fontWeight: '600',
              marginTop: '4px',
              cursor: isCheckingDuplicate ? 'not-allowed' : 'pointer',
            }}
          >
            New patient on this number
          </button>
        </>
      )}
    </div>
  </div>
)}

          <center>
            <div className="buttons">
           
             {enrolled && searchflow? <button
                type="button"
                className="Next-button"
 onClick={(e) => finalvisitcall(e)}
              >
                Go to screening
              </button>:<button
                type="button"
                className="Next-button"
                onClick={openModal}

              >
                Save
              </button>}
              <button type="submit" className="Finish-button">
                Enroll
              </button>
            </div>
          </center>
        </form>
        <br/>
      <footer className="footer-container-fixed">
        <div className="footer-content">
          <p className="footer-text">Powered By</p>
          <img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" />
        </div>
      </footer>
      </div>
    </div>
  );
};

export default NewScreeningEnrollment;
