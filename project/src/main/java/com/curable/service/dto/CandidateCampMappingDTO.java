package com.curable.service.dto;

import java.io.Serializable;

public class CandidateCampMappingDTO implements Serializable {

	private static final long serialVersionUID = 1L;

	private Long id;
	private Long candidateId;
	private Long campId;

	public CandidateCampMappingDTO() {
	}

	public CandidateCampMappingDTO(Long id, Long candidateId, Long campId) {
		this.id = id;
		this.candidateId = candidateId;
		this.campId = campId;
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public Long getCandidateId() {
		return candidateId;
	}

	public void setCandidateId(Long candidateId) {
		this.candidateId = candidateId;
	}

	public Long getCampId() {
		return campId;
	}

	public void setCampId(Long campId) {
		this.campId = campId;
	}

	@Override
	public String toString() {
		return "CandidateCampMappingDTO [id=" + id + ", candidateId=" + candidateId + ", campId=" + campId + "]";
	}
}