package com.curable.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.curable.domain.CandidateCampMapping;

@Repository
public interface CandidateCampMappingRepository extends JpaRepository<CandidateCampMapping, Long> {

}