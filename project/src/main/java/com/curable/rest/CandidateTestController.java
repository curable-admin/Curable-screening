package com.curable.rest;

import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.curable.service.CandidateTestService;
import com.curable.service.dto.CandidateTestDTO;

@RestController
public class CandidateTestController {

	@Autowired
	private CandidateTestService service;

	// RESTful API methods for Retrieval operation
	@GetMapping("/candidatetest")
	public List<CandidateTestDTO> getAllCandidateTests() {
		// log.debug("REST request to get all CandidateTest");
		return service.getAll();
	}

	@GetMapping("/candidatetest/{id}")
	public Optional<CandidateTestDTO> getCandidateTest(@PathVariable Long id) {
		// log.debug("REST request to get CandidateTests : {}", id);
		return service.findBy(id);
	}

	@PostMapping("/candidatetest")
	public void postCandidateTest(@RequestBody CandidateTestDTO candidatetest) {
		// log.debug("REST request to save candidatetest : {}", id);
		service.save(candidatetest);

	}

	@GetMapping("/candidatetest/candidate/{id}")
	public List<CandidateTestDTO> getCandidateTestCandidate(@PathVariable Long id) {
		// log.debug("REST request to get CandidateTests : {}", id);
		return service.findByCandidate_IdAndIsRecordDeletedFalse(id);
	}

	@GetMapping("/candidatetest/diseasetestmaster/{id}")
	public List<CandidateTestDTO> getCandidateTestDiseaseTestMaster(@PathVariable Long id) {
		// log.debug("REST request to get CandidateTests : {}", id);
		return service.findByDiseaseTestMaster_IdAndIsRecordDeletedFalse(id);
	}

	@GetMapping("/candidatetest/diagnosislookup/{id}")
	public List<CandidateTestDTO> getCandidateTestDiagnosisLookup(@PathVariable Long id) {
		// log.debug("REST request to get CandidateTests : {}", id);
		return service.findByDiagnosisLookup_IdAndIsRecordDeletedFalse(id);
	}

	@GetMapping("/candidatetest/treatmentlookup/{id}")
	public List<CandidateTestDTO> getCandidateTestTreatmentLookup(@PathVariable Long id) {
		// log.debug("REST request to get CandidateTests : {}", id);
		return service.findByTreatmentLookup_IdAndIsRecordDeletedFalse(id);
	}

	@PostMapping("/RetireOrRestore")
	public boolean retireOrRestore(@RequestParam(required = false)  Long diseaseTestMasterId, @RequestParam(required = false) Long diseaseMasterId,
			@RequestParam(required = true) boolean isRetire) {
		return service.retireOrRestoreWithReportSync(diseaseTestMasterId, diseaseMasterId, isRetire);

	}
	@GetMapping("/isClinicalPending")
	public boolean isClinicalPending(@RequestParam(required = true)  Long diseaseTestMasterId) {
		return service.isClinicalPending(diseaseTestMasterId);

	}
}
