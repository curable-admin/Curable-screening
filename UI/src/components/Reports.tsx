import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { Calendar } from "primereact/calendar";
import "primereact/resources/themes/saga-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import {
  components,
  GroupBase,
  InputActionMeta,
  MultiValue,
  MultiValueProps,
  ValueContainerProps,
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

interface SpecialtyOption {
  id: number;
  name: string;
  description: string | null;
}

const SPECIALTY_REPORT_TYPES = [
  "SCREENING",
  "CLINICAL",
  "CONSOLIDATION",
];

const MAX_MEASURE_CANDIDATES = 20;
const CHIP_GAP = 6;
const INPUT_RESERVE = 4;

const ReportMultiValue = (
  props: MultiValueProps<CampSelectOption, true, GroupBase<CampSelectOption>>
) => {
  if (props.data.value === -1) return null;
  return <components.MultiValue {...props} />;
};

const createSummaryValueContainer = (allLabel: string) => {
  const SummaryValueContainer = (
    props: ValueContainerProps<CampSelectOption, true, GroupBase<CampSelectOption>>
  ) => {
    const wrapRef = useRef<HTMLDivElement>(null);
    const ghostRowRef = useRef<HTMLDivElement>(null);
    const ghostBadgeRef = useRef<HTMLSpanElement>(null);
    const [containerWidth, setContainerWidth] = useState<number>(0);
    const [visibleCount, setVisibleCount] = useState<number>(1);

    const selectedValues = props.getValue();
    const hasAllMarker = selectedValues.some((opt) => opt.value === -1);
    const actualSelected = selectedValues.filter((opt) => opt.value !== -1);
    const totalAvailable = (props.options as CampSelectOption[]).filter(
      (opt) => opt.value !== -1
    ).length;
    const isAllSelected =
      actualSelected.length > 0 &&
      (hasAllMarker ||
        (totalAvailable > 0 &&
          actualSelected.length === totalAvailable &&
          !props.selectProps.inputValue));

    const candidates = actualSelected.slice(0, MAX_MEASURE_CANDIDATES);
    const selectionKey = `${actualSelected.length}:${candidates
      .map((opt) => opt.value)
      .join(",")}`;

    useLayoutEffect(() => {
      const el = wrapRef.current;
      if (!el) return;

      const updateWidth = () => {
        const nextWidth = el.clientWidth;
        setContainerWidth((prev) => (prev === nextWidth ? prev : nextWidth));
      };

      updateWidth();

      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }, [actualSelected.length, isAllSelected]);

    useLayoutEffect(() => {
      if (isAllSelected || actualSelected.length <= 1) {
        setVisibleCount(actualSelected.length);
        return;
      }

      const ghostRow = ghostRowRef.current;
      const ghostBadge = ghostBadgeRef.current;
      if (!ghostRow || !containerWidth) return;

      const chipEls = Array.from(
        ghostRow.querySelectorAll<HTMLElement>("[data-chip-mirror]")
      );
      const chipWidths = chipEls.map((chip) =>
        Math.ceil(chip.getBoundingClientRect().width)
      );
      const badgeWidth = ghostBadge
        ? Math.ceil(ghostBadge.getBoundingClientRect().width)
        : 76;

      const availableWidth = containerWidth - INPUT_RESERVE;

      // Check if all selected chips fit without needing a "+more" badge
      if (chipWidths.length === actualSelected.length) {
        const totalAllWidth =
          chipWidths.reduce((sum, w) => sum + w, 0) +
          Math.max(0, chipWidths.length - 1) * CHIP_GAP;
        if (totalAllWidth <= availableWidth) {
          setVisibleCount(actualSelected.length);
          return;
        }
      }

      // Reserve space for the "+N more" badge and fit as many chips as possible
      const budget = availableWidth - badgeWidth - CHIP_GAP;
      let used = 0;
      let count = 0;
      for (let i = 0; i < chipWidths.length; i++) {
        const needed = (count > 0 ? CHIP_GAP : 0) + chipWidths[i];
        if (used + needed <= budget) {
          used += needed;
          count++;
        } else {
          break;
        }
      }

      setVisibleCount(Math.max(1, count));
    }, [containerWidth, selectionKey, isAllSelected, actualSelected.length]);

    const childList = Array.isArray(props.children)
      ? props.children
      : [props.children];
    const [valuesNode, inputNode] = childList;

    const valueElements =
      actualSelected.length > 0 && !isAllSelected
        ? React.Children.toArray(valuesNode).filter((child) => {
            if (!React.isValidElement<{ data?: CampSelectOption }>(child)) {
              return false;
            }
            return child.props?.data?.value !== -1;
          })
        : [];

    const clampedVisible = Math.min(
      Math.max(1, visibleCount),
      valueElements.length
    );
    const visibleValues = valueElements.slice(0, clampedVisible);
    const remainingCount = actualSelected.length - clampedVisible;

    return (
      <components.ValueContainer {...props}>
        {actualSelected.length === 0 ? (
          valuesNode
        ) : (
          <div className="report-ms-measure-wrap" ref={wrapRef}>
            {isAllSelected ? (
              <span className="app-multiselect-summary-pill">
                {allLabel} ({actualSelected.length})
              </span>
            ) : (
              <>
                {visibleValues}
                {remainingCount > 0 && (
                  <span className="app-multiselect-more-badge">
                    +{remainingCount} more
                  </span>
                )}
                {actualSelected.length > 1 && (
                  <div
                    className="report-ms-ghost-row"
                    ref={ghostRowRef}
                    aria-hidden="true"
                  >
                    {candidates.map((opt) => (
                      <span
                        key={opt.value}
                        data-chip-mirror="true"
                        className="app-multiselect__multi-value"
                      >
                        <span className="app-multiselect__multi-value__label">
                          {opt.label}
                        </span>
                        <span className="app-multiselect__multi-value__remove report-ms-ghost-remove" />
                      </span>
                    ))}
                    <span
                      ref={ghostBadgeRef}
                      className="app-multiselect-more-badge"
                    >
                      +{actualSelected.length} more
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        )}
        {inputNode}
      </components.ValueContainer>
    );
  };

  return SummaryValueContainer;
};

const CampValueContainer = createSummaryValueContainer(
  "All Outreach Clinics selected"
);
const SpecialtyValueContainer = createSummaryValueContainer(
  "All Specialties selected"
);

const Reports: React.FC = () => {
  const [campOptions, setCampOptions] = useState<ClinicOption[]>([]);
  const [selectedCamps, setSelectedCamps] = useState<number[]>([]);
  const [specialtyOptions, setSpecialtyOptions] = useState<SpecialtyOption[]>([]);
  const [selectedSpecialties, setSelectedSpecialties] = useState<number[]>([]);
  const [specialtyLoading, setSpecialtyLoading] = useState<boolean>(false);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [downloadBy, setDownloadBy] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const downloadLockRef = useRef<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const token = localStorage.getItem("token");
  const didFetch = useRef(false);
  const didFetchSpecialties = useRef(false);
  const campLabelMap = useRef<Map<number, string>>(new Map());
  const lastFilterRef = useRef<string>("");

  const showSpecialtyField = SPECIALTY_REPORT_TYPES.includes(downloadBy);

  // Our synthetic "Select All" option
  const selectAllOption: ClinicOption = {
    campId: -1,
    campIdPrefix: "ALL",
    campName: "Select All",
  };

  const selectAllSpecialtyOption: SpecialtyOption = {
    id: -1,
    name: "Select All",
    description: null,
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

  // --- API: Fetch specialties for Screening / Clinical / Consolidated reports ---
  const fetchSpecialties = async () => {
    const hospitalId = localStorage.getItem("hospitalId");
    if (!hospitalId) {
      didFetchSpecialties.current = false;
      return;
    }

    try {
      setSpecialtyLoading(true);
      const response = await axios.get<SpecialtyOption[]>(
        `${config.appURL}/curable/campdiseases/specialists/${hospitalId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSpecialtyOptions(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Error fetching specialties:", error);
      didFetchSpecialties.current = false;
      setSpecialtyOptions([]);
    } finally {
      setSpecialtyLoading(false);
    }
  };

  useEffect(() => {
    if (showSpecialtyField) {
      if (!didFetchSpecialties.current) {
        didFetchSpecialties.current = true;
        fetchSpecialties();
      }
    } else {
      setSelectedSpecialties([]);
    }
  }, [showSpecialtyField]);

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

  useEffect(() => {
    setSelectedSpecialties((prev) => {
      const withoutAll = prev.filter((v) => v !== selectAllSpecialtyOption.id);
      if (
        withoutAll.length === specialtyOptions.length &&
        specialtyOptions.length > 0
      ) {
        return [selectAllSpecialtyOption.id, ...withoutAll];
      }
      return withoutAll;
    });
  }, [specialtyOptions]);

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

  const handleSpecialtyChange = (
    selectedOptions: MultiValue<CampSelectOption>
  ) => {
    const next = (selectedOptions || []).map((opt) => opt.value);
    const allId = selectAllSpecialtyOption.id;
    const wasAll = selectedSpecialties.includes(allId);
    const hasAllMarkerNow = next.includes(allId);

    if (!wasAll && hasAllMarkerNow) {
      setSelectedSpecialties([allId, ...specialtyOptions.map((s) => s.id)]);
      return;
    }

    if (wasAll && !hasAllMarkerNow) {
      setSelectedSpecialties([]);
      return;
    }

    const cleaned = next.filter((v) => v !== allId);
    if (
      cleaned.length === specialtyOptions.length &&
      specialtyOptions.length > 0
    ) {
      setSelectedSpecialties([allId, ...cleaned]);
    } else {
      setSelectedSpecialties(cleaned);
    }
  };

  const specialtySelectOptions: CampSelectOption[] =
    specialtyOptions.length > 0
      ? [
          {
            value: selectAllSpecialtyOption.id,
            label: selectAllSpecialtyOption.name,
          },
          ...specialtyOptions.map((s) => ({ value: s.id, label: s.name })),
        ]
      : [];

  const selectedSpecialtyValues: CampSelectOption[] = selectedSpecialties.map(
    (id) => ({
      value: id,
      label:
        id === selectAllSpecialtyOption.id
          ? selectAllSpecialtyOption.name
          : specialtyOptions.find((s) => s.id === id)?.name || String(id),
    })
  );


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

      // Send selected specialty IDs (excluding -1 "Select All" marker), or null if none selected
      const specialtiesToSend = showSpecialtyField
        ? selectedSpecialties.filter((id) => id !== selectAllSpecialtyOption.id)
        : [];

      const response = await axios.post(
        `${config.appURL}/curable/api/reports/dynamic-screening/csv`,
        {
          campIds: idsToSend,
          startDate: formatDate(startDate),
          endDate: formatDate(endDate),
          reportType: downloadBy,
          userId: Number(userId),
          roleId: Number(roleId),
          hospitalId: Number(hospitalId),
          specialties: specialtiesToSend.length > 0 ? specialtiesToSend : null,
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
              appendTo={document.body}
              baseZIndex={1200}
              panelClassName="report-datepicker-panel"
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
              appendTo={document.body}
              baseZIndex={1200}
              panelClassName="report-datepicker-panel"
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
            <option value="SCREENING">Screening</option>
            <option value="CLINICAL">Clinical Evaluation</option>
            <option value="SavedPatient">Saved Patient</option>
            <option value="CONSOLIDATION">Consolidated Report</option>
          </select>
        </div>

        {showSpecialtyField && (
          <div className="app-form-group">
            <label className="app-label">Specialty:</label>
            <AppMultiSelect<CampSelectOption>
              className="report-multiselect"
              options={specialtySelectOptions}
              value={selectedSpecialtyValues}
              onChange={handleSpecialtyChange}
              isLoading={specialtyLoading}
              placeholder={
                specialtyLoading
                  ? "Loading specialties..."
                  : "Select Specialties"
              }
              components={{
                MultiValue: ReportMultiValue,
                ValueContainer: SpecialtyValueContainer,
              }}
            />
          </div>
        )}

        {/* MultiSelect with custom "Select All" row */}
        <div className="app-form-group">
          <label className="app-label">
            Outreach Clinic Name:
          </label>
          <AppMultiSelect<CampSelectOption>
            className="report-multiselect"
            options={campSelectOptions}
            value={selectedCampValues}
            onChange={handleCampChange}
            onInputChange={handleCampInputChange}
            onMenuClose={handleCampMenuClose}
            isLoading={loading}
            placeholder={loading ? "Loading camps..." : "Select Outreach Clinics"}
            components={{
              MultiValue: ReportMultiValue,
              ValueContainer: CampValueContainer,
            }}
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
