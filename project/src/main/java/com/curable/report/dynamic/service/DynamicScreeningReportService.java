package com.curable.report.dynamic.service;

import java.io.BufferedWriter;
import java.io.ByteArrayOutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Types;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.Executor;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.curable.domain.report.ReportFieldConfig;
import com.curable.domain.report.ReportFieldOptionConfig;
import com.curable.report.dynamic.DTO.DynamicReportColumnDTO;
import com.curable.report.dynamic.DTO.DynamicReportRequest;
import com.curable.repository.ReportConfigVersionRepository;
import com.curable.repository.ReportFieldConfigRepository;
import com.curable.repository.ReportFieldOptionConfigRepository;
import com.curable.service.ReportService;
import com.curable.service.dto.DownloadRequestDTO;
import com.opencsv.CSVWriter;

@Service
public class DynamicScreeningReportService {

    private static final String SCREENING = "SCREENING";
    private static final String CLINICAL = "CLINICAL";
    private static final String CONSOLIDATION = "CONSOLIDATION";
    private static final String PUBLISHED = "PUBLISHED";

    private static final String DATE_BASED_PROCEDURE =
            "curabled.sp_generate_dynamic_screening_report";

    private static final String CANDIDATE_BASED_PROCEDURE =
            "curabled.sp_generate_dynamic_report_by_candidates";

    private static final int IO_BUFFER_SIZE = 32 * 1024;

    private static final Set<String> FIXED_COLUMNS = Collections.unmodifiableSet(
            new LinkedHashSet<>(Arrays.asList(
                    "OUTREACHCLINICID",
                    "OUTREACHCLINICNAME",
                    "REGISTRATIONID",
                    "CANDIDATENAME",
                    "GENDER",
                    "AGE")));

    private static final String[] UNIQUE_PATIENT_HEADER = new String[] {
            "OUTREACH CLINIC ID",
            "OUTREACH CLINIC NAME",
            "CREATED DATE",
            "REVISIT CREATED DATE",
            "CREATED BY",
            "REGISTRATIONID",
            "NAME",
            "MOBILE NO",
            "GENDER",
            "AGE",
            "ADDRESS",
            "STREETID",
            "REASON",
            "ELIGIBILITY METRICS",
            "FATHER NAME",
            "SPOUSE NAME",
            "ALTERNATE MOBILE NO",
            "MONTHLY INCOME",
            "HOUSE TYPE",
            "EDUCATION",
            "OCCUPATION",
            "AADHAR",
            "VOTER ID",
            "RATION CARD",
            "MEDICAL HISTORY",
            "BLOOD PRESSURE",
            "PULSE RATE",
            "WEIGHT",
            "HISTORY OF SURGERY",
            "HEIGHT",
            "SPO2",
            "ALLERGY",
            "OTHER COMPLAINTS",
            "AGE AT MENARCHE",
            "AGE AT FIRST CHILD",
            "AGE AT LAST CHILD",
            "AGE AT MARRIAGE",
            "LAST MENSTRUATION",
            "ABNORMAL BLEEDING VAGINUM",
            "TOTAL PREGNANCIES",
            "CURRENTLY PREGNANT",
            "METHOD OF CONTRACEPTION USED",
            "UNDERGONE CERVICAL BREAST SCREENING",
            "BREAST FED",
            "SOCIAL HABITS"
    };

    private final DataSource dataSource;
    private final ReportConfigVersionRepository versionRepository;
    private final ReportFieldConfigRepository fieldRepository;
    private final ReportFieldOptionConfigRepository optionRepository;
    private final ReportService reportService;
    private final Executor reportQueryExecutor;

    public DynamicScreeningReportService(
            DataSource dataSource,
            ReportConfigVersionRepository versionRepository,
            ReportFieldConfigRepository fieldRepository,
            ReportFieldOptionConfigRepository optionRepository,
            ReportService reportService,
            @Qualifier("reportQueryTaskExecutor") Executor reportQueryExecutor) {
        this.dataSource = dataSource;
        this.versionRepository = versionRepository;
        this.fieldRepository = fieldRepository;
        this.optionRepository = optionRepository;
        this.reportService = reportService;
        this.reportQueryExecutor = reportQueryExecutor;
    }

    // ============================================================
    // MAIN METHOD
    // Supports SCREENING, CLINICAL and CONSOLIDATION
    // ============================================================

