package com.curable.report.dynamic.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

import javax.persistence.EntityManager;

import org.apache.commons.lang3.StringUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import com.curable.config.SecurityUtils;
import com.curable.domain.DiseaseTestMaster;
import com.curable.domain.report.ReportConfigVersion;
import com.curable.domain.report.ReportDiseaseMapping;
import com.curable.domain.report.ReportFieldConfig;
import com.curable.domain.report.ReportMaster;
import com.curable.report.dynamic.DTO.DynamicReportConfigSyncResponse;
import com.curable.report.dynamic.DTO.DynamicReportConfigSyncResponse.SyncItemResult;
import com.curable.repository.DiseaseTestMasterRepository;
import com.curable.repository.ReportConfigVersionRepository;
import com.curable.repository.ReportDiseaseMappingRepository;
import com.curable.repository.ReportDiseaseMappingRepository.MaxMappingOrderProjection;
import com.curable.repository.ReportFieldConfigRepository;
import com.curable.repository.ReportFieldConfigRepository.FieldKeySectionProjection;
import com.curable.repository.ReportFieldOptionConfigRepository;
import com.curable.repository.ReportMasterRepository;
import com.curable.service.dto.custom.CommonTestParamsDTO;
import com.curable.service.dto.custom.TestParam;

/**
 * Synchronizes saved Screening and Clinical questionnaire definitions from
 * {@link DiseaseTestMaster} into {@code report_master},
 * {@code report_disease_mapping}, {@code report_config_version}, and
 * {@code report_field_config} (inserting newly added fields and bulk-deleting
 * removed fields in-place on the active {@code PUBLISHED} version).
 */
@Service
public class DynamicReportConfigSyncService {

	private static final Logger log = LoggerFactory.getLogger(DynamicReportConfigSyncService.class);

	private static final String SCREENING = "SCREENING";
	private static final String CLINICAL = "CLINICAL";
	private static final String PUBLISHED = "PUBLISHED";
	private static final String SOURCE_JSON = "JSON";
	private static final String SOURCE_SYSTEM = "SYSTEM";
	private static final String DATA_TYPE_STRING = "string";
	private static final int DEFAULT_COLUMN_WIDTH = 120;
	private static final int BASE_ORDER_STEP = 1000;
	private static final int MAX_FIELD_KEY_LENGTH = 100;
	private static final Pattern VALID_FIELD_KEY = Pattern.compile("^[a-z][a-z0-9_]{0,99}$");

	private final DiseaseTestMasterRepository diseaseTestMasterRepository;
	private final ReportMasterRepository reportMasterRepository;
	private final ReportConfigVersionRepository versionRepository;
	private final ReportDiseaseMappingRepository mappingRepository;
	private final ReportFieldConfigRepository fieldRepository;
	private final ReportFieldOptionConfigRepository optionRepository;
	private final EntityManager entityManager;
	private final TransactionTemplate requiresNewTransaction;
	private final ConcurrentHashMap<String, Object> reportLocks = new ConcurrentHashMap<String, Object>();

	public DynamicReportConfigSyncService(
			DiseaseTestMasterRepository diseaseTestMasterRepository,
			ReportMasterRepository reportMasterRepository,
			ReportConfigVersionRepository versionRepository,
			ReportDiseaseMappingRepository mappingRepository,
			ReportFieldConfigRepository fieldRepository,
			ReportFieldOptionConfigRepository optionRepository,
			EntityManager entityManager,
			PlatformTransactionManager transactionManager) {
		this.diseaseTestMasterRepository = diseaseTestMasterRepository;
		this.reportMasterRepository = reportMasterRepository;
		this.versionRepository = versionRepository;
		this.mappingRepository = mappingRepository;
		this.fieldRepository = fieldRepository;
		this.optionRepository = optionRepository;
		this.entityManager = entityManager;
		this.requiresNewTransaction = new TransactionTemplate(transactionManager);
		this.requiresNewTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
	}

	/**
	 * Runs after the questionnaire save transaction commits so the async worker
	 * reads committed {@link DiseaseTestMaster} records and never runs on rollback.
	 */
	@Async("reportSyncTaskExecutor")
	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
	public void handleDiseaseTestMasterSaved(DiseaseTestMasterSavedEvent event) {
		if (event == null) {
			return;
		}
		syncSafely(event.getHospitalId(), event.getScreeningDiseaseTestMasterId(), event.getTriggeredBy());
		syncSafely(event.getHospitalId(), event.getClinicalDiseaseTestMasterId(), event.getTriggeredBy());
	}

