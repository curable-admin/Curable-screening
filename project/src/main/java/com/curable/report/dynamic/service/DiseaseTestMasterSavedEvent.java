package com.curable.report.dynamic.service;

public class DiseaseTestMasterSavedEvent {

	private Long hospitalId;
	private Long screeningDiseaseTestMasterId;
	private Long clinicalDiseaseTestMasterId;
	private String triggeredBy;

	public DiseaseTestMasterSavedEvent() {
	}

	public DiseaseTestMasterSavedEvent(
			Long hospitalId,
			Long screeningDiseaseTestMasterId,
			Long clinicalDiseaseTestMasterId,
			String triggeredBy) {
		this.hospitalId = hospitalId;
		this.screeningDiseaseTestMasterId = screeningDiseaseTestMasterId;
		this.clinicalDiseaseTestMasterId = clinicalDiseaseTestMasterId;
		this.triggeredBy = triggeredBy;
	}

	public Long getHospitalId() {
		return hospitalId;
	}

	public void setHospitalId(Long hospitalId) {
		this.hospitalId = hospitalId;
	}

	public Long getScreeningDiseaseTestMasterId() {
		return screeningDiseaseTestMasterId;
	}

	public void setScreeningDiseaseTestMasterId(Long screeningDiseaseTestMasterId) {
		this.screeningDiseaseTestMasterId = screeningDiseaseTestMasterId;
	}

	public Long getClinicalDiseaseTestMasterId() {
		return clinicalDiseaseTestMasterId;
	}

	public void setClinicalDiseaseTestMasterId(Long clinicalDiseaseTestMasterId) {
		this.clinicalDiseaseTestMasterId = clinicalDiseaseTestMasterId;
	}

	public String getTriggeredBy() {
		return triggeredBy;
	}

	public void setTriggeredBy(String triggeredBy) {
		this.triggeredBy = triggeredBy;
	}
}
