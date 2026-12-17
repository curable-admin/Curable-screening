# Dynamic Report Flow Analysis

## Overview

The dynamic report system generates CSV reports whose columns are driven by database configuration rather than hardcoded Java fields. This allows administrators to configure report columns, sections, and display names through the database without code changes.

---

## 1. Dynamic Report Flow

### Request Flow

```
Client Request (DynamicReportRequest)
    --> DynamicScreeningReportController / DynamicScreeningCsvController
        --> DynamicScreeningReportService.generateCsv()
            --> resolvePublishedVersion()  (ReportMaster + ReportConfigVersion)
            --> Stored Procedure call
                curabled.sp_generate_dynamic_screening_report  (SCREENING/CLINICAL)
                curabled.sp_generate_dynamic_report_by_candidates  (CONSOLIDATION)
            --> loadDisplayNames()  (ReportFieldConfig + ReportFieldOptionConfig)
            --> Build CSV with dynamic headers from config
            --> Return byte[] CSV
```

### Controller Endpoints

| Controller | Endpoint | File |
|------------|----------|------|
| `DynamicScreeningReportController` | `POST /api/dynamic-reports/screening/csv` | `src/main/java/com/curable/report/dynamic/rest/DynamicScreeningReportController.java` |
| `DynamicScreeningCsvController` | `POST /api/reports/dynamic-screening/csv` | `src/main/java/com/curable/report/dynamic/rest/DynamicScreeningCsvController.java` |

Both controllers accept a `DynamicReportRequest` containing:
- `hospitalId` — Target hospital
- `campIds` — List of camp IDs
- `startDate` — Report start date (yyyy-MM-dd)
- `endDate` — Report end date (yyyy-MM-dd)
- `reportType` — SCREENING, CLINICAL, or CONSOLIDATION

### Supported Report Types

Defined in `src/main/java/com/curable/domain/enums/ReportType.java`:

| Report Type | Description | Stored Procedure |
|-------------|-------------|------------------|
| **SCREENING** | Date-based screening report | `curabled.sp_generate_dynamic_screening_report` |
| **CLINICAL** | Date-based clinical report | `curabled.sp_generate_dynamic_screening_report` |
| **CONSOLIDATION** | Merges unique-patient + screening + clinical by candidate IDs | `curabled.sp_generate_dynamic_report_by_candidates` |

---

## 2. Service Layer — `DynamicScreeningReportService`

**File:** `src/main/java/com/curable/report/dynamic/service/DynamicScreeningReportService.java`

### Main Method: `generateCsv()`

1. **Validates the request** — checks hospitalId, campIds, dates, and reportType
2. **Determines report type** — routes to the appropriate generator
3. **Resolves published version** — calls `resolvePublishedVersion()` to get the `configVersionId`
4. **Generates the report** based on type:

### Path A: SCREENING / CLINICAL — `generateDateBasedReport()`

- Calls `loadDisplayNames(configVersionId)` to build a `Map<fieldKey, displayName>`
- Invokes stored procedure: `curabled.sp_generate_dynamic_screening_report(configVersionId, campIdsJson, startDate, endDate)`
- Reads the `ResultSet`, maps column labels to display names, writes CSV

### Path B: CONSOLIDATION — `generateConsolidationReport()`

- Resolves both SCREENING and CLINICAL published versions
- Calls `ReportService.uniquePatientReport()` for base patient rows
- Extracts candidate IDs from unique-patient map keys (`candidateId#revisitId`)
- Calls `curabled.sp_generate_dynamic_report_by_candidates` for both screening and clinical versions
- Merges rows by `candidateId#revisitId` and writes combined CSV

### Key Method: `loadDisplayNames()` (lines 644-706)

This is where the report tables directly drive the output:

1. Hardcodes fixed column names: OUTREACHCLINICID, OUTREACHCLINICNAME, REGISTRATIONID, CANDIDATENAME, GENDER, AGE
2. Queries `ReportFieldConfig` where `configVersionId = ? AND active = true AND visible = true`, ordered by `displayOrder`
3. Builds `Map<fieldKey, displayName>` from visible fields
4. Queries all active `ReportFieldConfig` for the version
5. Queries `ReportFieldOptionConfig` for those field IDs
6. Adds `Map<outputFieldKey, displayName>` from options
7. Returns the combined display names map

