package com.curable.repository;

import java.util.List;
import java.util.Optional;

import javax.transaction.Transactional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.querydsl.QuerydslPredicateExecutor;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.curable.domain.DiseaseTestMaster;
import com.curable.domain.enums.Gender;
import com.curable.service.dto.DiseaseTestMasterDTO;
import com.curable.service.dto.custom.DiseaseTestMasterProjectionDTO;

@Repository
public interface DiseaseTestMasterRepository
		extends JpaRepository<DiseaseTestMaster, Long>, QuerydslPredicateExecutor<DiseaseTestMaster> {

	@Query("select id from DiseaseTestMaster where gender=:gender and name in :stage and hospital.id=:hospitalId")
	List<Long> getDiseaseTestMasterIdByGender(Gender gender, List<String> stage, Long hospitalId);

	DiseaseTestMaster findByNameAndGenderAndHospital_idAndIsRecordDeletedFalse(String stage, Gender gender,
			Long hospitalId);

	@Query("select dtm from DiseaseTestMaster dtm left join fetch dtm.hospital h left join fetch dtm.diseaseMaster dm where dtm.id = :id")
	Optional<DiseaseTestMaster> findByIdWithDetails(@Param("id") Long id);

	DiseaseTestMaster findByIdAndIsRecordDeletedFalse(Long id);

	List<DiseaseTestMaster> findByDiseaseTestIdAndIsRecordDeletedFalse(Long diseaseTestId);

	List<DiseaseTestMaster> findByDiseaseMaster_IdAndIsRecordDeletedFalse(Long diseaseMasterId);

	@Query("select max(id) from DiseaseTestMaster where stage=:stage and name=:name and hospital.id=:hospitalId")
	Long getDiseaseTestMasterBasedOnScreening(String stage, String name, Long hospitalId);

	@Query("select id from DiseaseTestMaster where name =:stage and hospital.id=:hospitalId")
	List<Long> getDefaultTestByHospital(Long hospitalId, String stage);

	DiseaseTestMaster findByNameAndGender(String stage, Gender gender);

	@Query("select id from DiseaseTestMaster where gender=:gender and name in :stage")
	List<Long> getDiseaseTestMasterIdByGender(Gender gender, List<String> stage);

	@Query("select new com.curable.service.dto.DiseaseTestMasterDTO(id,defalutTest,condition) from DiseaseTestMaster where  name =:stage and hospital.id=:hospitalId and (gender=:gender or gender is null)")
	List<DiseaseTestMasterDTO> getTestByHospital(Gender gender, String stage, Long hospitalId);

	DiseaseTestMaster findByStageAndHospital_idAndIsRecordDeletedFalse(String stage, Long hospitalId);

	@Query("select new com.curable.service.dto.custom.DiseaseTestMasterProjectionDTO(dtm.id, dtm.description, dm.id, dm.name) from DiseaseTestMaster dtm left join dtm.diseaseMaster dm where dtm.hospital.id = :hospitalId and dtm.name='SCREENING' and  dtm.isRecordDeleted = false and dm is not null")
	List<DiseaseTestMasterProjectionDTO> findProjectionByHospitalId(Long hospitalId);

	@Query("SELECT new com.curable.service.dto.custom.DiseaseTestMasterProjectionDTO(" +
			"dtm.id, dtm.description, dm.id, dm.name, dm.isRecordDeleted,dtm.isRecordDeleted) " +
			"FROM DiseaseTestMaster dtm " +
			"LEFT JOIN dtm.diseaseMaster dm " +
			"WHERE dtm.hospital.id = :hospitalId " +
			"AND dtm.name in ('SCREENING','ELIGIBILE') " +
			"AND dm IS NOT NULL " +
			"ORDER BY dm.id, dtm.id")
	List<DiseaseTestMasterProjectionDTO> findAllProjectionByHospitalId(
			@Param("hospitalId") Long hospitalId);

	@Query("select dtm.id from DiseaseTestMaster dtm left join dtm.diseaseMaster dm where dm.id = :diseaseMasterId")
	List<Long> findIdsByDiseaseMasterId(@Param("diseaseMasterId") Long diseaseMasterId);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Transactional
	@Query("UPDATE DiseaseTestMaster dtm " +
			"SET dtm.isRecordDeleted = :newStatus " +
			"WHERE dtm.id = :diseaseTestMasterId " +
			"AND dtm.isRecordDeleted = :currentStatus")
	int updateRecordStatusByDiseaseTestMasterId(
			@Param("diseaseTestMasterId") Long diseaseTestMasterId,
			@Param("currentStatus") boolean currentStatus,
			@Param("newStatus") boolean newStatus);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("UPDATE DiseaseTestMaster dtm " +
			"SET dtm.isRecordDeleted = :newStatus " +
			"WHERE dtm.diseaseMaster.id = :diseaseMasterId " +
			"AND dtm.isRecordDeleted = :currentStatus")
	int updateRecordStatusByDiseaseMasterId(
			@Param("diseaseMasterId") Long diseaseMasterId,
			@Param("currentStatus") boolean currentStatus,
			@Param("newStatus") boolean newStatus);

}
