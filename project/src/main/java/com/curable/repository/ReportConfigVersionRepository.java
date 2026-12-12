package com.curable.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.curable.domain.report.ReportConfigVersion;

public interface ReportConfigVersionRepository extends JpaRepository<ReportConfigVersion, Long> {
    Optional<ReportConfigVersion> findFirstByReportIdAndStatusOrderByVersionNumberDesc(Long reportId, String status);
    Optional<ReportConfigVersion> findFirstByReportIdOrderByVersionNumberDesc(Long reportId);

    @Query("select v.id from ReportConfigVersion v, ReportMaster m "
            + "where v.reportId = m.id and m.hospitalId = :hospitalId "
            + "and m.reportCode = :reportCode and m.active = true and v.status = :status "
            + "order by v.versionNumber desc")
    List<Long> findLatestVersionIdsByHospitalAndCodeAndStatus(
            @Param("hospitalId") Long hospitalId,
            @Param("reportCode") String reportCode,
            @Param("status") String status,
            Pageable pageable);
}
