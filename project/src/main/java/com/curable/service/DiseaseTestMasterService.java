package com.curable.service;

import com.curable.repository.CandidateTestRepository;
import com.curable.repository.DiseaseMasterRepository;

import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.transaction.annotation.Transactional;

import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import com.curable.config.SecurityUtils;
import com.curable.domain.DiseaseMaster;
import com.curable.domain.DiseaseTestMaster;
import com.curable.domain.enums.Gender;
import com.curable.report.dynamic.service.DiseaseTestMasterSavedEvent;
import com.curable.repository.DiseaseTestMasterRepository;
import com.curable.service.dto.DiseaseTestMasterDTO;
import com.curable.service.dto.custom.DiseaseTestMasterProjectionDTO;
import com.curable.service.dto.custom.DiseaseTypeWithSubTypesDTO;
import com.curable.service.mapper.DiseaseTestMasterMapper;

@Service
@Transactional
public class DiseaseTestMasterService {

	private final DiseaseMasterRepository diseaseMasterRepository;

	@Autowired
	private DiseaseTestMasterRepository diseaseTestMasterRepository;

	// @Autowired
	private final DiseaseTestMasterMapper diseaseTestMasterMapper;

	private final ApplicationEventPublisher eventPublisher;

	@Autowired
	CandidateTestRepository candidateTestRepository;

	public DiseaseTestMasterService(DiseaseTestMasterMapper diseaseTestMasterMapper,
			DiseaseMasterRepository diseaseMasterRepository,
			ApplicationEventPublisher eventPublisher) {
		this.diseaseTestMasterMapper = diseaseTestMasterMapper;
		this.diseaseMasterRepository = diseaseMasterRepository;
		this.eventPublisher = eventPublisher;
	}

	public List<DiseaseTestMasterDTO> getAll() {
		return diseaseTestMasterRepository.findAll().stream().map(diseaseTestMasterMapper::toDto)
				.collect(Collectors.toCollection(LinkedList::new));
	}

	public Optional<DiseaseTestMasterDTO> findBy(Long id) {
		// log.debug("Request to get DiseaseTestMaster : {}", id);
		return diseaseTestMasterRepository.findById(id).map(diseaseTestMasterMapper::toDto);
	}

	public DiseaseTestMasterDTO save(DiseaseTestMasterDTO diseaseTestMasterDTO) {
		// log.debug("Request to save DiseaseTestMaster : {}", diseaseTestMasterDTO);
		DiseaseTestMaster diseaseTestMaster = diseaseTestMasterMapper.toEntity(diseaseTestMasterDTO);
		diseaseTestMaster = diseaseTestMasterRepository.save(diseaseTestMaster);
		DiseaseTestMasterDTO result = diseaseTestMasterMapper.toDto(diseaseTestMaster);
		return result;
	}

	public void delete(Long id) {
		// log.debug("Request to delete : {}",id );
		diseaseTestMasterRepository.deleteById(id);
	}

	public DiseaseTestMasterDTO getMetrics(String type, Long hospitalId) {
		DiseaseTestMaster data = diseaseTestMasterRepository.findByStageAndHospital_idAndIsRecordDeletedFalse(type,
				hospitalId);
		DiseaseTestMasterDTO dto = diseaseTestMasterMapper.toDto(data);
		return diseaseTestMasterMapper
				.toDto(diseaseTestMasterRepository.findByStageAndHospital_idAndIsRecordDeletedFalse(type, hospitalId));
	}

	public DiseaseTestMasterDTO getMetrics(String type, Gender gender, Long hospitalId) {
		if (gender.equals(Gender.OTHER))
			gender = (Gender.FEMALE);
		return diseaseTestMasterMapper.toDto(diseaseTestMasterRepository
				.findByNameAndGenderAndHospital_idAndIsRecordDeletedFalse(type, gender, hospitalId));
	}

	public DiseaseTestMasterDTO getMetricsById(Long id) {
		return diseaseTestMasterMapper.toDto(diseaseTestMasterRepository.findByIdAndIsRecordDeletedFalse(id));
	}