    public byte[] generateCsv(DynamicReportRequest request) throws Exception {
        ValidatedRequest validated = validateAndParse(request);

        if (CONSOLIDATION.equals(validated.reportType)) {
            return generateConsolidationReport(validated);
        }

        Long versionId = resolvePublishedVersion(validated.hospitalId, validated.reportType);
        return generateDateBasedReport(validated, versionId);
    }

    // ============================================================
    // 1. SCREENING AND CLINICAL REPORT
    // ============================================================

    private byte[] generateDateBasedReport(
            ValidatedRequest request,
            Long configVersionId) throws Exception {

        // Load display names concurrently while MySQL executes the stored procedure
        CompletableFuture<Map<String, String>> displayNamesFuture = CompletableFuture.supplyAsync(
                () -> loadDisplayNames(configVersionId), reportQueryExecutor);

        String campIdsJson = toJsonArray(request.campIds);
        String specialtiesJson = request.specialtyIds.isEmpty() ? null : toJsonArray(request.specialtyIds);
        ByteArrayOutputStream baos = new ByteArrayOutputStream(IO_BUFFER_SIZE);

        try (Connection connection = dataSource.getConnection();
             CallableStatement statement = connection.prepareCall("{CALL " + DATE_BASED_PROCEDURE + "(?,?,?,?,?)}")) {

            statement.setLong(1, configVersionId);
            statement.setString(2, campIdsJson);
            statement.setDate(3, Date.valueOf(request.startDate));
            statement.setDate(4, Date.valueOf(request.endDate));
            setNullableJsonParam(statement, 5, specialtiesJson);

            moveToFirstResultSet(statement, "Date-based report procedure did not return a result set");

            Map<String, String> displayNames = unwrapFuture(displayNamesFuture);

            try (ResultSet rs = statement.getResultSet();
                 CSVWriter csvWriter = new CSVWriter(
                         new BufferedWriter(new OutputStreamWriter(baos, StandardCharsets.UTF_8), IO_BUFFER_SIZE))) {

                ResultSetMetaData metadata = rs.getMetaData();
                int columnCount = metadata.getColumnCount();

                String[] header = new String[columnCount];
                for (int i = 1; i <= columnCount; i++) {
                    String columnKey = metadata.getColumnLabel(i);
                    header[i - 1] = displayNames.getOrDefault(columnKey, columnKey);
                }
                csvWriter.writeNext(header);

                // Reuse row buffer because CSVWriter copies/writes synchronously on each writeNext
                String[] row = new String[columnCount];
                while (rs.next()) {
                    for (int i = 1; i <= columnCount; i++) {
                        String value = rs.getString(i);
                        row[i - 1] = value == null ? "" : value;
                    }
                    csvWriter.writeNext(row);
                }
            }
        } catch (Exception ex) {
            displayNamesFuture.cancel(true);
            throw ex;
        }

        return baos.toByteArray();
    }

    // ============================================================
    // 2. CONSOLIDATION REPORT
    // ============================================================