	/**
	 * Synchronous retry entrypoint for manually retriggering report config sync
	 * after an async failure using the same {@link DiseaseTestMasterSavedEvent} payload.
	 */
	public DynamicReportConfigSyncResponse syncNow(DiseaseTestMasterSavedEvent request) {
		if (request == null || (request.getScreeningDiseaseTestMasterId() == null
				&& request.getClinicalDiseaseTestMasterId() == null)) {
			throw new ResponseStatusException(
					HttpStatus.BAD_REQUEST,
					"At least one of screeningDiseaseTestMasterId or clinicalDiseaseTestMasterId is required");
		}

		String triggeredBy = StringUtils.isNotBlank(request.getTriggeredBy())
				? request.getTriggeredBy()
				: SecurityUtils.getCurrentUserLogin();
		DynamicReportConfigSyncResponse response = new DynamicReportConfigSyncResponse();

		if (request.getScreeningDiseaseTestMasterId() != null) {
			response.addResult(syncDiseaseTestMaster(
					request.getHospitalId(),
					request.getScreeningDiseaseTestMasterId(),
					triggeredBy,
					true));
		}

		if (request.getClinicalDiseaseTestMasterId() != null) {
			response.addResult(syncDiseaseTestMaster(
					request.getHospitalId(),
					request.getClinicalDiseaseTestMasterId(),
					triggeredBy,
					true));
		}

		return response;
	}

	/**
	 * Runs after retire/restore commits in {@code CandidateTestService} so the
	 * async update never executes on rollback and runs in a fresh transaction.
	 */
	@Async("reportSyncTaskExecutor")
	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
	public void handleRetireOrRestore(RetireOrRestoreReportEvent event) {
		if (event == null) {
			return;
		}
		try {
			requiresNewTransaction.execute(status -> {
				doSyncRetireOrRestore(
						event.getDiseaseTestMasterId(),
						event.getDiseaseMasterId(),
						event.isRetire());
				return null;
			});
		} catch (Exception ex) {
			log.error("Failed to sync report visibility for diseaseTestMasterId={}, diseaseMasterId={}, isRetire={}",
					event.getDiseaseTestMasterId(), event.getDiseaseMasterId(), event.isRetire(), ex);
		}
	}


	private void doSyncRetireOrRestore(Long diseaseTestMasterId, Long diseaseMasterId, boolean isRetire) {
		List<Long> targetIds;
		if (diseaseTestMasterId != null) {
			targetIds = Collections.singletonList(diseaseTestMasterId);
		} else if (diseaseMasterId != null) {
			targetIds = diseaseTestMasterRepository.findIdsByDiseaseMasterId(diseaseMasterId);
		} else {
			return;
		}

		if (targetIds == null || targetIds.isEmpty()) {
			return;
		}

		boolean currentActive = isRetire;
		boolean newActive = !isRetire;

		int updatedFields = fieldRepository.updateActiveStatusByDiseaseTestMasterIds(
				targetIds, currentActive, newActive);
		int updatedMappings = mappingRepository.updateActiveStatusByDiseaseTestMasterIds(
				targetIds, currentActive, newActive);
		log.info("Updated report visibility for diseaseTestMasterIds={}, isRetire={} [fieldsUpdated={}, mappingsUpdated={}]",
				targetIds, isRetire, updatedFields, updatedMappings);
	}

	private void syncSafely(Long hospitalId, Long diseaseTestMasterId, String triggeredBy) {
		if (diseaseTestMasterId == null) {
			return;
		}
		try {
			syncDiseaseTestMaster(hospitalId, diseaseTestMasterId, triggeredBy, false);
		} catch (Exception ex) {
			log.error("Failed to sync dynamic report config for diseaseTestMasterId={}, hospitalId={}",
					diseaseTestMasterId, hospitalId, ex);
		}
	}

