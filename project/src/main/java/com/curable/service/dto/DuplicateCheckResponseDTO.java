package com.curable.service.dto;

import java.util.List;

public class DuplicateCheckResponseDTO {

	private boolean duplicate;
	private List<CandidateDTO> candidateList;

	public DuplicateCheckResponseDTO() {
	}

	public DuplicateCheckResponseDTO(boolean duplicate, List<CandidateDTO> candidateList) {
		this.duplicate = duplicate;
		this.candidateList = candidateList;
	}

	public boolean isDuplicate() {
		return duplicate;
	}

	public void setDuplicate(boolean duplicate) {
		this.duplicate = duplicate;
	}

	public List<CandidateDTO> getCandidateList() {
		return candidateList;
	}

	public void setCandidateList(List<CandidateDTO> candidateList) {
		this.candidateList = candidateList;
	}
}
