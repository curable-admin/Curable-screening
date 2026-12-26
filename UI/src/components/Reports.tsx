import React, { useState, useEffect, useRef } from "react";
import { Calendar } from "primereact/calendar";
import {
  components,
  GroupBase,
  InputActionMeta,
  MultiValue,
  MultiValueProps,
} from "react-select";
import axios from "axios";
import Header1 from "./Header1";
import AppMultiSelect from "./common/AppMultiSelect";
import config from "../config";

interface ClinicOption {
  campId: number;
  campIdPrefix: string;
  campName: string;
}

interface CampSelectOption {
  value: number;
  label: string;
}

const ReportMultiValue = (
  props: MultiValueProps<CampSelectOption, true, GroupBase<CampSelectOption>>
) => {
  if (props.data.value === -1) return null;
  return <components.MultiValue {...props} />;
};

const Reports: React.FC = () => {
  const [campOptions, setCampOptions] = useState<ClinicOption[]>([]);
  const [selectedCamps, setSelectedCamps] = useState<number[]>([]);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [downloadBy, setDownloadBy] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const downloadLockRef = useRef<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const token = localStorage.getItem("token");
  const didFetch = useRef(false);
  const campLabelMap = useRef<Map<number, string>>(new Map());
  const lastFilterRef = useRef<string>("");

  // Our synthetic "Select All" option
  const selectAllOption: ClinicOption = {
    campId: -1,
    campIdPrefix: "ALL",
    campName: "Select All",
  };

  // --- API: Fetch camps (with optional search) ---
  const fetchCamps = async (searchInput: string = "") => {
    try {
      const userId = localStorage.getItem("userId");
      const roleId = localStorage.getItem("roleId");
      const hospitalId = localStorage.getItem("hospitalId");
      setLoading(true);

      const response = await axios.post<ClinicOption[]>(
        `${config.appURL}/curable/activecampForReports`,
        {
          search: searchInput,
          userId: Number(userId),
          roleId: Number(roleId),
          hospitalId: Number(hospitalId),
          stage: 1,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const camps = response.data || [];
      camps.forEach((camp) => campLabelMap.current.set(camp.campId, camp.campName));
      setCampOptions(camps);
    } catch (error) {
      console.error("Error fetching camps:", error);
      alert("Failed to fetch camps. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!didFetch.current) {
      fetchCamps();
      didFetch.current = true;
    }
  }, []);

  const handleCampInputChange = (inputValue: string, meta: InputActionMeta) => {
    if (meta.action === "input-change") {
      lastFilterRef.current = inputValue;
      fetchCamps(inputValue);
    }
  };

  const handleCampMenuClose = () => {
    if (lastFilterRef.current) {
      lastFilterRef.current = "";
      fetchCamps("");
    }
  };

  // --- Utils ---
  const formatDate = (date: Date | null) => {
    if (!date) return null;
    const d = new Date(date);
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, "0");
    const day = d.getDate().toString().padStart(2, "0");
    return `${year}-${month}-${day}`; // yyyy-MM-dd in local time
  };

  const isAllSelected = (vals: number[], options: ClinicOption[]) =>
    vals.filter((v) => v !== -1).length === options.length &&
    options.length > 0;

  // Keep the "Select All" tick in sync if options list changes after selection
  useEffect(() => {
    setSelectedCamps((prev) => {
      const withoutAll = prev.filter((v) => v !== -1);
      if (isAllSelected(withoutAll, campOptions)) {
        return [-1, ...withoutAll];
      }
      return withoutAll;
    });
  }, [campOptions]);

  // --- MultiSelect change handler (with Select All tick logic) ---
  const handleCampChange = (selectedOptions: MultiValue<CampSelectOption>) => {
    const next = (selectedOptions || []).map((opt) => opt.value);
    const wasAll = selectedCamps.includes(selectAllOption.campId); // had -1 before?
    const hasAllMarkerNow = next.includes(selectAllOption.campId); // has -1 now?

    // User just turned "Select All" ON
    if (!wasAll && hasAllMarkerNow) {
      setSelectedCamps([
        selectAllOption.campId,
        ...campOptions.map((c) => c.campId),
      ]);
      return;
    }

    // User just turned "Select All" OFF
    if (wasAll && !hasAllMarkerNow) {
      setSelectedCamps([]);
      return;
    }

    // Normal option clicked
    const cleaned = next.filter((v) => v !== selectAllOption.campId);
    if (isAllSelected(cleaned, campOptions)) {
      setSelectedCamps([selectAllOption.campId, ...cleaned]); // show -1 tick
    } else {
      setSelectedCamps(cleaned); // ensure -1 is absent
    }
  };

  const campSelectOptions: CampSelectOption[] = [
    { value: selectAllOption.campId, label: selectAllOption.campName },
    ...campOptions.map((c) => ({ value: c.campId, label: c.campName })),
  ];

  const selectedCampValues: CampSelectOption[] = selectedCamps.map((id) => ({
    value: id,
    label:
      id === selectAllOption.campId
        ? selectAllOption.campName
        : campLabelMap.current.get(id) ||
          campOptions.find((c) => c.campId === id)?.campName ||
          String(id),
  }));


  // --- Download ---
  const handleDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (downloadLockRef.current) return;

    if (!startDate || !endDate || !downloadBy) {
      setErrorMsg("Please fill all fields before downloading.");
      return;
    }

    if (startDate > endDate) {
      setErrorMsg("Start date cannot be after end date.");
      return;
    }
        if (downloadBy === "Consolidated" && startDate && endDate) {
      const maxDate = new Date(startDate);
      maxDate.setMonth(maxDate.getMonth() + 1);

      if (endDate > maxDate) {
        setErrorMsg("For Consolidated Report, the selected date range cannot exceed one month.");
        return;
      }
    }

    setErrorMsg("");
    downloadLockRef.current = true;
    setIsDownloading(true);

    try {
      const userId = localStorage.getItem("userId");
      const roleId = localStorage.getItem("roleId");
      const hospitalId = localStorage.getItem("hospitalId");

      // If none chosen, send all campIds; otherwise drop -1 marker
      const idsToSend =
        selectedCamps.length > 0
          ? selectedCamps.filter((id) => id !== -1)
          : campOptions.map((camp) => camp.campId);

      const response = await axios.post(
        `${config.appURL}/curable/camps-report`,
        {
          ids: idsToSend,
          startDate: formatDate(startDate),
          endDate: formatDate(endDate),
          reportType: downloadBy,
          userId: Number(userId),
          roleId: Number(roleId),
          hospitalId: Number(hospitalId),
        },
        {
          responseType: "blob",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.data || (response.data as Blob).size === 0) {
        alert("No data available for selected filters.");
        return;
      }

      const blob = new Blob([response.data as Blob], {
        type: "text/csv;charset=utf-8;",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const currentDate = new Date().toISOString().split("T")[0];

      link.href = url;
      link.setAttribute("download", `${downloadBy}_Report_${currentDate}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Error downloading report:", error);
      alert("Failed to download report. Please try again.");
    } finally {
      downloadLockRef.current = false;
      setIsDownloading(false);
    }
  };

  return (
    <div className="app-card">
      <form className="app-form" onSubmit={handleDownload}>
        <Header1 />
        <h1 className="app-page-title">Reports</h1>

        <div className="app-form-group">
          <label className="app-label">
            Start Date<span className="report-required">*</span>:
          </label>
          <div className="input-with-icon">
            <Calendar
              value={startDate}
              onChange={(e) => setStartDate(e.value as Date | null)}
              placeholder="Select Start Date"
              dateFormat="dd/mm/yy"
              maxDate={endDate || undefined}
            />
            <img
              src="./assets/Calendar.png"
              className="clinic-id-icon"
              alt="calendar icon"
            />
          </div>
        </div>

        <div className="app-form-group">
          <label className="app-label">
            End Date<span className="report-required">*</span>:
          </label>
          <div className="input-with-icon">
            <Calendar
              value={endDate}
              onChange={(e) => setEndDate(e.value as Date | null)}
              placeholder="Select End Date"
              dateFormat="dd/mm/yy"
              minDate={startDate || undefined}
            />
            <img
              src="./assets/Calendar.png"
              className="clinic-id-icon"
              alt="calendar icon"
            />
          </div>
        </div>

        <div className="app-form-group">
          <label className="app-label">
            Report Type<span className="report-required">*</span>:
          </label>
          <select
            className="app-input"
            value={downloadBy}
            onChange={(e) => setDownloadBy(e.target.value)}
          >
            <option value="">Select</option>
            <option value="Outreachclinic">Outreach Clinic</option>
            <option value="Patientregistration">Patient Registration</option>
            <option value="Screening">Screening</option>
            <option value="Clinical_Evaluation">Clinical Evaluation</option>
            <option value="SavedPatient">Saved Patient</option>
            <option value="Consolidated">Consolidated Report</option>
          </select>
        </div>

        {/* MultiSelect with custom "Select All" row */}
        <div className="app-form-group">
          <label className="app-label">
            Outreach Clinic Name:
          </label>
          <AppMultiSelect<CampSelectOption>
            options={campSelectOptions}
            value={selectedCampValues}
            onChange={handleCampChange}
            onInputChange={handleCampInputChange}
            onMenuClose={handleCampMenuClose}
            isLoading={loading}
            placeholder={loading ? "Loading camps..." : "Select Outreach Clinics"}
            components={{ MultiValue: ReportMultiValue }}
          />
        </div>

        {errorMsg && (
          <p className="app-error-text" style={{ textAlign: "center", marginTop: "8px" }}>
            {errorMsg}
          </p>
        )}

        <div className="app-form-actions is-single">
          <button type="submit" className="app-btn-primary" disabled={isDownloading}>
            {isDownloading ? "Downloading..." : "Download"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Reports;
