package com.curable.domain.report;

import javax.persistence.*;

import com.curable.domain.DiseaseTestMaster;

@Entity
@Table(
        name = "report_disease_mapping",
        indexes = {
                @Index(name = "idx_rdm_report_dtm_active", columnList = "reportId, diseaseTestMasterId, isActive"),
                @Index(name = "idx_rdm_report_active_order", columnList = "reportId, isActive, sectionOrder"),
                @Index(name = "idx_rdm_dtm", columnList = "diseaseTestMasterId")
        })
public class ReportDiseaseMapping {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "reportId", nullable = false)
    private Long reportId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "diseaseTestMasterId", nullable = false)
    private DiseaseTestMaster diseaseTestMaster;

    @Column(name = "sectionName", nullable = false, length = 100)
    private String sectionName;

    @Column(name = "sectionOrder", nullable = false)
    private Integer sectionOrder;

    @Column(name = "baseOrder", nullable = false)
    private Integer baseOrder;

    @Column(name = "lastSyncedConfigHash", length = 64)
    private String lastSyncedConfigHash;

    @Column(name = "isActive", nullable = false)
    private Boolean active = Boolean.TRUE;

    public Long getId() { return id; }
    public Long getReportId() { return reportId; }
    public DiseaseTestMaster getDiseaseTestMaster() { return diseaseTestMaster; }
    public String getSectionName() { return sectionName; }
    public Integer getSectionOrder() { return sectionOrder; }
    public Integer getBaseOrder() { return baseOrder; }
    public String getLastSyncedConfigHash() { return lastSyncedConfigHash; }
    public Boolean getActive() { return active; }
    public void setId(Long id) { this.id = id; }
    public void setReportId(Long reportId) { this.reportId = reportId; }
    public void setDiseaseTestMaster(DiseaseTestMaster diseaseTestMaster) { this.diseaseTestMaster = diseaseTestMaster; }
    public void setSectionName(String sectionName) { this.sectionName = sectionName; }
    public void setSectionOrder(Integer sectionOrder) { this.sectionOrder = sectionOrder; }
    public void setBaseOrder(Integer baseOrder) { this.baseOrder = baseOrder; }
    public void setLastSyncedConfigHash(String lastSyncedConfigHash) { this.lastSyncedConfigHash = lastSyncedConfigHash; }
    public void setActive(Boolean active) { this.active = active; }
}
