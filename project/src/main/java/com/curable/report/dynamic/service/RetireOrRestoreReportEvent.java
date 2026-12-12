package com.curable.report.dynamic.service;

public class RetireOrRestoreReportEvent {

	private final Long diseaseTestMasterId;
	private final Long diseaseMasterId;
	private final boolean retire;

	public RetireOrRestoreReportEvent(Long diseaseTestMasterId, Long diseaseMasterId, boolean retire) {
		this.diseaseTestMasterId = diseaseTestMasterId;
		this.diseaseMasterId = diseaseMasterId;
		this.retire = retire;
	}

	public Long getDiseaseTestMasterId() {
		return diseaseTestMasterId;
	}

	public Long getDiseaseMasterId() {
		return diseaseMasterId;
	}

	public boolean isRetire() {
		return retire;
	}
}
