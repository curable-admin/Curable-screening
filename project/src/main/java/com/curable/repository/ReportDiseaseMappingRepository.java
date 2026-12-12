package com.curable.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.curable.domain.report.ReportDiseaseMapping;

public interface ReportDiseaseMappingRepository extends JpaRepository<ReportDiseaseMapping, Long> {

    interface MaxMappingOrderProjection {
        Integer getMaxSectionOrder();
        Integer getMaxBaseOrder();
    }

    @Query("select m from ReportDiseaseMapping m left join m.diseaseTestMaster dtm "
            + "where m.reportId = :reportId and dtm.id = :diseaseTestMasterId and m.active = true")
    Optional<ReportDiseaseMapping> findByReportIdAndDiseaseTestMasterIdAndActiveTrue(
            @Param("reportId") Long reportId,
            @Param("diseaseTestMasterId") Long diseaseTestMasterId);

    List<ReportDiseaseMapping> findByReportIdAndActiveTrueOrderBySectionOrderAsc(Long reportId);

    @Query("select coalesce(max(m.sectionOrder), 0) as maxSectionOrder, coalesce(max(m.baseOrder), 0) as maxBaseOrder "
            + "from ReportDiseaseMapping m where m.reportId = :reportId and m.active = true")
    MaxMappingOrderProjection findMaxOrdersByReportId(@Param("reportId") Long reportId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update ReportDiseaseMapping rdm set rdm.active = :newStatus "
            + "where rdm.diseaseTestMaster.id in :diseaseTestMasterIds and rdm.active = :currentStatus")
    int updateActiveStatusByDiseaseTestMasterIds(
            @Param("diseaseTestMasterIds") List<Long> diseaseTestMasterIds,
            @Param("currentStatus") boolean currentStatus,
            @Param("newStatus") boolean newStatus);
}
