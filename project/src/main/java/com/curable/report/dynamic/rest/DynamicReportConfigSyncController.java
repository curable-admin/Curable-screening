package com.curable.report.dynamic.rest;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.curable.report.dynamic.DTO.DynamicReportConfigSyncResponse;
import com.curable.report.dynamic.service.DiseaseTestMasterSavedEvent;
import com.curable.report.dynamic.service.DynamicReportConfigSyncService;

@RestController
@RequestMapping("/api/dynamic-reports/config-sync")
public class DynamicReportConfigSyncController {

	private final DynamicReportConfigSyncService syncService;

	public DynamicReportConfigSyncController(DynamicReportConfigSyncService syncService) {
		this.syncService = syncService;
	}

	/**
	 * Synchronous retry endpoint to retrigger dynamic report config sync
	 * using the same {@link DiseaseTestMasterSavedEvent} payload.
	 */
	@PostMapping
	public ResponseEntity<DynamicReportConfigSyncResponse> retrySync(
			@RequestBody DiseaseTestMasterSavedEvent request) {
		return ResponseEntity.ok(syncService.syncNow(request));
	}
}