	private SyncItemResult syncDiseaseTestMaster(
			Long eventHospitalId,
			Long diseaseTestMasterId,
			String triggeredBy,
			boolean strict) {
		DiseaseTestMaster dtm = diseaseTestMasterRepository.findByIdWithDetails(diseaseTestMasterId).orElse(null);
		if (dtm == null || Boolean.TRUE.equals(dtm.getIsRecordDeleted())) {
			if (strict) {
				throw new ResponseStatusException(
						HttpStatus.NOT_FOUND,
						"Active DiseaseTestMaster not found for id: " + diseaseTestMasterId);
			}
			log.debug("Skipping report sync for missing/deleted diseaseTestMasterId={}", diseaseTestMasterId);
			return new SyncItemResult(diseaseTestMasterId, null, "SKIPPED", null, null,
					"DiseaseTestMaster missing or deleted");
		}

		String reportCode = dtm.getName() == null ? "" : dtm.getName().trim().toUpperCase();
		if (!SCREENING.equals(reportCode) && !CLINICAL.equals(reportCode)) {
			if (strict) {
				throw new ResponseStatusException(
						HttpStatus.BAD_REQUEST,
						"Unsupported DiseaseTestMaster stage name '" + reportCode + "' for id: " + diseaseTestMasterId);
			}
			log.debug("Skipping report sync for unsupported stage name '{}' (id={})", reportCode, diseaseTestMasterId);
			return new SyncItemResult(diseaseTestMasterId, reportCode, "SKIPPED", null, null,
					"Unsupported stage name");
		}

		Long hospitalId = eventHospitalId != null
				? eventHospitalId
				: (dtm.getHospital() != null ? dtm.getHospital().getId() : null);
		if (hospitalId == null) {
			if (strict) {
				throw new ResponseStatusException(
						HttpStatus.BAD_REQUEST,
						"hospitalId is required for diseaseTestMasterId: " + diseaseTestMasterId);
			}
			log.warn("Cannot sync dynamic report config without hospitalId for diseaseTestMasterId={}",
					diseaseTestMasterId);
			return new SyncItemResult(diseaseTestMasterId, reportCode, "SKIPPED", null, null,
					"hospitalId is missing");
		}

		String sectionName = resolveSectionName(dtm);
		List<TestParam> activeParams = extractActiveParams(dtm.getTestMetrics());
		String configHash = computeConfigHash(sectionName, activeParams);

		String lockKey = hospitalId + ":" + reportCode;
		Object lock = reportLocks.computeIfAbsent(lockKey, k -> new Object());
		synchronized (lock) {
			return requiresNewTransaction.execute(status -> doSyncInTransaction(
					hospitalId, reportCode, diseaseTestMasterId, sectionName, activeParams, configHash, triggeredBy));
		}
	}

	private SyncItemResult doSyncInTransaction(
			Long hospitalId,
			String reportCode,
			Long diseaseTestMasterId,
			String sectionName,
			List<TestParam> activeParams,
			String configHash,
			String triggeredBy) {

		ReportMaster reportMaster = resolveOrCreateReportMaster(hospitalId, reportCode);

		ReportConfigVersion latestPublished = versionRepository
				.findFirstByReportIdAndStatusOrderByVersionNumberDesc(reportMaster.getId(), PUBLISHED)
				.orElse(null);

		Optional<ReportDiseaseMapping> existingMappingOpt = mappingRepository
				.findByReportIdAndDiseaseTestMasterIdAndActiveTrue(reportMaster.getId(), diseaseTestMasterId);

		if (latestPublished != null
				&& existingMappingOpt.isPresent()
				&& configHash.equals(existingMappingOpt.get().getLastSyncedConfigHash())
				&& fieldRepository.existsByConfigVersionIdAndDiseaseTestMaster_IdAndActiveTrue(
						latestPublished.getId(), diseaseTestMasterId)) {
			log.debug("Dynamic report config already up-to-date for reportId={}, diseaseTestMasterId={}",
					reportMaster.getId(), diseaseTestMasterId);
			return new SyncItemResult(
					diseaseTestMasterId,
					reportCode,
					"UP_TO_DATE",
					latestPublished.getId(),
					latestPublished.getVersionNumber(),
					"Configuration already up-to-date");
		}

		DiseaseTestMaster dtmRef = entityManager.getReference(DiseaseTestMaster.class, diseaseTestMasterId);

		ReportDiseaseMapping mapping = upsertDiseaseMapping(
				reportMaster.getId(),
				dtmRef,
				sectionName,
				configHash,
				existingMappingOpt.orElse(null));

		boolean createdNewVersion = latestPublished == null;
		ReportConfigVersion targetVersion = createdNewVersion
				? createPublishedVersion(reportMaster.getId(), triggeredBy)
				: latestPublished;

		DiffResult diffResult = syncFieldsInPlace(
				targetVersion,
				createdNewVersion,
				dtmRef,
				diseaseTestMasterId,
				sectionName,
				mapping.getBaseOrder(),
				activeParams);

		if (!createdNewVersion && diffResult.hasChanges()) {
			String actor = truncate(StringUtils.isNotBlank(triggeredBy) ? triggeredBy.trim() : "SYSTEM", 100);
			targetVersion.setPublishedBy(actor);
			targetVersion.setPublishedDate(LocalDateTime.now());
			versionRepository.save(targetVersion);
		}

		log.info("Synced dynamic report config version {} (id={}) for hospitalId={}, reportCode={}, diseaseTestMasterId={} [added={}, removed={}, updated={}]",
				targetVersion.getVersionNumber(), targetVersion.getId(), hospitalId, reportCode,
				diseaseTestMasterId, diffResult.addedCount, diffResult.removedCount, diffResult.updatedCount);

		return new SyncItemResult(
				diseaseTestMasterId,
				reportCode,
				"PUBLISHED",
				targetVersion.getId(),
				targetVersion.getVersionNumber(),
				String.format("Synced report_field_config (added=%d, removed=%d, updated=%d)",
						diffResult.addedCount, diffResult.removedCount, diffResult.updatedCount));
	}

