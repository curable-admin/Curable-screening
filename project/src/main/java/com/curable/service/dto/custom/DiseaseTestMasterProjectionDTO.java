package com.curable.service.dto.custom;

public class DiseaseTestMasterProjectionDTO {

    private Long diseaseTestMasterId;
    private String diseaseTestMasterName;
    private Long diseaseMasterId;
    private String diseaseMasterName;
    private Boolean isRecordDeleted1;
    private Boolean isRecordDeleted2;

    public DiseaseTestMasterProjectionDTO(Long diseaseTestMasterId, String diseaseTestMasterName, Long diseaseMasterId, String diseaseMasterName) {
        this.diseaseTestMasterId = diseaseTestMasterId;
        this.diseaseTestMasterName = diseaseTestMasterName;
        this.diseaseMasterId = diseaseMasterId;
        this.diseaseMasterName = diseaseMasterName;
    }

     public DiseaseTestMasterProjectionDTO(Long diseaseTestMasterId, String diseaseTestMasterName, Long diseaseMasterId, String diseaseMasterName,Boolean isRecordDeleted1,Boolean isRecordDeleted2) {
        this.diseaseTestMasterId = diseaseTestMasterId;
        this.diseaseTestMasterName = diseaseTestMasterName;
        this.diseaseMasterId = diseaseMasterId;
        this.diseaseMasterName = diseaseMasterName;
        this.isRecordDeleted1 = isRecordDeleted1;
        this.isRecordDeleted2 = isRecordDeleted2;
    }

    public Long getDiseaseTestMasterId() {
        return diseaseTestMasterId;
    }

    public void setDiseaseTestMasterId(Long diseaseTestMasterId) {
        this.diseaseTestMasterId = diseaseTestMasterId;
    }

    public String getDiseaseTestMasterName() {
        return diseaseTestMasterName;
    }

    public void setDiseaseTestMasterName(String diseaseTestMasterName) {
        this.diseaseTestMasterName = diseaseTestMasterName;
    }

    public Long getDiseaseMasterId() {
        return diseaseMasterId;
    }

    public void setDiseaseMasterId(Long diseaseMasterId) {
        this.diseaseMasterId = diseaseMasterId;
    }

    public String getDiseaseMasterName() {
        return diseaseMasterName;
    }

    public void setDiseaseMasterName(String diseaseMasterName) {
        this.diseaseMasterName = diseaseMasterName;
    }

    public Boolean getIsRecordDeleted1() {
        return isRecordDeleted1;
    }

    public void setIsRecordDeleted1(Boolean isRecordDeleted1) {
        this.isRecordDeleted1 = isRecordDeleted1;
    }

    public Boolean getIsRecordDeleted2() {
        return isRecordDeleted2;
    }

    public void setIsRecordDeleted2(Boolean isRecordDeleted2) {
        this.isRecordDeleted2 = isRecordDeleted2;
    }

   
}