package com.insurance.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "Claim_Status_History")
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ClaimStatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "Claim_ID", nullable = false)
    private Integer claimId;

    @Column(name = "Status", nullable = false, length = 20)
    private String status;

    @Column(name = "Changed_By", nullable = false, length = 100)
    private String changedBy;

    @Column(name = "Changed_At", nullable = false)
    private LocalDateTime changedAt;

    @Column(name = "Reason", length = 500)
    private String reason;
}