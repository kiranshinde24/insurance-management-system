package com.insurance.repository;

import com.insurance.model.ClaimAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ClaimAttachmentRepository extends JpaRepository<ClaimAttachment, Integer> {
    List<ClaimAttachment> findByClaimIdOrderByIdAsc(Integer claimId);
    Optional<ClaimAttachment> findByIdAndClaimId(Integer id, Integer claimId);
}