	/**
	 * Existing API
	 * Returns only active disease test master records.
	 */
	public List<DiseaseTypeWithSubTypesDTO> getDiseaseTypesWithSubTypesByHospitalId(
			Long hospitalId) {

		List<DiseaseTestMasterProjectionDTO> projections = diseaseTestMasterRepository
				.findProjectionByHospitalId(hospitalId);

		return mapDiseaseTypesWithSubTypes(projections);
	}

	/**
	 * New API
	 * Returns both active and deleted disease test master records.
	 */
	public List<DiseaseTypeWithSubTypesDTO> getDiseaseQTypesWithSubTypesByHospitalId(
			Long hospitalId) {

		List<DiseaseTestMasterProjectionDTO> projections = diseaseTestMasterRepository
				.findAllProjectionByHospitalId(hospitalId);

		return mapDiseaseTypesWithSubTypes(projections);
	}

	/**
	 * Common method
	 * Groups disease test master records by disease master ID
	 * and maps them into the response DTO.
	 */
	private List<DiseaseTypeWithSubTypesDTO> mapDiseaseTypesWithSubTypes(
			List<DiseaseTestMasterProjectionDTO> projections) {

		if (projections == null || projections.isEmpty()) {
			return Collections.emptyList();
		}

		Map<Long, List<DiseaseTestMasterProjectionDTO>> groupedByDiseaseMaster = projections.stream()
				.collect(Collectors.groupingBy(
						DiseaseTestMasterProjectionDTO::getDiseaseMasterId,
						LinkedHashMap::new,
						Collectors.toList()));

		return groupedByDiseaseMaster.values().stream()
				.map(subTypes -> {

					String diseaseTypeName = subTypes.get(0).getDiseaseMasterName();
					Boolean isRecordDeleted = subTypes.get(0).getIsRecordDeleted1();
					Long id = subTypes.get(0).getDiseaseMasterId();

					List<DiseaseTypeWithSubTypesDTO.SubDiseaseTypeDTO> subDiseaseTypes = subTypes.stream()
							.map(projection -> new DiseaseTypeWithSubTypesDTO.SubDiseaseTypeDTO(
									projection.getDiseaseTestMasterId(),
									projection.getDiseaseTestMasterName(),
									projection.getIsRecordDeleted2()))
							.collect(Collectors.toList());

					return new DiseaseTypeWithSubTypesDTO(id,
							diseaseTypeName, isRecordDeleted,
							subDiseaseTypes);
				})
				.collect(Collectors.toList());
	}

	public List<DiseaseTestMasterDTO> getSubDisease(Long id) {

		List<DiseaseTestMasterDTO> result = new LinkedList<>();

		DiseaseTestMaster diseaseTestMaster = diseaseTestMasterRepository.findByIdAndIsRecordDeletedFalse(id);

		if (diseaseTestMaster == null) {
			return result;
		}
		if ("ELIGIBILE".equals(diseaseTestMaster.getName())) {
			return Arrays.asList(diseaseTestMasterMapper.toDto(diseaseTestMaster));
		}
		if (diseaseTestMaster.getCondition() != null && diseaseTestMaster.getCondition().equals(">=0")) {
			diseaseTestMaster.setCondition("");
		}
		Long pendingScreening = candidateTestRepository
				.countByDiseaseTestMaster_IdAndCompletedAndIsRecordDeletedFalse(id, 0);
		// If screening is pendinng then return true else false
		diseaseTestMaster.setDefalutTest(pendingScreening == null ? false : pendingScreening > 0);
		result.add(diseaseTestMasterMapper.toDto(diseaseTestMaster));

		Long diseaseTestId = diseaseTestMaster.getDiseaseTestId();
		if (diseaseTestId != null) {
			DiseaseTestMaster subDiseases = diseaseTestMasterRepository
					.findByIdAndIsRecordDeletedFalse(diseaseTestId);
			Long pendingClinical = candidateTestRepository
					.countByDiseaseTestMaster_IdAndCompletedAndIsRecordDeletedFalse(id, 0);
			// If clinical is pendinng then return true else false
			diseaseTestMaster.setDefalutTest(pendingClinical == null ? false : pendingClinical > 0);
			result.add(diseaseTestMasterMapper.toDto(subDiseases));
		}

		return result;

	}

