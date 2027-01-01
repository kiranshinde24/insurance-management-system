package com.insurance.controller;

import com.insurance.dto.ClaimDTO;
import com.insurance.exception.BadRequestException;
import com.insurance.model.ClaimStatusHistory;
import com.insurance.model.ClaimAttachment;
import com.insurance.service.ClaimService;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class ClaimController {

    private final ClaimService service;

    public ClaimController(ClaimService service) {
        this.service = service;
    }

    // ========== ADMIN ==========

    /**
     * Pass page & size to get a paginated {@link com.insurance.dto.PageResponse}; omit them
     * to get the plain list (kept for backward compatibility with the existing frontend).
     */
    @GetMapping("/admin/claims")
    public Object adminGetAll(@RequestParam(required = false) String status,
                              @RequestParam(required = false) Integer page,
                              @RequestParam(required = false) Integer size) {
        List<ClaimDTO> list = (status != null && !status.isBlank()) ? service.getByStatus(status) : service.getAll();
        if (page != null || size != null) {
            return com.insurance.util.PaginationUtil.paginate(list, page, size);
        }
        return list;
    }

    @GetMapping("/admin/claims/{id}")
    public ClaimDTO adminGetById(@PathVariable Integer id) {
        return service.getById(id);
    }

    /** Admin approves a claim: PUT /api/admin/claims/{id}/approve  body: { "approvedAmount": 5000, "version": 1 } */
    @PutMapping("/admin/claims/{id}/approve")
    public ResponseEntity<?> approve(@PathVariable Integer id,
                                     @RequestBody Map<String, Object> body) {
        BigDecimal amount = parseAmount(body.get("approvedAmount"));
        String reason = body.get("reason") == null ? null : body.get("reason").toString();
        Long version = parseVersion(body);
        return ResponseEntity.ok(service.approve(id, amount, reason, version));
    }

    /** Admin rejects a claim: PUT /api/admin/claims/{id}/reject  body: { "reason": "...", "version": 1 } */
    @PutMapping("/admin/claims/{id}/reject")
    public ResponseEntity<?> reject(@PathVariable Integer id,
                                    @RequestBody(required = false) Map<String, Object> body) {
        String reason = body != null && body.get("reason") != null ? body.get("reason").toString() : null;
        Long version = parseVersion(body);
        return ResponseEntity.ok(service.reject(id, reason, version));
    }

    /** Admin starts reviewing a claim: PUT /api/admin/claims/{id}/review  body: { "version": 0 } */
    @PutMapping("/admin/claims/{id}/review")
    public ResponseEntity<?> startReview(@PathVariable Integer id,
                                         @RequestBody(required = false) Map<String, Object> body) {
        Long version = parseVersion(body);
        return ResponseEntity.ok(service.startReview(id, version));
    }

    private Long parseVersion(Map<String, Object> body) {
        if (body == null || body.get("version") == null) return null;
        Object raw = body.get("version");
        if (raw instanceof Number n) return n.longValue();
        try {
            return Long.parseLong(raw.toString());
        } catch (NumberFormatException e) {
            throw new BadRequestException("Invalid claim version");
        }
    }

    private BigDecimal parseAmount(Object raw) {
        if (raw == null) return null;
        if (raw instanceof BigDecimal bd) return bd;
        try {
            return new BigDecimal(raw.toString());
        } catch (NumberFormatException e) {
            throw new BadRequestException("Invalid approved amount");
        }
    }

    @GetMapping("/admin/claims/{id}/history")
    public List<ClaimStatusHistory> adminHistory(@PathVariable Integer id) {
        return service.getHistory(id);
    }

    // ========== CUSTOMER ==========

    @GetMapping("/customer/claims")
    public List<ClaimDTO> customerClaims(Authentication auth) {
        Integer custId = (Integer) auth.getCredentials();
        return service.getByCustomerId(custId);
    }

    @GetMapping("/customer/claims/{id}/history")
    public List<ClaimStatusHistory> customerHistory(@PathVariable Integer id, Authentication auth) {
        Integer custId = (Integer) auth.getCredentials();
        return service.getHistoryForCustomer(id, custId);
    }

    @PostMapping(value = "/customer/claims", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> customerCreate(@Valid @RequestPart("claim") ClaimDTO dto,
                                            @RequestPart(value = "documents", required = false) MultipartFile[] documents,
                                            Authentication auth) {
        Integer custId = (Integer) auth.getCredentials();
        return ResponseEntity.ok(service.create(dto, custId, documents));
    }

    @GetMapping("/admin/claims/{claimId}/attachments/{attachmentId}")
    public ResponseEntity<byte[]> adminAttachment(@PathVariable Integer claimId, @PathVariable Integer attachmentId) {
        return attachmentResponse(service.getAttachmentForAdmin(claimId, attachmentId));
    }

    @GetMapping("/customer/claims/{claimId}/attachments/{attachmentId}")
    public ResponseEntity<byte[]> customerAttachment(@PathVariable Integer claimId, @PathVariable Integer attachmentId,
                                                      Authentication auth) {
        Integer custId = (Integer) auth.getCredentials();
        return attachmentResponse(service.getAttachmentForCustomer(claimId, attachmentId, custId));
    }

    private ResponseEntity<byte[]> attachmentResponse(ClaimAttachment attachment) {
        MediaType mediaType;
        try { mediaType = MediaType.parseMediaType(attachment.getContentType()); }
        catch (Exception e) { mediaType = MediaType.APPLICATION_OCTET_STREAM; }
        return ResponseEntity.ok().contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + attachment.getFileName().replace("\"", "") + "\"")
                .body(attachment.getFileData());
    }

}