	private DiffResult syncFieldsInPlace(
			ReportConfigVersion targetVersion,
			boolean createdNewVersion,
			DiseaseTestMaster dtmRef,
			Long diseaseTestMasterId,
			String sectionName,
			int baseOrder,
			List<TestParam> activeParams) {

		List<ReportFieldConfig> diseaseFields = createdNewVersion
				? Collections.<ReportFieldConfig>emptyList()
				: fieldRepository.findByConfigVersionIdAndDiseaseTestMasterIdOrderByDisplayOrderAscIdAsc(
						targetVersion.getId(), diseaseTestMasterId);

		Map<String, String> existingFieldKeyToSection = new HashMap<String, String>();
		if (!createdNewVersion) {
			List<FieldKeySectionProjection> otherKeys = fieldRepository
					.findOtherFieldKeysByConfigVersionId(targetVersion.getId(), diseaseTestMasterId);
			for (FieldKeySectionProjection projection : otherKeys) {
				if (StringUtils.isNotBlank(projection.getFieldKey())) {
					existingFieldKeyToSection.put(projection.getFieldKey(), projection.getSectionName());
				}
			}
		}

		Map<String, ReportFieldConfig> existingSystemBySourceKey = new LinkedHashMap<String, ReportFieldConfig>();
		Map<String, Deque<ReportFieldConfig>> existingJsonByTestName = new LinkedHashMap<String, Deque<ReportFieldConfig>>();
		List<ReportFieldConfig> unmatchedJsonFields = new ArrayList<ReportFieldConfig>();

		for (ReportFieldConfig existing : diseaseFields) {
			if (SOURCE_SYSTEM.equalsIgnoreCase(existing.getSourceType())
					&& StringUtils.isNotBlank(existing.getSourceKey())) {
				existingSystemBySourceKey.putIfAbsent(existing.getSourceKey(), existing);
			} else if (SOURCE_JSON.equalsIgnoreCase(existing.getSourceType())) {
				if (StringUtils.isNotBlank(existing.getTestName())) {
					existingJsonByTestName
							.computeIfAbsent(existing.getTestName().trim(), k -> new ArrayDeque<ReportFieldConfig>())
							.add(existing);
				} else {
					unmatchedJsonFields.add(existing);
				}
			}
		}

		Set<String> usedKeysInDisease = new HashSet<String>();
		Set<ReportFieldConfig> fieldsToSave = new LinkedHashSet<ReportFieldConfig>();
		List<TestParam> addedParams = new ArrayList<TestParam>();
		int maxVisibleJsonOrder = baseOrder + 100;
		int updatedCount = 0;

		// 1. Match existing JSON fields first to preserve their fieldKey/displayName/order/options
		for (TestParam param : activeParams) {
			String testName = param.getTestName().trim();
			Deque<ReportFieldConfig> existingQueue = existingJsonByTestName.get(testName);
			if (existingQueue != null && !existingQueue.isEmpty()) {
				ReportFieldConfig kept = existingQueue.pollFirst();
				if (StringUtils.isNotBlank(kept.getFieldKey())) {
					usedKeysInDisease.add(kept.getFieldKey());
					existingFieldKeyToSection.put(kept.getFieldKey(), sectionName);
				}
				if (!Boolean.FALSE.equals(kept.getVisible())
						&& kept.getDisplayOrder() != null
						&& kept.getDisplayOrder() > maxVisibleJsonOrder) {
					maxVisibleJsonOrder = kept.getDisplayOrder();
				}

				String normalizedValueType = truncate(StringUtils.trimToNull(param.getValueType()), 50);
				boolean changed = false;
				if (!Objects.equals(kept.getSectionName(), sectionName)) {
					kept.setSectionName(sectionName);
					changed = true;
				}
				if (!Objects.equals(kept.getValueType(), normalizedValueType)) {
					kept.setValueType(normalizedValueType);
					changed = true;
				}
				if (!Boolean.TRUE.equals(kept.getActive())) {
					kept.setActive(Boolean.TRUE);
					changed = true;
				}
				if (changed) {
					fieldsToSave.add(kept);
					updatedCount++;
				}
			} else {
				addedParams.add(param);
			}
		}

		// 2. Bulk-delete removed JSON fields (and their options) before inserting newly added fields
		List<ReportFieldConfig> fieldsToDelete = new ArrayList<ReportFieldConfig>(unmatchedJsonFields);
		for (Deque<ReportFieldConfig> remaining : existingJsonByTestName.values()) {
			fieldsToDelete.addAll(remaining);
		}
		int removedCount = fieldsToDelete.size();
		if (!fieldsToDelete.isEmpty()) {
			List<Long> deletedIds = new ArrayList<Long>(fieldsToDelete.size());
			for (ReportFieldConfig field : fieldsToDelete) {
				deletedIds.add(field.getId());
			}
			optionRepository.deleteByReportFieldConfigIdInBulk(deletedIds);
			fieldRepository.deleteByIdInBulk(deletedIds);
			for (ReportFieldConfig field : fieldsToDelete) {
				entityManager.detach(field);
			}
		}

		// 3. Reserve existing SYSTEM fieldKeys and insert any missing opening SYSTEM fields
		for (ReportFieldConfig sysField : existingSystemBySourceKey.values()) {
			if (StringUtils.isNotBlank(sysField.getFieldKey())) {
				usedKeysInDisease.add(sysField.getFieldKey());
				existingFieldKeyToSection.put(sysField.getFieldKey(), sectionName);
			}
			if (!Objects.equals(sysField.getSectionName(), sectionName) || !Boolean.TRUE.equals(sysField.getActive())) {
				sysField.setSectionName(sectionName);
				sysField.setActive(Boolean.TRUE);
				fieldsToSave.add(sysField);
			}
		}

		String prefix = resolveSectionPrefix(sectionName, diseaseTestMasterId, existingFieldKeyToSection);
		int addedCount = 0;

		addedCount += ensureSystemField(existingSystemBySourceKey, fieldsToSave, targetVersion.getId(),
				dtmRef, diseaseTestMasterId, sectionName, prefix, "created_date",
				truncate(sectionName + " CREATED DATE", 255), "createdDate", baseOrder + 1,
				usedKeysInDisease, existingFieldKeyToSection);
		addedCount += ensureSystemField(existingSystemBySourceKey, fieldsToSave, targetVersion.getId(),
				dtmRef, diseaseTestMasterId, sectionName, prefix, "created_by",
				"CREATED BY", "createdBy", baseOrder + 2,
				usedKeysInDisease, existingFieldKeyToSection);
		addedCount += ensureSystemField(existingSystemBySourceKey, fieldsToSave, targetVersion.getId(),
				dtmRef, diseaseTestMasterId, sectionName, prefix, "modified_date",
				truncate(sectionName + " MODIFIED DATE", 255), "lastModifiedDate", baseOrder + 3,
				usedKeysInDisease, existingFieldKeyToSection);
		addedCount += ensureSystemField(existingSystemBySourceKey, fieldsToSave, targetVersion.getId(),
				dtmRef, diseaseTestMasterId, sectionName, prefix, "modified_by",
				"MODIFIED BY", "lastModifiedBy", baseOrder + 4,
				usedKeysInDisease, existingFieldKeyToSection);

		// 4. Insert newly added JSON fields
		int nextJsonOrder = maxVisibleJsonOrder + 1;
		for (TestParam addedParam : addedParams) {
			String testName = addedParam.getTestName().trim();
			String sanitizedParam = sanitizeIdentifier(testName);
			String fieldKey = uniqueDiseaseKey(prefix, sanitizedParam, usedKeysInDisease, existingFieldKeyToSection,
					sectionName, diseaseTestMasterId);

			ReportFieldConfig jsonField = new ReportFieldConfig();
			jsonField.setConfigVersionId(targetVersion.getId());
			jsonField.setDiseaseTestMaster(dtmRef);
			jsonField.setSectionName(sectionName);
			jsonField.setTestName(truncate(testName, 255));
			jsonField.setFieldKey(fieldKey);
			jsonField.setDisplayName(truncate(testName.toUpperCase(), 255));
			jsonField.setSourceType(SOURCE_JSON);
			jsonField.setSourceKey(null);
			jsonField.setValueType(truncate(StringUtils.trimToNull(addedParam.getValueType()), 50));
			jsonField.setDataType(DATA_TYPE_STRING);
			jsonField.setDisplayOrder(nextJsonOrder++);
			jsonField.setColumnWidth(DEFAULT_COLUMN_WIDTH);
			jsonField.setVisible(Boolean.TRUE);
			jsonField.setActive(Boolean.TRUE);
			fieldsToSave.add(jsonField);
			addedCount++;
		}

		// 5. Ensure closing SYSTEM status field exists and stays after all JSON fields
		int statusOrder = Math.max(baseOrder + 900, nextJsonOrder);
		ReportFieldConfig existingStatus = existingSystemBySourceKey.get("completed");
		if (existingStatus == null) {
			fieldsToSave.add(buildSystemField(targetVersion.getId(), dtmRef, sectionName,
					uniqueDiseaseKey(prefix, "status", usedKeysInDisease, existingFieldKeyToSection, sectionName,
							diseaseTestMasterId),
					"STATUS", "completed", statusOrder));
			addedCount++;
		} else if (existingStatus.getDisplayOrder() == null || existingStatus.getDisplayOrder() < nextJsonOrder) {
			existingStatus.setDisplayOrder(statusOrder);
			fieldsToSave.add(existingStatus);
		}

		if (!fieldsToSave.isEmpty()) {
			fieldRepository.saveAll(fieldsToSave);
		}

		return new DiffResult(addedCount, removedCount, updatedCount);
	}