    private byte[] generateConsolidationReport(ValidatedRequest request) throws Exception {

        // Resolve both published configs + display names in parallel with uniquePatientReport
        CompletableFuture<ReportVersionMetadata> screeningMetaFuture = CompletableFuture.supplyAsync(
                () -> loadVersionMetadata(request.hospitalId, SCREENING), reportQueryExecutor);
        CompletableFuture<ReportVersionMetadata> clinicalMetaFuture = CompletableFuture.supplyAsync(
                () -> loadVersionMetadata(request.hospitalId, CLINICAL), reportQueryExecutor);

        Map<String, List<String>> uniquePatientRows = new LinkedHashMap<>();
        DownloadRequestDTO uniquePatientRequest = new DownloadRequestDTO();
        List<String> campIdStrings = new ArrayList<>(request.campIds.size());
        for (Long campId : request.campIds) {
            campIdStrings.add(String.valueOf(campId));
        }
        uniquePatientRequest.setIds(campIdStrings);
        uniquePatientRequest.setHospitalId(request.hospitalId);
        uniquePatientRequest.setStartDate(request.startDateRaw);
        uniquePatientRequest.setEndDate(request.endDateRaw);

        reportService.uniquePatientReport(uniquePatientRequest, uniquePatientRows);

        ReportVersionMetadata screeningMeta = unwrapFuture(screeningMetaFuture);
        ReportVersionMetadata clinicalMeta = unwrapFuture(clinicalMetaFuture);

        if (uniquePatientRows.isEmpty()) {
            return new byte[0];
        }

        String candidateIdsJson = extractCandidateIdsJson(uniquePatientRows);
        if (candidateIdsJson == null) {
            return new byte[0];
        }

        String specialtiesJson = request.specialtyIds.isEmpty() ? null : toJsonArray(request.specialtyIds);

        // Execute SCREENING and CLINICAL candidate procedures in parallel
        CompletableFuture<CandidateProcedureData> screeningDataFuture = CompletableFuture.supplyAsync(
                () -> executeCandidateProcedureUnchecked(
                        screeningMeta.versionId, candidateIdsJson, specialtiesJson, screeningMeta.displayNames),
                reportQueryExecutor);
        CompletableFuture<CandidateProcedureData> clinicalDataFuture = CompletableFuture.supplyAsync(
                () -> executeCandidateProcedureUnchecked(
                        clinicalMeta.versionId, candidateIdsJson, specialtiesJson, clinicalMeta.displayNames),
                reportQueryExecutor);

        CandidateProcedureData screeningData = unwrapFuture(screeningDataFuture);
        CandidateProcedureData clinicalData = unwrapFuture(clinicalDataFuture);

        int baseCount = UNIQUE_PATIENT_HEADER.length;
        int screeningCount = screeningData.headers.length;
        int clinicalCount = clinicalData.headers.length;
        int totalColumns = baseCount + screeningCount + clinicalCount;

        String[] emptyScreening = emptyStringArray(screeningCount);
        String[] emptyClinical = emptyStringArray(clinicalCount);

        ByteArrayOutputStream baos = new ByteArrayOutputStream(IO_BUFFER_SIZE);

        try (CSVWriter csvWriter = new CSVWriter(
                new BufferedWriter(new OutputStreamWriter(baos, StandardCharsets.UTF_8), IO_BUFFER_SIZE))) {

            String[] finalHeader = new String[totalColumns];
            System.arraycopy(UNIQUE_PATIENT_HEADER, 0, finalHeader, 0, baseCount);
            System.arraycopy(screeningData.headers, 0, finalHeader, baseCount, screeningCount);
            System.arraycopy(clinicalData.headers, 0, finalHeader, baseCount + screeningCount, clinicalCount);
            csvWriter.writeNext(finalHeader);

            String[] finalRow = new String[totalColumns];
            for (Map.Entry<String, List<String>> entry : uniquePatientRows.entrySet()) {
                String mergeKey = normalizeMergeKey(entry.getKey());
                List<String> baseValues = entry.getValue();

                int copyBase = Math.min(baseValues.size(), baseCount);
                for (int i = 0; i < copyBase; i++) {
                    finalRow[i] = baseValues.get(i);
                }
                for (int i = copyBase; i < baseCount; i++) {
                    finalRow[i] = "";
                }

                String[] screeningValues = screeningData.rowsByMergeKey.getOrDefault(mergeKey, emptyScreening);
                String[] clinicalValues = clinicalData.rowsByMergeKey.getOrDefault(mergeKey, emptyClinical);

                System.arraycopy(screeningValues, 0, finalRow, baseCount, screeningCount);
                System.arraycopy(clinicalValues, 0, finalRow, baseCount + screeningCount, clinicalCount);

                csvWriter.writeNext(finalRow);
            }
        }

        return baos.toByteArray();
    }

    private ReportVersionMetadata loadVersionMetadata(Long hospitalId, String reportCode) {
        Long versionId = resolvePublishedVersion(hospitalId, reportCode);
        Map<String, String> displayNames = loadDisplayNames(versionId);
        return new ReportVersionMetadata(versionId, displayNames);
    }

    private CandidateProcedureData executeCandidateProcedureUnchecked(
            Long configVersionId,
            String candidateIdsJson,
            String specialtiesJson,
            Map<String, String> displayNames) {
        try {
            return executeCandidateProcedure(configVersionId, candidateIdsJson, specialtiesJson, displayNames);
        } catch (RuntimeException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new CompletionException(ex);
        }
    }

    private CandidateProcedureData executeCandidateProcedure(
            Long configVersionId,
            String candidateIdsJson,
            String specialtiesJson,
            Map<String, String> displayNames) throws Exception {

        try (Connection connection = dataSource.getConnection();
             CallableStatement statement = connection.prepareCall("{CALL " + CANDIDATE_BASED_PROCEDURE + "(?,?,?)}")) {

            statement.setLong(1, configVersionId);
            statement.setString(2, candidateIdsJson);
            setNullableJsonParam(statement, 3, specialtiesJson);

            moveToFirstResultSet(statement, "Candidate-based procedure did not return a result set");

            try (ResultSet rs = statement.getResultSet()) {
                return readCandidateProcedureData(rs, displayNames);
            }
        }
    }

