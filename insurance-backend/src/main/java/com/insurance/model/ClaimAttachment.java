package com.insurance.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "Claim_Attachment")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ClaimAttachment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "Claim_ID", nullable = false)
    private Integer claimId;

    @Column(name = "File_Name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "Content_Type", nullable = false, length = 100)
    private String contentType;

    @Column(name = "File_Size", nullable = false)
    private long fileSize;

    @Lob @Basic(fetch = FetchType.LAZY)
    @Column(name = "File_Data", nullable = false, columnDefinition = "LONGBLOB")
    private byte[] fileData;
}
