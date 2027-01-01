package com.curable.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import org.springframework.data.querydsl.QuerydslPredicateExecutor;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.curable.domain.CampDisease;
import com.curable.service.dto.DiseaseMasterDTO;

@Repository
public interface CampDiseasesRepository extends JpaRepository<CampDisease, Long>, QuerydslPredicateExecutor<CampDisease> {

	List<CampDisease> findByCamp_IdAndIsRecordDeletedFalse(Long campId);
	List<CampDisease> findByDiseaseTestMaster_IdAndIsRecordDeletedFalse(Long diseaseTestMasterId);

	@Query("SELECT new com.curable.service.dto.DiseaseMasterDTO(MIN(dm.id), dm.name) " +
			"FROM CampDisease cd " +
			"LEFT JOIN cd.camp c " +
			"LEFT JOIN c.hospital h " +
			"LEFT JOIN cd.diseaseTestMaster dtm " +
			"LEFT JOIN dtm.diseaseMaster dm " +
			"WHERE h.id = :hospitalId " +
			"AND cd.isRecordDeleted = false " +
			"AND c.isRecordDeleted = false " +
			"AND dtm.isRecordDeleted = false " +
			"AND dm IS NOT NULL " +
			"AND dm.isRecordDeleted = false " +
			"GROUP BY dm.name " +
			"ORDER BY dm.name")
	List<DiseaseMasterDTO> findSpecialistsByHospitalId(@Param("hospitalId") Long hospitalId);
}
