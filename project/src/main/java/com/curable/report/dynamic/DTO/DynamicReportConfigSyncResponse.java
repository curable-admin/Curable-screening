package com.curable.report.dynamic.DTO;

import java.util.ArrayList;
import java.util.List;

public class DynamicReportConfigSyncResponse {

	private List<SyncItemResult> results = new ArrayList<SyncItemResult>();

	public List<SyncItemResult> getResults() {
		return results;
	}

	public void setResults(List<SyncItemResult> results) {
		this.results = results;
	}

	public void addResult(SyncItemResult result) {
		this.results.add(result);
	}

	public static class SyncItemResult {

		private Long diseaseTestMasterId;
		private String reportCode;
		private String status;
		private Long configVersionId;
		private Integer versionNumber;
		private String message;

		public SyncItemResult() {
		}

		public SyncItemResult(
				Long diseaseTestMasterId,
				String reportCode,
				String status,
				Long configVersionId,
				Integer versionNumber,
				String message) {
			this.diseaseTestMasterId = diseaseTestMasterId;
			this.reportCode = reportCode;
			this.status = status;
			this.configVersionId = configVersionId;
			this.versionNumber = versionNumber;
			this.message = message;
		}

		public Long getDiseaseTestMasterId() {
			return diseaseTestMasterId;
		}

		public void setDiseaseTestMasterId(Long diseaseTestMasterId) {
			this.diseaseTestMasterId = diseaseTestMasterId;
		}

		public String getReportCode() {
			return reportCode;
		}

		public void setReportCode(String reportCode) {
			this.reportCode = reportCode;
		}

		public String getStatus() {
			return status;
		}

		public void setStatus(String status) {
			this.status = status;
		}

		public Long getConfigVersionId() {
			return configVersionId;
		}

		public void setConfigVersionId(Long configVersionId) {
			this.configVersionId = configVersionId;
		}

		public Integer getVersionNumber() {
			return versionNumber;
		}

		public void setVersionNumber(Integer versionNumber) {
			this.versionNumber = versionNumber;
		}

		public String getMessage() {
			return message;
		}

		public void setMessage(String message) {
			this.message = message;
		}
	}
}