	private int ensureSystemField(
			Map<String, ReportFieldConfig> existingSystemBySourceKey,
			Set<ReportFieldConfig> fieldsToSave,
			Long configVersionId,
			DiseaseTestMaster dtmRef,
			Long diseaseTestMasterId,
			String sectionName,
			String prefix,
			String keyPart,
			String displayName,
			String sourceKey,
			int displayOrder,
			Set<String> usedKeysInDisease,
			Map<String, String> existingFieldKeyToSection) {
		if (existingSystemBySourceKey.containsKey(sourceKey)) {
			return 0;
		}
		String fieldKey = uniqueDiseaseKey(prefix, keyPart, usedKeysInDisease, existingFieldKeyToSection, sectionName,
				diseaseTestMasterId);
		fieldsToSave.add(buildSystemField(configVersionId, dtmRef, sectionName,
				fieldKey, displayName, sourceKey, displayOrder));
		return 1;
	}

	private ReportMaster resolveOrCreateReportMaster(Long hospitalId, String reportCode) {
		return reportMasterRepository
				.findFirstByHospitalIdAndReportCodeAndActiveTrue(hospitalId, reportCode)
				.orElseGet(() -> {
					ReportMaster master = new ReportMaster();
					master.setHospitalId(hospitalId);
					master.setReportCode(reportCode);
					master.setReportName(reportCode + " REPORT");
					master.setActive(Boolean.TRUE);
					return reportMasterRepository.save(master);
				});
	}

