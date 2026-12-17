package com.curable.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.querydsl.QuerydslPredicateExecutor;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.curable.domain.DiseaseMaster;

@Repository
public interface DiseaseMasterRepository
        extends JpaRepository<DiseaseMaster, Long>, QuerydslPredicateExecutor<DiseaseMaster> {
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE DiseaseMaster dtm " +
            "SET dtm.isRecordDeleted = :newStatus " +
            "WHERE dtm.id = :diseaseMasterId " +
            "AND dtm.isRecordDeleted = :currentStatus")
    int updateRecordStatusByDiseaseMasterId(
            @Param("diseaseMasterId") Long diseaseMasterId,
            @Param("currentStatus") boolean currentStatus,
            @Param("newStatus") boolean newStatus);

    List<DiseaseMaster> findByIsRecordDeletedFalse();

    Optional<DiseaseMaster> findByDescriptionIgnoreCase(String diseaseDescription);
}
