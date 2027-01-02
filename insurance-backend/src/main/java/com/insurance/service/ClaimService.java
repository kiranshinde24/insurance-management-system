package com.insurance.service;

import com.insurance.dto.ClaimDTO;
import com.insurance.dto.ClaimAttachmentDTO;
import com.insurance.exception.BadRequestException;
import com.insurance.exception.ConflictException;
import com.insurance.exception.ForbiddenException;
import com.insurance.exception.ResourceNotFoundException;
import com.insurance.model.*;
import com.insurance.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
public class ClaimService {

    private final ClaimRepository repo;
    private final PolicyRepository policyRepo;
    private final CustomerRepository customerRepo;
    private final PolicyTypeRepository typeRepo;
    private final ClaimStatusHistoryRepository historyRepo;
    private final ClaimAttachmentRepository attachmentRepo;

    @Autowired
    public ClaimService(ClaimRepository repo,
                        PolicyRepository policyRepo,
                        CustomerRepository customerRepo,
                        PolicyTypeRepository typeRepo,
                        ClaimStatusHistoryRepository historyRepo,
                        ClaimAttachmentRepository attachmentRepo) {
        this.repo = repo;
        this.policyRepo = policyRepo;
        this.customerRepo = customerRepo;
        this.typeRepo = typeRepo;
        this.historyRepo = historyRepo;
        this.attachmentRepo = attachmentRepo;
    }

    /** Backward-compatible constructor for callers that do not use attachments. */
    @Deprecated
    public ClaimService(ClaimRepository repo,
                        PolicyRepository policyRepo,
                        CustomerRepository customerRepo,
                        PolicyTypeRepository typeRepo,
                        ClaimStatusHistoryRepository historyRepo) {
        this(repo, policyRepo, customerRepo, typeRepo, historyRepo, null);
    }