	@Transactional(rollbackFor = Exception.class)
	public boolean saveBothScreeningAndClinical(List<DiseaseTestMasterDTO> dtos) {

		// 1. Validate input
		if (dtos == null || dtos.isEmpty()) {
			return false;
		}

		// Save ELIGIBLE record directly if present (single-record payload)
		Optional<DiseaseTestMasterDTO> eligibleDto = dtos.stream()
				.filter(d -> d != null && "ELIGIBILE".equalsIgnoreCase(d.getName()))
				.findFirst();

		if (eligibleDto.isPresent()) {
			diseaseTestMasterRepository.save(diseaseTestMasterMapper.toEntity(eligibleDto.get()));
			return true;
		}

		// 2. Get SCREENING record (mandatory)
		List<DiseaseTestMasterDTO> screeningDtos = dtos.stream()
				.filter(d -> "SCREENING".equalsIgnoreCase(d.getName()))
				.collect(Collectors.toList());

		if (screeningDtos.isEmpty()) {
			throw new IllegalArgumentException(
					"SCREENING payload is mandatory");
		}

		// 3. Get CLINICAL record (optional)
		List<DiseaseTestMasterDTO> clinicalDtos = dtos.stream()
				.filter(d -> "CLINICAL".equalsIgnoreCase(d.getName()))
				.collect(Collectors.toList());

		Long clinicalId = null;
		Long diseaseMasterId = null;

		if (!screeningDtos.isEmpty()) {

			DiseaseTestMasterDTO screeningDto = screeningDtos.get(0);

			if (screeningDto.getDiseaseMasterId() != null) {

				diseaseMasterId = screeningDto.getDiseaseMasterId();

			} else if (screeningDto.getDieaseMasterDescription() != null
					&& !screeningDto.getDieaseMasterDescription().trim().isEmpty()) {

				String diseaseDescription = screeningDto.getDieaseMasterDescription().trim();

				Optional<DiseaseMaster> existingDisease = diseaseMasterRepository
						.findByDescriptionIgnoreCase(diseaseDescription);

				if (existingDisease.isPresent()) {

					diseaseMasterId = existingDisease.get().getId();

				} else {

					DiseaseMaster diseaseMaster = new DiseaseMaster(
							null,
							diseaseDescription,
							diseaseDescription);

					diseaseMasterId = diseaseMasterRepository.save(diseaseMaster).getId();
				}
			}
		}

		// 4. Save CLINICAL and retrieve generated ID
		DiseaseTestMaster savedClinical = null;
		if (!clinicalDtos.isEmpty()) {
			DiseaseTestMasterDTO clinicalDto = clinicalDtos.get(0);
			if (StringUtils.isBlank(clinicalDto.getCondition())) {
				clinicalDto.setCondition(">=0");
			}
			clinicalDto.setDiseaseMasterId(diseaseMasterId);
			savedClinical = diseaseTestMasterRepository.save(
					diseaseTestMasterMapper.toEntity(clinicalDto));

			clinicalId = savedClinical.getId();
		}

		// 5. Save SCREENING using CLINICAL ID
		DiseaseTestMasterDTO screeningDto = screeningDtos.get(0);

		if (StringUtils.isBlank(screeningDto.getCondition())) {
			screeningDto.setCondition(">=0");
		}
		screeningDto.setDiseaseTestId(clinicalId);
		screeningDto.setDiseaseMasterId(diseaseMasterId);
		DiseaseTestMaster savedScreening = diseaseTestMasterRepository.save(
				diseaseTestMasterMapper.toEntity(screeningDto));

		Long hospitalId = screeningDto.getHospitalId();
		if (hospitalId == null && !clinicalDtos.isEmpty()) {
			hospitalId = clinicalDtos.get(0).getHospitalId();
		}

		// Trigger async dynamic report config sync after transaction commits
		if (!eligibleDto.isPresent()) {
			eventPublisher.publishEvent(new DiseaseTestMasterSavedEvent(
					hospitalId,
					savedScreening.getId(),
					clinicalId,
					SecurityUtils.getCurrentUserLogin()));
		}

		return true;
	}

}