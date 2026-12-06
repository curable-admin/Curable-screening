package com.curable.service.dto.custom;

import java.io.Serializable;
import java.util.List;

public class DiseaseTypeWithSubTypesDTO implements Serializable {

    private static final long serialVersionUID = 1L;

    private String diseaseType;
    private Boolean isRecordDeleted;
    private Long id;
    private List<SubDiseaseTypeDTO> subDiseaseTypes;

    public DiseaseTypeWithSubTypesDTO() {
    }

    public DiseaseTypeWithSubTypesDTO(String diseaseType, List<SubDiseaseTypeDTO> subDiseaseTypes) {
        this.diseaseType = diseaseType;
        this.subDiseaseTypes = subDiseaseTypes;
    }

    public DiseaseTypeWithSubTypesDTO(Long id, String diseaseType, Boolean isRecordDeleted,
            List<SubDiseaseTypeDTO> subDiseaseTypes) {
        this.id = id;
        this.diseaseType = diseaseType;
        this.isRecordDeleted = isRecordDeleted;
        this.subDiseaseTypes = subDiseaseTypes;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Boolean getIsRecordDeleted() {
        return isRecordDeleted;
    }

    public void setIsRecordDeleted(Boolean isRecordDeleted) {
        this.isRecordDeleted = isRecordDeleted;
    }

    public String getDiseaseType() {
        return diseaseType;
    }

    public void setDiseaseType(String diseaseType) {
        this.diseaseType = diseaseType;
    }

    public List<SubDiseaseTypeDTO> getSubDiseaseTypes() {
        return subDiseaseTypes;
    }

    public void setSubDiseaseTypes(List<SubDiseaseTypeDTO> subDiseaseTypes) {
        this.subDiseaseTypes = subDiseaseTypes;
    }

    public static class SubDiseaseTypeDTO implements Serializable {
        private static final long serialVersionUID = 1L;

        private Long id;
        private String description;
        private Boolean isRecordDeleted;

        public SubDiseaseTypeDTO() {
        }

        public SubDiseaseTypeDTO(Long id, String description) {
            this.id = id;
            this.description = description;
        }

        public SubDiseaseTypeDTO(Long id, String description, Boolean isRecordDeleted) {
            this.id = id;
            this.description = description;
            this.isRecordDeleted = isRecordDeleted;
        }

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public Boolean getIsRecordDeleted() {
            return isRecordDeleted;
        }

        public void setIsRecordDeleted(Boolean isRecordDeleted) {
            this.isRecordDeleted = isRecordDeleted;
        }

    }

}