	private ReportDiseaseMapping upsertDiseaseMapping(
			Long reportId,
			DiseaseTestMaster dtmRef,
			String sectionName,
			String configHash,
			ReportDiseaseMapping existing) {
		if (existing != null) {
			if (Objects.equals(existing.getSectionName(), sectionName)
					&& Objects.equals(existing.getLastSyncedConfigHash(), configHash)) {
				return existing;
			}
			existing.setSectionName(sectionName);
			existing.setLastSyncedConfigHash(configHash);
			return mappingRepository.save(existing);
		}

		MaxMappingOrderProjection maxOrders = mappingRepository.findMaxOrdersByReportId(reportId);
		int maxSectionOrder = maxOrders != null && maxOrders.getMaxSectionOrder() != null
				? maxOrders.getMaxSectionOrder()
				: 0;
		int maxBaseOrder = maxOrders != null && maxOrders.getMaxBaseOrder() != null
				? maxOrders.getMaxBaseOrder()
				: 0;

		int nextSectionOrder = maxSectionOrder + 1;
		int nextBaseOrder = Math.max(nextSectionOrder * BASE_ORDER_STEP, maxBaseOrder + BASE_ORDER_STEP);

		ReportDiseaseMapping mapping = new ReportDiseaseMapping();
		mapping.setReportId(reportId);
		mapping.setDiseaseTestMaster(dtmRef);
		mapping.setSectionName(sectionName);
		mapping.setSectionOrder(nextSectionOrder);
		mapping.setBaseOrder(nextBaseOrder);
		mapping.setLastSyncedConfigHash(configHash);
		mapping.setActive(Boolean.TRUE);
		return mappingRepository.save(mapping);
	}