When the stored procedure returns a result set, each column label is looked up in this map. If no display name is configured, the raw column key is used as the CSV header.

---

## 3. Report Tables Under `domain/report`

All five entities are in `src/main/java/com/curable/domain/report/`:

### 3.1 ReportMaster

**File:** `ReportMaster.java` | **Table:** `report_master`

The root report definition. Each row represents one report for a hospital.

| Field | Type | Description |
|-------|------|-------------|
| `id` | Long | Primary key |
| `hospitalId` | Long | Which hospital this report belongs to |
| `reportCode` | String | Short code (e.g., SCREENING, CLINICAL) |
| `reportName` | String | Human-readable name |
| `active` | Boolean | Whether the report is active |

**Role:** The service looks up a `ReportMaster` by `hospitalId` + `reportCode` + `active=true` to find which report configuration to use.

### 3.2 ReportConfigVersion

**File:** `ReportConfigVersion.java` | **Table:** `report_config_version`

Handles versioning and publishing of report configurations. A report can have multiple versions (draft → published).

| Field | Type | Description |
|-------|------|-------------|
| `id` | Long | Primary key (this is the `configVersionId` referenced elsewhere) |
| `reportId` | Long | FK to `report_master.id` |
| `versionNumber` | Integer | Incrementing version number |
| `status` | String | e.g., PUBLISHED, DRAFT |
| `createdBy` | String | Audit info |
| `createdDate` | LocalDateTime | Audit info |
| `publishedBy` | String | When/by whom published |
| `publishedDate` | LocalDateTime | When/by whom published |

**Role:** `resolvePublishedVersion()` finds the latest PUBLISHED version (`status = PUBLISHED`, ordered by `versionNumber DESC`). The returned `version.getId()` becomes the `configVersionId` passed to the stored procedure and used to load field configs.

### 3.3 ReportDiseaseMapping

**File:** `ReportDiseaseMapping.java` | **Table:** `report_disease_mapping`

Maps a report to disease/test masters and defines sections within the report.

| Field | Type | Description |
|-------|------|-------------|
| `id` | Long | Primary key |
| `reportId` | Long | FK to `report_master.id` |
| `diseaseTestMasterId` | Long | FK to the disease/test master |
| `sectionName` | String | Name of the report section |
| `sectionOrder` | Integer | Order of sections in the report |
| `baseOrder` | Integer | Base ordering within a section |
| `lastSyncedConfigHash` | String | Hash to detect config changes / sync state |
| `active` | Boolean | Whether this mapping is active |

**Role:** Defines which disease/test categories appear in a report and how they are sectioned/ordered. This is the bridge between a report and the clinical data domains.

### 3.4 ReportFieldConfig

**File:** `ReportFieldConfig.java` | **Table:** `report_field_config`

The core dynamic column definition. Each row = one column that can appear in the dynamic report.

| Field | Type | Description |
|-------|------|-------------|
| `id` | Long | Primary key |
| `configVersionId` | Long | FK to `report_config_version.id` |
| `diseaseTestMasterId` | Long | Optional FK linking the field to a disease/test |
| `sectionName` | String | Which section this field belongs to |
| `testName` | String | Name of the test |
| `fieldKey` | String | The actual column key returned by the stored procedure |
| `displayName` | String | Human-readable column header shown in the CSV |
| `sourceType` | String | Where the data comes from (candidate, test, vitals) |
| `sourceKey` | String | Key used to fetch the source value |
| `valueType` | String | Type of value (numeric, text, option) |
| `dataType` | String | Column data type (string, integer) |
| `displayOrder` | Integer | Order of the column in the report |
| `columnWidth` | Integer | Width for display/export |
| `visible` | Boolean | Whether the column is shown in the report |
| `active` | Boolean | Whether the field config is active |

