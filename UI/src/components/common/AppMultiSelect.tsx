import React from "react";
import Select, {
  ClearIndicatorProps,
  components,
  DropdownIndicatorProps,
  GroupBase,
  MultiValueRemoveProps,
  OptionProps,
  Props,
} from "react-select";

export interface AppMultiSelectOption {
  value: string | number;
  label: string;
}

type AppMultiSelectProps<OptionType extends AppMultiSelectOption> = Omit<
  Props<OptionType, true, GroupBase<OptionType>>,
  "isMulti" | "unstyled" | "classNamePrefix"
>;

const CheckboxOption = <OptionType extends AppMultiSelectOption>(
  props: OptionProps<OptionType, true, GroupBase<OptionType>>
) => (
  <components.Option {...props}>
    <span
      className={`app-multiselect-checkbox${props.isSelected ? " is-checked" : ""}`}
      aria-hidden="true"
    >
      {props.isSelected && (
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path
            d="M2.25 6.25L4.75 8.75L9.75 3.5"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
    <span className="app-multiselect-option-label">{props.label}</span>
  </components.Option>
);

const DropdownIndicator = <OptionType extends AppMultiSelectOption>(
  props: DropdownIndicatorProps<OptionType, true, GroupBase<OptionType>>
) => (
  <components.DropdownIndicator {...props}>
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className="app-multiselect-chevron"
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

const ClearIndicator = <OptionType extends AppMultiSelectOption>(
  props: ClearIndicatorProps<OptionType, true, GroupBase<OptionType>>
) => (
  <components.ClearIndicator {...props}>
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M3 3L9 9M9 3L3 9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  </components.ClearIndicator>
);

const MultiValueRemove = <OptionType extends AppMultiSelectOption>(
  props: MultiValueRemoveProps<OptionType, true, GroupBase<OptionType>>
) => (
  <components.MultiValueRemove {...props}>
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M3 3L9 9M9 3L3 9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  </components.MultiValueRemove>
);

function AppMultiSelect<OptionType extends AppMultiSelectOption>({
  className,
  closeMenuOnSelect = false,
  blurInputOnSelect = false,
  hideSelectedOptions = false,
  placeholder = "Select options",
  components: customComponents,
  ...rest
}: AppMultiSelectProps<OptionType>) {
  return (
    <Select<OptionType, true, GroupBase<OptionType>>
      {...rest}
      isMulti
      unstyled
      className={`app-multiselect-container${className ? ` ${className}` : ""}`}
      classNamePrefix="app-multiselect"
      closeMenuOnSelect={closeMenuOnSelect}
      blurInputOnSelect={blurInputOnSelect}
      hideSelectedOptions={hideSelectedOptions}
      placeholder={placeholder}
      components={{
        Option: CheckboxOption,
        DropdownIndicator,
        ClearIndicator,
        MultiValueRemove,
        IndicatorSeparator: null,
        ...customComponents,
      }}
    />
  );
}

export default AppMultiSelect;