    private CandidateProcedureData readCandidateProcedureData(
            ResultSet rs,
            Map<String, String> displayNames) throws SQLException {

        ResultSetMetaData metadata = rs.getMetaData();
        int columnCount = metadata.getColumnCount();

        int candidateIdCol = -1;
        int revisitIdCol = -1;
        int[] tempDynamicCols = new int[columnCount];
        String[] tempHeaders = new String[columnCount];
        int dynamicCount = 0;

        for (int i = 1; i <= columnCount; i++) {
            String columnName = metadata.getColumnLabel(i);
            if ("_candidateId".equalsIgnoreCase(columnName)) {
                candidateIdCol = i;
            } else if ("_rid".equalsIgnoreCase(columnName)) {
                revisitIdCol = i;
            } else if (!isFixedColumn(columnName)) {
                tempDynamicCols[dynamicCount] = i;
                tempHeaders[dynamicCount] = displayNames.getOrDefault(columnName, columnName);
                dynamicCount++;
            }
        }

        if (candidateIdCol < 0 || revisitIdCol < 0) {
            throw new IllegalStateException(
                    "Candidate-based procedure must return _candidateId and _rid columns");
        }

        int[] dynamicCols = Arrays.copyOf(tempDynamicCols, dynamicCount);
        String[] headers = Arrays.copyOf(tempHeaders, dynamicCount);
        Map<String, String[]> rowsByMergeKey = new HashMap<>();

        while (rs.next()) {
            String candidateId = rs.getString(candidateIdCol);
            String revisitId = rs.getString(revisitIdCol);
            String mergeKey = buildMergeKey(candidateId, revisitId);

            String[] dynamicValues = new String[dynamicCount];
            for (int j = 0; j < dynamicCount; j++) {
                String value = rs.getString(dynamicCols[j]);
                dynamicValues[j] = value == null ? "" : value;
            }
            rowsByMergeKey.put(mergeKey, dynamicValues);
        }

        return new CandidateProcedureData(headers, rowsByMergeKey);
    }

    private void moveToFirstResultSet(CallableStatement statement, String errorMessage) throws SQLException {
        boolean hasResult = statement.execute();
        while (!hasResult && statement.getUpdateCount() != -1) {
            hasResult = statement.getMoreResults();
        }
        if (!hasResult) {
            throw new IllegalStateException(errorMessage);
        }
    }

    private boolean isFixedColumn(String columnName) {
        return columnName != null && FIXED_COLUMNS.contains(columnName.toUpperCase());
    }

    /**
     * Normalizes merge keys from UniquePatientReport (where null revisitId becomes "id#null")
     * and JDBC ResultSet values (where SQL NULL becomes null) to a shared "id#revisitId" form.
     */
    private String normalizeMergeKey(String rawKey) {
        if (rawKey == null) {
            return "#";
        }
        int sep = rawKey.indexOf('#');
        if (sep < 0) {
            return buildMergeKey(rawKey, null);
        }
        return buildMergeKey(rawKey.substring(0, sep), rawKey.substring(sep + 1));
    }

    private String buildMergeKey(String candidateId, String revisitId) {
        return normalizeKeyPart(candidateId) + "#" + normalizeKeyPart(revisitId);
    }

    private String normalizeKeyPart(String value) {
        if (value == null) {
            return "";
        }
        String trimmed = value.trim();
        return "null".equalsIgnoreCase(trimmed) ? "" : trimmed;
    }

    private String extractCandidateIdsJson(Map<String, List<String>> patientRows) {
        Set<Long> uniqueIds = new LinkedHashSet<>(patientRows.size());
        for (String mergeKey : patientRows.keySet()) {
            int sep = mergeKey.indexOf('#');
            if (sep <= 0) {
                continue;
            }
            String idPart = mergeKey.substring(0, sep).trim();
            if (!idPart.isEmpty()) {
                uniqueIds.add(Long.valueOf(idPart));
            }
        }
        if (uniqueIds.isEmpty()) {
            return null;
        }
        return toJsonArray(uniqueIds);
    }

    // ============================================================
    // Configuration resolution & display name loading
    // ============================================================