	private ReportConfigVersion createPublishedVersion(Long reportId, String triggeredBy) {
		int nextVersion = versionRepository.findFirstByReportIdOrderByVersionNumberDesc(reportId)
				.map(v -> (v.getVersionNumber() == null ? 0 : v.getVersionNumber()) + 1)
				.orElse(1);

		String actor = truncate(StringUtils.isNotBlank(triggeredBy) ? triggeredBy.trim() : "SYSTEM", 100);
		LocalDateTime now = LocalDateTime.now();

		ReportConfigVersion version = new ReportConfigVersion();
		version.setReportId(reportId);
		version.setVersionNumber(nextVersion);
		version.setStatus(PUBLISHED);
		version.setCreatedBy(actor);
		version.setCreatedDate(now);
		version.setPublishedBy(actor);
		version.setPublishedDate(now);
		return versionRepository.save(version);
	}

	private ReportFieldConfig buildSystemField(
			Long configVersionId,
			DiseaseTestMaster dtmRef,
			String sectionName,
			String fieldKey,
			String displayName,
			String sourceKey,
			int displayOrder) {
		ReportFieldConfig field = new ReportFieldConfig();
		field.setConfigVersionId(configVersionId);
		field.setDiseaseTestMaster(dtmRef);
		field.setSectionName(sectionName);
		field.setTestName(null);
		field.setFieldKey(fieldKey);
		field.setDisplayName(displayName);
		field.setSourceType(SOURCE_SYSTEM);
		field.setSourceKey(sourceKey);
		field.setValueType(null);
		field.setDataType(DATA_TYPE_STRING);
		field.setDisplayOrder(displayOrder);
		field.setColumnWidth(DEFAULT_COLUMN_WIDTH);
		field.setVisible(Boolean.TRUE);
		field.setActive(Boolean.TRUE);
		return field;
	}

	private String resolveSectionName(DiseaseTestMaster dtm) {
		String raw = dtm.getDescription();
		if (StringUtils.isBlank(raw) && dtm.getDiseaseMaster() != null) {
			raw = dtm.getDiseaseMaster().getName();
		}
		if (StringUtils.isBlank(raw)) {
			raw = "SECTION_" + dtm.getId();
		}
		return truncate(raw.trim().toUpperCase(), 100);
	}

	private String resolveSectionPrefix(
			String sectionName,
			Long diseaseTestMasterId,
			Map<String, String> existingFieldKeyToSection) {
		String basePrefix = sanitizeIdentifier(sectionName);
		String probeKey = joinKey(basePrefix, "created_date", "");
		String ownerSection = existingFieldKeyToSection.get(probeKey);
		if (ownerSection != null && !ownerSection.equalsIgnoreCase(sectionName)) {
			return joinKey(basePrefix, String.valueOf(diseaseTestMasterId), "");
		}
		return basePrefix;
	}

