package com.insurance.service;

import com.insurance.dto.ClaimDTO;
import com.insurance.exception.ConflictException;
import com.insurance.exception.BadRequestException;
import com.insurance.exception.ResourceNotFoundException;
import com.insurance.model.*;
import com.insurance.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.insurance.exception.ForbiddenException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
public class ClaimService {

    private final ClaimRepository repo;
    private final PolicyRepository policyRepo;
    private final CustomerRepository customerRepo;
    private final AgentRepository agentRepo;
    private final PolicyTypeRepository typeRepo;

    public ClaimService(ClaimRepository repo,
                        PolicyRepository policyRepo,
                        CustomerRepository customerRepo,
                        AgentRepository agentRepo,
                        PolicyTypeRepository typeRepo) {
        this.repo = repo;
        this.policyRepo = policyRepo;
        this.customerRepo = customerRepo;
        this.agentRepo = agentRepo;
        this.typeRepo = typeRepo;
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

    public List<ClaimDTO> getByAgentId(Integer agentId) {
        List<Integer> policyIds = policyRepo.findByAgentId(agentId).stream()
                .map(Policy::getId).collect(Collectors.toList());
        if (policyIds.isEmpty()) return List.of();
        return repo.findByPolIdIn(policyIds).stream().map(this::toDTO).collect(Collectors.toList());
    }

    public ClaimDTO getById(Integer id) {
        return toDTO(findById(id));
    }


    /** Customer raises a new claim on their own policy. */
@Transactional
public ClaimDTO create(ClaimDTO dto, Integer custId) {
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
            .attachment(buildAttachment(dto))
            .build();

    Claim saved = repo.save(claim);
    log.info("Claim created: id={}, polId={}, amount={}", saved.getId(), saved.getPolId(), saved.getAmount());
    return toDTO(saved);
}

    /** Admin approves a claim */
/** Admin starts reviewing a pending claim */
@Transactional
public ClaimDTO startReview(Integer id) {
    Claim claim = findById(id);
    requireStatus(claim, "Pending");
    claim.setStatus("Under review");
    return toDTO(repo.save(claim));
}

@Transactional
public ClaimDTO approve(Integer id, BigDecimal approvedAmount) {
    if (approvedAmount == null || approvedAmount.compareTo(BigDecimal.ZERO) <= 0)
        throw new BadRequestException("Valid approved amount is required");

    Claim claim = findById(id);
    requireStatus(claim, "Under review");
    if (approvedAmount.compareTo(claim.getAmount()) > 0)
        throw new BadRequestException("Approved amount cannot exceed the claimed amount");

    claim.setApprovedAmount(approvedAmount);
    claim.setStatus("Approved");
    Claim saved = repo.save(claim);
    log.info("Claim approved: id={}, approvedAmount={}", saved.getId(), approvedAmount);
    return toDTO(saved);
}

@Transactional
public ClaimDTO reject(Integer id) {
    Claim claim = findById(id);
    requireStatus(claim, "Under review");
    claim.setStatus("Rejected");
    Claim saved = repo.save(claim);
    log.info("Claim rejected: id={}", saved.getId());
    return toDTO(saved);
}

private void requireStatus(Claim claim, String expected) {
    if (!expected.equals(claim.getStatus()))
        throw new ConflictException("Claim is '" + claim.getStatus() + "', it must be '" + expected + "'");
}
    private Claim findById(Integer id) {
        return repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Claim not found"));
    }

    private String buildAttachment(ClaimDTO dto) {
        if (dto.getAttachment() == null || dto.getAttachment().isBlank()) return null;
        // Store as "name|type|base64data"
        return dto.getAttachmentName() + "|" + dto.getAttachmentType() + "|" + dto.getAttachment();
    }

    private ClaimDTO toDTO(Claim c) {
        Policy policy = policyRepo.findById(c.getPolId()).orElse(null);
        String policyNumber = policy != null ? policy.getPolno() : "-";
        String customerName = policy != null ?
                customerRepo.findById(policy.getCustId()).map(Customer::getName).orElse("-") : "-";
        String agentName = policy != null && policy.getAgentId() != null ?
                agentRepo.findById(policy.getAgentId()).map(Agent::getName).orElse("-") : "-";
        String typeName = policy != null && policy.getTypeId() != null ?
                typeRepo.findById(policy.getTypeId()).map(PolicyType::getName).orElse("-") : "-";

        // Parse attachment: either "path:name|type|/uploads/..." (new, disk-stored)
        // or legacy "name|type|base64data" (old, stored inline)
        String attName = null, attType = null, attData = null, attUrl = null;
        String raw = c.getAttachment();
        if (raw != null && raw.startsWith("path:")) {
            String[] parts = raw.substring(5).split("\\|", 3);
            if (parts.length == 3) { attName = parts[0]; attType = parts[1]; attUrl = parts[2]; }
        } else if (raw != null && raw.contains("|")) {
            String[] parts = raw.split("\\|", 3);
            if (parts.length == 3) { attName = parts[0]; attType = parts[1]; attData = parts[2]; }
        }

        return ClaimDTO.builder()
                .id(c.getId())
                .date(c.getDate().toString())
                .amount(c.getAmount())
                .approvedAmount(c.getApprovedAmount())
                .status(c.getStatus())
                .description(c.getDescription())
                .attachment(attData)
                .attachmentName(attName)
                .attachmentType(attType)
                .attachmentUrl(attUrl)
                .polId(c.getPolId())
                .policyNumber(policyNumber)
                .customerName(customerName)
                .agentName(agentName)
                .policyType(typeName)
                .build();
    }
}