    private Long resolvePublishedVersion(Long hospitalId, String reportCode) {
        List<Long> ids = versionRepository.findLatestVersionIdsByHospitalAndCodeAndStatus(
                hospitalId, reportCode, PUBLISHED, PageRequest.of(0, 1));
        if (ids.isEmpty()) {
            throw new IllegalStateException(
                    "Published " + reportCode + " configuration not found for hospitalId " + hospitalId);
        }
        return ids.get(0);
    }

    private Map<String, String> loadDisplayNames(Long versionId) {
        ActiveConfigData config = loadActiveConfigData(versionId);
        Map<String, String> displayNames = new HashMap<>(
                config.activeFields.size() + config.options.size() + FIXED_COLUMNS.size() + 4);

        for (String fixed : FIXED_COLUMNS) {
            displayNames.put(fixed, fixed);
        }
        for (ReportFieldConfig field : config.activeFields) {
            if (Boolean.TRUE.equals(field.getVisible())) {
                displayNames.put(field.getFieldKey(), field.getDisplayName());
            }
        }
        for (ReportFieldOptionConfig option : config.options) {
            displayNames.put(option.getOutputFieldKey(), option.getDisplayName());
        }
        return displayNames;
    }

    @Transactional(readOnly = true)
    public List<DynamicReportColumnDTO> getColumns(Long versionId) {
        ActiveConfigData config = loadActiveConfigData(versionId);

        Map<Long, ReportFieldConfig> parentById = new HashMap<>(config.activeFields.size() * 2);
        List<DynamicReportColumnDTO> columns = new ArrayList<>(config.activeFields.size() + config.options.size());

        for (ReportFieldConfig field : config.activeFields) {
            parentById.put(field.getId(), field);
            if (Boolean.TRUE.equals(field.getVisible())) {
                columns.add(toColumn(
                        field.getFieldKey(),
                        field.getDisplayName(),
                        field.getSectionName(),
                        field.getDisplayOrder(),
                        field.getColumnWidth(),
                        field.getDataType()));
            }
        }

        for (ReportFieldOptionConfig option : config.options) {
            ReportFieldConfig parent = parentById.get(option.getReportFieldConfigId());
            if (parent != null) {
                columns.add(toColumn(
                        option.getOutputFieldKey(),
                        option.getDisplayName(),
                        parent.getSectionName(),
                        option.getDisplayOrder(),
                        120,
                        "string"));
            }
        }

        columns.sort(Comparator
                .comparing((DynamicReportColumnDTO c) -> c.getDisplayOrder() == null ? 0 : c.getDisplayOrder())
                .thenComparing(DynamicReportColumnDTO::getFieldKey));

        return columns;
    }

    private ActiveConfigData loadActiveConfigData(Long versionId) {
        // Single query for all active fields (visible fields are filtered in memory)
        List<ReportFieldConfig> activeFields = fieldRepository
                .findByConfigVersionIdAndActiveTrueOrderByDisplayOrderAscIdAsc(versionId);

        if (activeFields.isEmpty()) {
            return new ActiveConfigData(activeFields, Collections.emptyList());
        }

        List<Long> fieldIds = new ArrayList<>(activeFields.size());
        for (ReportFieldConfig field : activeFields) {
            fieldIds.add(field.getId());
        }

        List<ReportFieldOptionConfig> options = optionRepository
                .findByReportFieldConfigIdInAndActiveTrueOrderByDisplayOrderAscIdAsc(fieldIds);

        return new ActiveConfigData(activeFields, options);
    }

    private DynamicReportColumnDTO toColumn(
            String fieldKey,
            String displayName,
            String sectionName,
            Integer displayOrder,
            Integer columnWidth,
            String dataType) {

        DynamicReportColumnDTO dto = new DynamicReportColumnDTO();
        dto.setFieldKey(fieldKey);
        dto.setDisplayName(displayName);
        dto.setSectionName(sectionName);
        dto.setDisplayOrder(displayOrder);
        dto.setColumnWidth(columnWidth);
        dto.setDataType(dataType);
        return dto;
    }

    // ============================================================
    // Utility & validation
    // ============================================================

    private String[] emptyStringArray(int count) {
        String[] values = new String[count];
        Arrays.fill(values, "");
        return values;
    }

    private void setNullableJsonParam(CallableStatement statement, int index, String json) throws SQLException {
        if (json == null) {
            statement.setNull(index, Types.VARCHAR);
        } else {
            statement.setString(index, json);
        }
    }

    private String toJsonArray(Iterable<?> values) {
        StringBuilder sb = new StringBuilder("[");
        boolean first = true;
        for (Object value : values) {
            if (!first) {
                sb.append(',');
            }
            sb.append(value);
            first = false;
        }
        sb.append(']');
        return sb.toString();
    }

