package com.insurance.repository;

import com.insurance.model.ClaimStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ClaimStatusHistoryRepository extends JpaRepository<ClaimStatusHistory, Integer> {
    List<ClaimStatusHistory> findByClaimIdOrderByIdAsc(Integer claimId);
}
