import React from "react";
import Select, { components, DropdownIndicatorProps, SingleValue } from "react-select";

export interface StageOption {
  value: string;
  label: string;
}

const formatDisplayText = (value: string) =>
  value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      word === word.toLowerCase()
        ? word.charAt(0).toUpperCase() + word.slice(1)
        : word
    )
    .join(" ");

export const parseStageInfo = (
  rawStage: string | null | undefined,
  mode: "screening" | "clinical"
): { title: string; specialty: string | null } => {
  const defaultTitle =
    mode === "clinical" ? "Clinical Evaluation" : "Disease Specific Details";
  const cleaned = (rawStage || "").trim();
  if (!cleaned) {
    return { title: defaultTitle, specialty: null };
  }

  const parts = cleaned
    .split(/\s+[.·]\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const rawName = parts[0] || "";
  const rawSpecialty = parts.length > 1 ? parts.slice(1).join(" · ") : "";
  const specialty = rawSpecialty ? formatDisplayText(rawSpecialty) : null;
  const lowerName = rawName.toLowerCase();

  if (mode === "clinical") {
    if (lowerName.includes("breast")) {
      return { title: "Breast Clinical Evaluation", specialty };
    }
    if (lowerName.includes("oral")) {
      return { title: "Oral Clinical Evaluation", specialty };
    }
    if (lowerName.includes("cervical")) {
      return { title: "Cervical Clinical Evaluation", specialty };
    }
    if (lowerName.includes("general")) {
      return { title: "General Clinical Evaluation", specialty };
    }
    if (lowerName.includes("symptoms")) {
      return { title: "Symptoms based referral Clinical Evaluation", specialty };
    }
  } else {
    if (lowerName === "breast screening") {
      return { title: "Breast Screening", specialty };
    }
    if (lowerName === "oral screening") {
      return { title: "Oral Screening", specialty };
    }
    if (lowerName === "cervical screening") {
      return { title: "Cervical Screening", specialty };
    }
    if (lowerName === "general screening") {
      return { title: "General Screening", specialty };
    }
    if (lowerName.includes("symptoms")) {
      return { title: "Symptoms based referral screening", specialty };
    }
  }

  return { title: rawName ? formatDisplayText(rawName) : defaultTitle, specialty };
};

interface StageDropdownProps {
  options: StageOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}

const renderStageLabel = (label: string) => {
  const parts = label.split(/\s+[.·]\s+/);
  if (parts.length < 2) {
    return label;
  }

  return (
    <span className="stage-label-text">
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {index > 0 && (
            <span className="stage-dot" aria-hidden="true">
              ·
            </span>
          )}
          <span>{index > 0 ? formatDisplayText(part) : part}</span>
        </React.Fragment>
      ))}
    </span>
  );
};

const DropdownIndicator = (props: DropdownIndicatorProps<StageOption, false>) => (
  <components.DropdownIndicator {...props}>
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className="stage-select-chevron"
    >
      <path
        d="M2.5 4.25L6 7.75L9.5 4.25"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </components.DropdownIndicator>
);

const StageDropdown: React.FC<StageDropdownProps> = ({
  options,
  value,
  onChange,
  placeholder = "Select Stage",
  ariaLabel = "Select Stage",
}) => {
  const selectedOption = options.find((opt) => opt.value === value) || null;

  return (
    <Select<StageOption, false>
      className="stage-select-container"
      classNamePrefix="stage-select"
      unstyled
      options={options}
      value={selectedOption}
      onChange={(option: SingleValue<StageOption>) => onChange(option?.value ?? "")}
      formatOptionLabel={(option) => renderStageLabel(option.label)}
      components={{ DropdownIndicator, IndicatorSeparator: null }}
      isSearchable={false}
      menuPlacement="auto"
      placeholder={placeholder}
      aria-label={ariaLabel}
    />
  );
};

export default StageDropdown;