	private String uniqueDiseaseKey(
			String prefix,
			String basePart,
			Set<String> usedKeysInDisease,
			Map<String, String> existingFieldKeyToSection,
			String sectionName,
			Long diseaseTestMasterId) {
		String cleanBase = basePart.startsWith(prefix + "_") ? basePart : joinKey(prefix, basePart, "");
		String candidate = cleanBase;
		int seq = 2;
		while (isKeyConflicting(candidate, usedKeysInDisease, existingFieldKeyToSection, sectionName)) {
			String suffix = "_" + seq;
			candidate = joinKey(cleanBase, "", suffix);
			seq++;
		}
		if (!VALID_FIELD_KEY.matcher(candidate).matches()) {
			candidate = joinKey("f_" + diseaseTestMasterId, String.valueOf(usedKeysInDisease.size() + 1), "");
		}
		usedKeysInDisease.add(candidate);
		existingFieldKeyToSection.put(candidate, sectionName);
		return candidate;
	}

	private boolean isKeyConflicting(
			String candidate,
			Set<String> usedKeysInDisease,
			Map<String, String> existingFieldKeyToSection,
			String sectionName) {
		if (usedKeysInDisease.contains(candidate)) {
			return true;
		}
		String ownerSection = existingFieldKeyToSection.get(candidate);
		return ownerSection != null && !ownerSection.equalsIgnoreCase(sectionName);
	}

	private String joinKey(String left, String right, String suffix) {
		String combined = StringUtils.isEmpty(right) ? left : left + "_" + right;
		int maxBaseLen = MAX_FIELD_KEY_LENGTH - suffix.length();
		if (combined.length() > maxBaseLen) {
			combined = combined.substring(0, maxBaseLen).replaceAll("_+$", "");
		}
		if (combined.isEmpty() || !Character.isLetter(combined.charAt(0))) {
			combined = "f_" + combined;
			if (combined.length() > maxBaseLen) {
				combined = combined.substring(0, maxBaseLen);
			}
		}
		return combined + suffix;
	}

	private String sanitizeIdentifier(String raw) {
		if (StringUtils.isBlank(raw)) {
			return "field";
		}
		String normalized = raw.trim().toLowerCase()
				.replaceAll("[^a-z0-9]+", "_")
				.replaceAll("^_+|_+$", "");
		if (normalized.isEmpty()) {
			return "field";
		}
		if (!Character.isLetter(normalized.charAt(0))) {
			normalized = "f_" + normalized;
		}
		return truncate(normalized, MAX_FIELD_KEY_LENGTH);
	}

	private List<TestParam> extractActiveParams(CommonTestParamsDTO testMetrics) {
		if (testMetrics == null || testMetrics.getParams() == null) {
			return Collections.emptyList();
		}
		List<TestParam> result = new ArrayList<TestParam>();
		for (TestParam param : testMetrics.getParams()) {
			if (param != null && StringUtils.isNotBlank(param.getTestName())) {
				result.add(param);
			}
		}
		return result;
	}

	private String computeConfigHash(String sectionName, List<TestParam> params) {
		StringBuilder sb = new StringBuilder();
		sb.append("section=").append(sectionName).append(';');
		for (TestParam param : params) {
			sb.append(param.getTestName().trim())
					.append('|')
					.append(StringUtils.trimToEmpty(param.getValueType()))
					.append(';');
		}
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			byte[] hash = digest.digest(sb.toString().getBytes(StandardCharsets.UTF_8));
			StringBuilder hex = new StringBuilder(hash.length * 2);
			for (byte b : hash) {
				hex.append(String.format("%02x", b));
			}
			return hex.toString();
		} catch (NoSuchAlgorithmException ex) {
			throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
		}
	}

	private String truncate(String value, int maxLength) {
		if (value == null || value.length() <= maxLength) {
			return value;
		}
		return value.substring(0, maxLength);
	}

	private static class DiffResult {
		private final int addedCount;
		private final int removedCount;
		private final int updatedCount;

		private DiffResult(int addedCount, int removedCount, int updatedCount) {
			this.addedCount = addedCount;
			this.removedCount = removedCount;
			this.updatedCount = updatedCount;
		}

		private boolean hasChanges() {
			return addedCount > 0 || removedCount > 0 || updatedCount > 0;
		}
	}
}
