package com.curable.service;

import java.util.LinkedList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import javax.transaction.Transactional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import com.curable.domain.CandidateTest;
import com.curable.domain.DiseaseTestMaster;
import com.curable.report.dynamic.service.RetireOrRestoreReportEvent;
import com.curable.repository.CandidateTestRepository;
import com.curable.repository.DiseaseMasterRepository;
import com.curable.repository.DiseaseTestMasterRepository;
import com.curable.service.dto.CandidateTestDTO;
import com.curable.service.dto.custom.CandidateSearchCustomDTO;
import com.curable.service.mapper.CandidateTestMapper;

@Service
@Transactional
public class CandidateTestService {

	@Autowired
	private CandidateTestRepository candidateTestRepository;

	@Autowired
	private DiseaseTestMasterRepository diseaseTestMasterRepository;

	// @Autowired
	private final CandidateTestMapper candidateTestMapper;

	@Autowired
	private DiseaseMasterRepository diseaseMasterRepository;

	@Autowired
	private ApplicationEventPublisher eventPublisher;

	public CandidateTestService(CandidateTestMapper candidateTestMapper) {
		this.candidateTestMapper = candidateTestMapper;
	}

	public List<CandidateTestDTO> getAll() {
		return candidateTestRepository.findAll().stream().map(candidateTestMapper::toDto)
				.collect(Collectors.toCollection(LinkedList::new));
	}

	public Optional<CandidateTestDTO> findBy(Long id) {
		// log.debug("Request to get CandidateTest : {}", id);
		return candidateTestRepository.findById(id).map(candidateTestMapper::toDto);
	}

	public CandidateTestDTO save(CandidateTestDTO candidateTestDTO) {
		// log.debug("Request to save CandidateTest : {}", candidateTestDTO);
		CandidateTest candidateTest = candidateTestMapper.toEntity(candidateTestDTO);
		candidateTest = candidateTestRepository.save(candidateTest);
		CandidateTestDTO result = candidateTestMapper.toDto(candidateTest);
		return result;
	}

	public List<CandidateTestDTO> findByCandidate_IdAndIsRecordDeletedFalse(Long candidateId) {
		// log.debug("Request to get CandidateTest : {}", candidateId);
		return candidateTestRepository.findByCandidate_IdAndIsRecordDeletedFalse(candidateId).stream()
				.map(candidateTestMapper::toDto).collect(Collectors.toCollection(LinkedList::new));
	}

	public List<CandidateTestDTO> findByDiseaseTestMaster_IdAndIsRecordDeletedFalse(Long diseaseTestMasterId) {
		// log.debug("Request to get CandidateTest : {}", diseaseTestMasterId);
		return candidateTestRepository.findByDiseaseTestMaster_IdAndIsRecordDeletedFalse(diseaseTestMasterId).stream()
				.map(candidateTestMapper::toDto).collect(Collectors.toCollection(LinkedList::new));
	}

	public List<CandidateTestDTO> findByDiagnosisLookup_IdAndIsRecordDeletedFalse(Long diagnosisLookupId) {
		// log.debug("Request to get CandidateTest : {}", diagnosisLookupId);
		return null;
	}

	public List<CandidateTestDTO> findByTreatmentLookup_IdAndIsRecordDeletedFalse(Long treatmentLookupId) {
		// log.debug("Request to get CandidateTest : {}", treatmentLookupId);
		return null;
	}

	public void delete(Long id) {
		// log.debug("Request to delete : {}",id );
		candidateTestRepository.deleteById(id);
	}

	public CandidateTestDTO getScreeningDetailsByType(CandidateSearchCustomDTO candidateSearchCustomDTO) {
		return candidateTestRepository.getScreeningOrClinicalData(candidateSearchCustomDTO.getCandidateId(),
				candidateSearchCustomDTO.getDiseaseTypeId());
	}

	@Transactional(rollbackOn = Exception.class)
	public boolean isTestCompleted(Long diseaseTestMasterId, Long diseaseMasterId, boolean isRetire) {

		// Case 1: Single DiseaseTestMaster
		if (diseaseTestMasterId != null) {

			if (isRetire) {
				Long pending = candidateTestRepository
						.countByDiseaseTestMaster_IdAndCompletedAndIsRecordDeletedFalse(
								diseaseTestMasterId, 0);
				if (pending > 0) {
					return false;
				}
				int updatedRecordsCount = diseaseTestMasterRepository
						.updateRecordStatusByDiseaseTestMasterId(diseaseTestMasterId, false, true);
				return updatedRecordsCount > 0;
			} else {
				int updatedRecordsCount = diseaseTestMasterRepository
						.updateRecordStatusByDiseaseTestMasterId(diseaseTestMasterId, true, false);
				return updatedRecordsCount > 0;
			}
		}

		// Case 2: All DiseaseTestMasters under a DiseaseMaster
		if (diseaseMasterId != null) {

			if (isRetire) {
				Long pending = candidateTestRepository
						.countCompletedTestsByDiseaseMasterId(diseaseMasterId, 0);
				if (pending > 0) {
					return false;
				}
				int updatedRecordsCount = diseaseTestMasterRepository
						.updateRecordStatusByDiseaseMasterId(diseaseMasterId, false, true);
				diseaseMasterRepository.updateRecordStatusByDiseaseMasterId(diseaseMasterId, false, true);
				return updatedRecordsCount > 0;
			} else {
				int updatedRecordsCount = diseaseTestMasterRepository
						.updateRecordStatusByDiseaseMasterId(diseaseMasterId, true, false);
				diseaseMasterRepository.updateRecordStatusByDiseaseMasterId(diseaseMasterId, true, false);
				return updatedRecordsCount > 0;
			}
		}
		return false;
	}

	/**
	 * Retires or restores a single {@code diseaseTestMasterId} or an entire
	 * {@code diseaseMasterId}, and if {@link #isTestCompleted} succeeds, updates
	 * the corresponding dynamic report field visibility.
	 */
	@Transactional(rollbackOn = Exception.class)
	public boolean retireOrRestoreWithReportSync(Long diseaseTestMasterId, Long diseaseMasterId, boolean isRetire) {
		boolean updated = isTestCompleted(diseaseTestMasterId, diseaseMasterId, isRetire);
		if (updated) {
			eventPublisher.publishEvent(new RetireOrRestoreReportEvent(
					diseaseTestMasterId, diseaseMasterId, isRetire));
		}
		return updated;
	}

	public boolean isClinicalPending(Long diseaseTestMasterId) {
		Long pending = candidateTestRepository
				.countByDiseaseTestMaster_IdAndCompletedAndIsRecordDeletedFalse(
						diseaseTestMasterId, 0);
		if (pending > 0) {
			return false;
		}
		return true;
	}
}