    private <T> T unwrapFuture(CompletableFuture<T> future) throws Exception {
        try {
            return future.join();
        } catch (CompletionException ex) {
            Throwable cause = ex.getCause();
            if (cause instanceof Exception) {
                throw (Exception) cause;
            }
            if (cause instanceof Error) {
                throw (Error) cause;
            }
            throw ex;
        }
    }

    private ValidatedRequest validateAndParse(DynamicReportRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Report request is required");
        }
        if (request.getHospitalId() == null || request.getHospitalId() <= 0) {
            throw new IllegalArgumentException("Valid hospitalId is required");
        }
        if (request.getReportType() == null || request.getReportType().trim().isEmpty()) {
            throw new IllegalArgumentException("reportType is required");
        }
        if (request.getCampIds() == null || request.getCampIds().isEmpty()) {
            throw new IllegalArgumentException("At least one campId is required");
        }
        for (Long campId : request.getCampIds()) {
            if (campId == null || campId <= 0) {
                throw new IllegalArgumentException("All campIds must be positive numbers");
            }
        }

        if (request.getStartDate() == null || request.getEndDate() == null) {
            throw new IllegalArgumentException("Dates must be in yyyy-MM-dd format");
        }

        LocalDate startDate;
        LocalDate endDate;
        try {
            startDate = LocalDate.parse(request.getStartDate());
            endDate = LocalDate.parse(request.getEndDate());
            if (startDate.isAfter(endDate)) {
                throw new IllegalArgumentException("startDate must be before or equal to endDate");
            }
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Dates must be in yyyy-MM-dd format", ex);
        }

        String reportType = request.getReportType().trim().toUpperCase();
        if (!SCREENING.equals(reportType)
                && !CLINICAL.equals(reportType)
                && !CONSOLIDATION.equals(reportType)) {
            throw new IllegalArgumentException("reportType must be SCREENING, CLINICAL or CONSOLIDATION");
        }

        List<Long> specialtyIds = validateSpecialties(request.getSpecialties());

        return new ValidatedRequest(
                request.getHospitalId(),
                reportType,
                request.getCampIds(),
                specialtyIds,
                startDate,
                endDate,
                request.getStartDate(),
                request.getEndDate());
    }

    private List<Long> validateSpecialties(List<Long> specialties) {
        if (specialties == null || specialties.isEmpty()) {
            return Collections.emptyList();
        }
        for (Long specialtyId : specialties) {
            if (specialtyId == null || specialtyId <= 0) {
                throw new IllegalArgumentException("All specialties must be positive numbers");
            }
        }
        return specialties;
    }

    private static class ValidatedRequest {
        private final Long hospitalId;
        private final String reportType;
        private final List<Long> campIds;
        private final List<Long> specialtyIds;
        private final LocalDate startDate;
        private final LocalDate endDate;
        private final String startDateRaw;
        private final String endDateRaw;

        private ValidatedRequest(
                Long hospitalId,
                String reportType,
                List<Long> campIds,
                List<Long> specialtyIds,
                LocalDate startDate,
                LocalDate endDate,
                String startDateRaw,
                String endDateRaw) {
            this.hospitalId = hospitalId;
            this.reportType = reportType;
            this.campIds = campIds;
            this.specialtyIds = specialtyIds;
            this.startDate = startDate;
            this.endDate = endDate;
            this.startDateRaw = startDateRaw;
            this.endDateRaw = endDateRaw;
        }
    }

    private static class ReportVersionMetadata {
        private final Long versionId;
        private final Map<String, String> displayNames;

        private ReportVersionMetadata(Long versionId, Map<String, String> displayNames) {
            this.versionId = versionId;
            this.displayNames = displayNames;
        }
    }

    private static class ActiveConfigData {
        private final List<ReportFieldConfig> activeFields;
        private final List<ReportFieldOptionConfig> options;

        private ActiveConfigData(List<ReportFieldConfig> activeFields, List<ReportFieldOptionConfig> options) {
            this.activeFields = activeFields;
            this.options = options;
        }
    }

    private static class CandidateProcedureData {
        private final String[] headers;
        private final Map<String, String[]> rowsByMergeKey;

        private CandidateProcedureData(String[] headers, Map<String, String[]> rowsByMergeKey) {
            this.headers = headers;
            this.rowsByMergeKey = rowsByMergeKey;
        }
    }
}
