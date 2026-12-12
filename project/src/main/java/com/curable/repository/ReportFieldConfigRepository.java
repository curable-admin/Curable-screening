package com.curable.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.curable.domain.report.ReportFieldConfig;

public interface ReportFieldConfigRepository extends JpaRepository<ReportFieldConfig, Long> {

    interface FieldKeySectionProjection {
        String getFieldKey();
        String getSectionName();
    }

    List<ReportFieldConfig> findByConfigVersionIdAndActiveTrueAndVisibleTrueOrderByDisplayOrderAscIdAsc(Long configVersionId);

    List<ReportFieldConfig> findByConfigVersionIdAndActiveTrueOrderByDisplayOrderAscIdAsc(Long configVersionId);

    List<ReportFieldConfig> findByConfigVersionIdOrderByDisplayOrderAscIdAsc(Long configVersionId);

    @Query("select rfc from ReportFieldConfig rfc left join rfc.diseaseTestMaster dtm "
            + "where rfc.configVersionId = :configVersionId and dtm.id = :diseaseTestMasterId "
            + "order by rfc.displayOrder asc, rfc.id asc")
    List<ReportFieldConfig> findByConfigVersionIdAndDiseaseTestMasterIdOrderByDisplayOrderAscIdAsc(
            @Param("configVersionId") Long configVersionId,
            @Param("diseaseTestMasterId") Long diseaseTestMasterId);

    boolean existsByConfigVersionIdAndDiseaseTestMaster_IdAndActiveTrue(
            Long configVersionId,
            Long diseaseTestMasterId);

    @Query("select rfc.fieldKey as fieldKey, rfc.sectionName as sectionName "
            + "from ReportFieldConfig rfc left join rfc.diseaseTestMaster dtm "
            + "where rfc.configVersionId = :configVersionId "
            + "and (dtm is null or dtm.id <> :diseaseTestMasterId)")
    List<FieldKeySectionProjection> findOtherFieldKeysByConfigVersionId(
            @Param("configVersionId") Long configVersionId,
            @Param("diseaseTestMasterId") Long diseaseTestMasterId);

    @Modifying(flushAutomatically = true)
    @Query("delete from ReportFieldConfig rfc where rfc.id in :ids")
    int deleteByIdInBulk(@Param("ids") List<Long> ids);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update ReportFieldConfig rfc set rfc.active = :newStatus "
            + "where rfc.diseaseTestMaster.id in :diseaseTestMasterIds and rfc.active = :currentStatus")
    int updateActiveStatusByDiseaseTestMasterIds(
            @Param("diseaseTestMasterIds") List<Long> diseaseTestMasterIds,
            @Param("currentStatus") boolean currentStatus,
            @Param("newStatus") boolean newStatus);

    List<ReportFieldConfig> findByIdInAndActiveTrue(List<Long> ids);
}
