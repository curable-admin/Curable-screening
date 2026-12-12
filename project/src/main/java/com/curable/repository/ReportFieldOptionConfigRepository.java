package com.curable.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.curable.domain.report.ReportFieldOptionConfig;

public interface ReportFieldOptionConfigRepository extends JpaRepository<ReportFieldOptionConfig, Long> {

    List<ReportFieldOptionConfig> findByReportFieldConfigIdInAndActiveTrueOrderByDisplayOrderAscIdAsc(List<Long> fieldIds);

    List<ReportFieldOptionConfig> findByReportFieldConfigIdIn(List<Long> fieldIds);

    @Modifying(flushAutomatically = true)
    @Query("delete from ReportFieldOptionConfig o where o.reportFieldConfigId in :fieldIds")
    int deleteByReportFieldConfigIdInBulk(@Param("fieldIds") List<Long> fieldIds);
}