    public List<ClaimDTO> getAll() {
        return repo.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    public List<ClaimDTO> getByStatus(String status) {
        return repo.findByStatus(status).stream().map(this::toDTO).collect(Collectors.toList());
    }

    public List<ClaimDTO> getByCustomerId(Integer custId) {
        List<Integer> policyIds = policyRepo.findByCustId(custId).stream()
                .map(Policy::getId).collect(Collectors.toList());
        if (policyIds.isEmpty()) return List.of();
        return repo.findByPolIdIn(policyIds).stream().map(this::toDTO).collect(Collectors.toList());
    }

    public ClaimDTO getById(Integer id) {
        return toDTO(findById(id));
    }

    public List<ClaimStatusHistory> getHistory(Integer claimId) {
        findById(claimId);
        return historyRepo.findByClaimIdOrderByIdAsc(claimId);
    }

    /** Returns status history only if the claim belongs to the logged-in customer. */
    public List<ClaimStatusHistory> getHistoryForCustomer(Integer claimId, Integer custId) {
        Claim claim = findById(claimId);
        Policy policy = policyRepo.findById(claim.getPolId())
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found"));
        if (!policy.getCustId().equals(custId)) {
            throw new ForbiddenException("You can only view history for your own claim");
        }
        return historyRepo.findByClaimIdOrderByIdAsc(claimId);
    }

    /** Customer raises a new claim on their own policy. */
    @Transactional
    public ClaimDTO create(ClaimDTO dto, Integer custId, MultipartFile[] documents) {
        if (dto.getPolId() == null) throw new BadRequestException("Policy is required");
        if (dto.getAmount() == null) throw new BadRequestException("Claim amount is required");
        if (dto.getDate() == null) throw new BadRequestException("Claim date is required");
        if (dto.getDescription() == null || dto.getDescription().isBlank())
            throw new BadRequestException("Description is required");

        Policy policy = policyRepo.findById(dto.getPolId())
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found"));

        if (!policy.getCustId().equals(custId))
            throw new ForbiddenException("You can only claim on your own policy");

        LocalDate claimDate = LocalDate.parse(dto.getDate());
        if (claimDate.isBefore(policy.getStart()) || claimDate.isAfter(policy.getEnd()))
            throw new BadRequestException("Claim date is outside the policy period");

        Claim claim = Claim.builder()
                .date(claimDate)
                .amount(dto.getAmount())
                .status("Pending")
                .description(dto.getDescription())
                .polId(dto.getPolId())
                .build();

        Claim saved = repo.save(claim);
        saveDocuments(saved.getId(), documents);
        record(saved, "customer:" + custId);
        log.info("Claim created: id={}, polId={}, amount={}", saved.getId(), saved.getPolId(), saved.getAmount());
        return toDTO(saved);
    }

    /** Backward-compatible overload for claim creation without documents. */
    @Deprecated
    public ClaimDTO create(ClaimDTO dto, Integer custId) {
        return create(dto, custId, null);
    }

    private void saveDocuments(Integer claimId, MultipartFile[] documents) {
        if (documents == null || documents.length == 0) return;
        if (documents.length > 5) throw new BadRequestException("You can upload at most 5 documents");
        for (MultipartFile file : documents) {
            if (file == null || file.isEmpty()) throw new BadRequestException("Uploaded documents cannot be empty");
            if (file.getSize() > 10 * 1024 * 1024) throw new BadRequestException("Each document must be 10 MB or smaller");
            String type = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
            if (!type.equals("image/jpeg") && !type.equals("image/png") && !type.equals("application/pdf"))
                throw new BadRequestException("Only JPG, PNG, and PDF documents are allowed");
            try {
                attachmentRepo.save(ClaimAttachment.builder()
                        .claimId(claimId)
                        .fileName(file.getOriginalFilename() == null ? "document" : file.getOriginalFilename())
                        .contentType(type)
                        .fileSize(file.getSize())
                        .fileData(file.getBytes())
                        .build());
            } catch (java.io.IOException e) {
                throw new BadRequestException("Could not read an uploaded document");
            }
        }
    }

    public ClaimAttachment getAttachmentForAdmin(Integer claimId, Integer attachmentId) {
        findById(claimId);
        return attachmentRepo.findByIdAndClaimId(attachmentId, claimId)
                .orElseThrow(() -> new ResourceNotFoundException("Claim document not found"));
    }

    public ClaimAttachment getAttachmentForCustomer(Integer claimId, Integer attachmentId, Integer custId) {
        getHistoryForCustomer(claimId, custId);
        return attachmentRepo.findByIdAndClaimId(attachmentId, claimId)
                .orElseThrow(() -> new ResourceNotFoundException("Claim document not found"));
    }

    /** Admin starts reviewing a pending claim */
    @Transactional
    public ClaimDTO startReview(Integer id, Long expectedVersion) {
        Claim claim = findById(id);
        requireVersion(claim, expectedVersion);
        requireStatus(claim, "Pending");
        claim.setStatus("Under review");
        Claim saved = repo.save(claim);
        record(saved, "admin");
        return toDTO(saved);
    }

    @Transactional
    public ClaimDTO approve(Integer id, BigDecimal approvedAmount, String reason, Long expectedVersion) {
        if (approvedAmount == null || approvedAmount.compareTo(BigDecimal.ZERO) <= 0)
            throw new BadRequestException("Valid approved amount is required");

        Claim claim = findById(id);
        requireVersion(claim, expectedVersion);
        requireStatus(claim, "Under review");
        if (approvedAmount.compareTo(claim.getAmount()) > 0)
            throw new BadRequestException("Approved amount cannot exceed the claimed amount");
        boolean reduced = approvedAmount.compareTo(claim.getAmount()) < 0;
        String cleanReason = reason == null ? null : reason.trim();
        if (reduced && (cleanReason == null || cleanReason.isEmpty()))
            throw new BadRequestException("A reason is required when approving less than the requested amount");
        if (cleanReason != null && cleanReason.length() > 500)
            throw new BadRequestException("Approval reason must be at most 500 characters");

        claim.setApprovedAmount(approvedAmount);
        claim.setStatus("Approved");
        Claim saved = repo.save(claim);
        record(saved, "admin", cleanReason);
        log.info("Claim approved: id={}, approvedAmount={}", saved.getId(), approvedAmount);
        return toDTO(saved);
    }

    /** Backward-compatible overload for approvals without a reason. */
    @Deprecated
    public ClaimDTO approve(Integer id, BigDecimal approvedAmount, Long expectedVersion) {
        return approve(id, approvedAmount, null, expectedVersion);
    }

    @Transactional
    public ClaimDTO reject(Integer id, String reason, Long expectedVersion) {
        if (reason == null || reason.trim().isEmpty()) {
            throw new BadRequestException("Rejection reason is required");
        }
        String cleanReason = reason.trim();
        if (cleanReason.length() > 500) {
            throw new BadRequestException("Rejection reason must be at most 500 characters");
        }

        Claim claim = findById(id);
        requireVersion(claim, expectedVersion);
        requireStatus(claim, "Under review");
        claim.setStatus("Rejected");
        Claim saved = repo.save(claim);
        record(saved, "admin", cleanReason);
        log.info("Claim rejected: id={}", saved.getId());
        return toDTO(saved);
    }

    private void record(Claim claim, String changedBy) {
        record(claim, changedBy, null);
    }

    private void record(Claim claim, String changedBy, String reason) {
        historyRepo.save(new ClaimStatusHistory(null, claim.getId(), claim.getStatus(),
                changedBy, LocalDateTime.now(), reason));
    }

    private void requireVersion(Claim claim, Long expectedVersion) {
        if (expectedVersion == null) {
            throw new BadRequestException("Claim version is required");
        }
        if (!expectedVersion.equals(claim.getVersion())) {
            throw new ConflictException("This claim was updated by another admin. Please reload and try again.");
        }
    }

    private void requireStatus(Claim claim, String expected) {
        if (!expected.equals(claim.getStatus()))
            throw new ConflictException("Claim is '" + claim.getStatus() + "', it must be '" + expected + "'");
    }

    private Claim findById(Integer id) {
        return repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Claim not found"));
    }

    private ClaimDTO toDTO(Claim c) {
        Policy policy = policyRepo.findById(c.getPolId()).orElse(null);
        String policyNumber = policy != null ? policy.getPolno() : "-";
        String customerName = policy != null ?
                customerRepo.findById(policy.getCustId()).map(Customer::getName).orElse("-") : "-";
        String typeName = policy != null && policy.getTypeId() != null ?
                typeRepo.findById(policy.getTypeId()).map(PolicyType::getName).orElse("-") : "-";

        return ClaimDTO.builder()
                .id(c.getId())
                .date(c.getDate().toString())
                .amount(c.getAmount())
                .approvedAmount(c.getApprovedAmount())
                .status(c.getStatus())
                .description(c.getDescription())
                .polId(c.getPolId())
                .policyNumber(policyNumber)
                .customerName(customerName)
                .policyType(typeName)
                .version(c.getVersion())
                .attachments(attachmentRepo == null ? List.of() : attachmentRepo.findByClaimIdOrderByIdAsc(c.getId()).stream()
                        .map(a -> ClaimAttachmentDTO.builder().id(a.getId()).fileName(a.getFileName())
                                .contentType(a.getContentType()).fileSize(a.getFileSize()).build())
                        .collect(Collectors.toList()))
                .build();
    }
}
