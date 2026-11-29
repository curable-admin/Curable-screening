package com.curable.service.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.curable.domain.CandidateCampMapping;
import com.curable.service.dto.CandidateCampMappingDTO;

@Mapper(componentModel = "spring", uses = {CandidateMapper.class, CampMapper.class})
public interface CandidateCampMappingMapper extends EntityMapper<CandidateCampMappingDTO, CandidateCampMapping> {

	@Mapping(source = "candidate.id", target = "candidateId")
	@Mapping(source = "camp.id", target = "campId")
	CandidateCampMappingDTO toDto(CandidateCampMapping candidateCampMapping);

	@Mapping(source = "candidateId", target = "candidate")
	@Mapping(source = "campId", target = "camp")
	CandidateCampMapping toEntity(CandidateCampMappingDTO candidateCampMappingDTO);

	default CandidateCampMapping fromId(Long id) {
		if (id == null) {
			return null;
		}
		CandidateCampMapping candidateCampMapping = new CandidateCampMapping();
		candidateCampMapping.setId(id);
		return candidateCampMapping;
	}
}