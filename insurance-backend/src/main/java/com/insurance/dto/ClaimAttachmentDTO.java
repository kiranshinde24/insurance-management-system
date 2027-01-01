package com.insurance.dto;

import lombok.*;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class ClaimAttachmentDTO {
    private Integer id;
    private String fileName;
    private String contentType;
    private long fileSize;
}