**Role:** MOST IMPORTANT table for dynamic behavior. `loadDisplayNames()` queries all visible + active fields for a `configVersionId` and builds a `Map<fieldKey, displayName>`. Stored procedure result column labels are looked up in this map to produce final CSV headers.

### 3.5 ReportFieldOptionConfig

**File:** `ReportFieldOptionConfig.java` | **Table:** `report_field_option_config`

Defines option/value mappings for fields that have discrete options (e.g., a dropdown field where "Positive" maps to an output column).

| Field | Type | Description |
|-------|------|-------------|
| `id` | Long | Primary key |
| `reportFieldConfigId` | Long | FK to `report_field_config.id` (parent field) |
| `optionValue` | String | The raw option value (e.g., Positive, Negative) |
| `outputFieldKey` | String | The column key this option produces in the report |
| `displayName` | String | Header for this option column |
| `displayOrder` | Integer | Order of the option column |
| `negativeWhenTestName` | String | Logic for deriving negative result context |
| `negativeWhenValue` | String | Logic for deriving negative result context |
| `active` | Boolean | Whether this option is active |

**Role:** When a field has options, each option can generate its own dynamic column (`outputFieldKey`) with its own display name. Allows a single test field to expand into multiple columns (one per option value).

---

## 4. Table Relationships (Hierarchy)

```
ReportMaster (1)  --><  ReportConfigVersion (many)
                              |  (configVersionId)
                              v
                        ReportFieldConfig (many)
                              |  (reportFieldConfigId)
                              v
                        ReportFieldOptionConfig (many)

ReportMaster (1)  --><  ReportDiseaseMapping (many)
```

- **ReportMaster → ReportConfigVersion**: One report can have multiple versions; only the latest PUBLISHED version is used at report generation time.
- **ReportConfigVersion → ReportFieldConfig**: All dynamic columns belong to a specific config version.
- **ReportFieldConfig → ReportFieldOptionConfig**: A field can have multiple option values, each potentially producing its own output column.
- **ReportMaster → ReportDiseaseMapping**: Sections of the report are tied to disease/test masters.

---

## 5. DTOs Used

| DTO | File | Purpose |
|-----|------|---------|
| `DynamicReportRequest` | `report/dynamic/DTO/DynamicReportRequest.java` | Request payload: hospitalId, campIds, dates, reportType |
| `DynamicReportColumnDTO` | `report/dynamic/DTO/DynamicReportColumnDTO.java` | Column metadata returned to UI: fieldKey, displayName, sectionName, displayOrder, columnWidth, dataType |
| `DynamicReportFieldConfigDTO` | `report/dynamic/DTO/DynamicReportFieldConfigDTO.java` | Field config DTO for save/edit operations |

---

## 6. Repositories

| Repository | File | Purpose |
|------------|------|---------|
| `ReportMasterRepository` | `repository/ReportMasterRepository.java` | Find by hospitalId + reportCode + active |
| `ReportConfigVersionRepository` | `repository/ReportConfigVersionRepository.java` | Find published version by reportId |
| `ReportFieldConfigRepository` | `repository/ReportFieldConfigRepository.java` | Find fields by configVersionId, active, visible |
| `ReportFieldOptionConfigRepository` | `repository/ReportFieldOptionConfigRepository.java` | Find options by field config IDs |
| `ReportDiseaseMappingRepository` | `repository/ReportDiseaseMappingRepository.java` | Find disease mappings by reportId |

---

## 7. Summary: What the Report Tables Are Used For

| Table | Used For |
|-------|----------|
| `report_master` | Identifies which report exists for a hospital (root entity) |
| `report_config_version` | Version control + publishing; determines which config is active at runtime |
| `report_disease_mapping` | Sections the report by disease/test category and defines ordering |
| `report_field_config` | Defines each dynamic column: its key, display name, source, type, order, visibility |
| `report_field_option_config` | Expands option-based fields into multiple output columns with their own headers |

### Key Insight

The dynamic report flow is **data-driven**: instead of hardcoding report columns in Java, administrators configure them in these database tables, publish a version, and the service reads the configuration at report-generation time to produce CSV headers and map stored-procedure result columns to display names.