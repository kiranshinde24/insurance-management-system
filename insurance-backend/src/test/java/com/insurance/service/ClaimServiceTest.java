package com.insurance.service;

import com.insurance.dto.ClaimDTO;
import com.insurance.exception.BadRequestException;
import com.insurance.exception.ConflictException;
import com.insurance.exception.ForbiddenException;
import com.insurance.exception.ResourceNotFoundException;
import com.insurance.model.Claim;
import com.insurance.model.ClaimStatusHistory;
import com.insurance.model.Customer;
import com.insurance.model.Policy;
import com.insurance.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ClaimServiceTest {

    @Mock private ClaimRepository repo;
    @Mock private PolicyRepository policyRepo;
    @Mock private CustomerRepository customerRepo;
    @Mock private PolicyTypeRepository typeRepo;
    @Mock private ClaimStatusHistoryRepository historyRepo;
    @Mock private com.insurance.repository.ClaimAttachmentRepository attachmentRepo;

    private ClaimService service;

    @BeforeEach
    void setUp() {
        service = new ClaimService(repo, policyRepo, customerRepo, typeRepo, historyRepo, attachmentRepo);
    }

    private Policy samplePolicy() {
        return Policy.builder().id(1).polno("POL-001").custId(5).typeId(null)
                .start(LocalDate.now()).end(LocalDate.now().plusYears(1))
                .premium(new BigDecimal("100.00")).status("Active").build();
    }

    @Test
    @DisplayName("create rejects a claim without a policy id")
    void create_missingPolicyId_throwsBadRequest() {
        ClaimDTO dto = ClaimDTO.builder()
                .amount(new BigDecimal("500")).date(LocalDate.now().toString()).description("Broken arm")
                .build();

        assertThatThrownBy(() -> service.create(dto, 5, null))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Policy is required");
    }

    @Test
    @DisplayName("create rejects a claim without an amount")
    void create_missingAmount_throwsBadRequest() {
        ClaimDTO dto = ClaimDTO.builder()
                .polId(1).date(LocalDate.now().toString()).description("Broken arm")
                .build();

        assertThatThrownBy(() -> service.create(dto, 5, null))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Claim amount is required");
    }

    @Test
    @DisplayName("create rejects a claim with a blank description")
    void create_blankDescription_throwsBadRequest() {
        ClaimDTO dto = ClaimDTO.builder()
                .polId(1).amount(new BigDecimal("500")).date(LocalDate.now().toString()).description("   ")
                .build();

        assertThatThrownBy(() -> service.create(dto, 5, null))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Description is required");
    }

    @Test
    @DisplayName("create saves a claim with status Pending")
    void create_claim_savesWithPendingStatus() {
        ClaimDTO dto = ClaimDTO.builder()
                .polId(1).amount(new BigDecimal("500")).date(LocalDate.now().toString())
                .description("Broken arm")
                .build();
        when(policyRepo.findById(1)).thenReturn(Optional.of(samplePolicy()));
        when(customerRepo.findById(5)).thenReturn(Optional.of(Customer.builder().id(5).name("Jane").build()));
        when(repo.save(any(Claim.class))).thenAnswer(inv -> {
            Claim c = inv.getArgument(0);
            c.setId(1);
            return c;
        });

        ClaimDTO saved = service.create(dto, 5, null);

        assertThat(saved.getStatus()).isEqualTo("Pending");
        verify(repo).save(argThat(c -> "Pending".equals(c.getStatus())));
        verify(historyRepo).save(argThat(h -> h.getClaimId().equals(1)
                && "Pending".equals(h.getStatus())
                && "customer:5".equals(h.getChangedBy())));
    }

    @Test
    @DisplayName("approve rejects a missing or non-positive approved amount")
    void approve_invalidAmount_throwsBadRequest() {
        assertThatThrownBy(() -> service.approve(1, null, null, 0L))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.approve(1, BigDecimal.ZERO, "Partial cover", 0L))
                .isInstanceOf(BadRequestException.class);

        verifyNoInteractions(repo);
    }

    @Test
    @DisplayName("approve marks the claim Approved, stores the amount, and records history when version matches")
    void approve_validAmount_updatesClaimAndNotifies() {
        Claim claim = Claim.builder().id(1).polId(1).status("Under review")
                .date(LocalDate.now()).amount(new BigDecimal("500")).version(1L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));
        when(repo.save(any(Claim.class))).thenAnswer(inv -> inv.getArgument(0));
        when(policyRepo.findById(1)).thenReturn(Optional.of(samplePolicy()));
        when(customerRepo.findById(5)).thenReturn(Optional.of(
                Customer.builder().id(5).name("Jane").email("jane@example.com").build()));

        ClaimDTO result = service.approve(1, new BigDecimal("450"), "Partial cover", 1L);

        assertThat(result.getStatus()).isEqualTo("Approved");
        assertThat(result.getApprovedAmount()).isEqualByComparingTo("450");
        assertThat(result.getVersion()).isEqualTo(1L);
        verify(historyRepo).save(argThat(h -> h.getClaimId().equals(1)
                && "Approved".equals(h.getStatus())
                && "admin".equals(h.getChangedBy())));
    }

    @Test
    @DisplayName("approve throws ResourceNotFoundException for an unknown claim")
    void approve_unknownClaim_throws() {
        when(repo.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.approve(99, new BigDecimal("100"), "Partial cover", 0L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("reject marks the claim Rejected and saves the trimmed reason in history when version matches")
    void reject_updatesClaimStatusAndSavesReason() {
        Claim claim = Claim.builder().id(1).polId(1).status("Under review")
                .date(LocalDate.now()).amount(new BigDecimal("500")).version(1L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));
        when(repo.save(any(Claim.class))).thenAnswer(inv -> inv.getArgument(0));
        when(policyRepo.findById(1)).thenReturn(Optional.of(samplePolicy()));
        when(customerRepo.findById(5)).thenReturn(Optional.of(
                Customer.builder().id(5).name("Jane").email("jane@example.com").build()));

        ClaimDTO result = service.reject(1, "  Missing hospital bill  ", 1L);

        assertThat(result.getStatus()).isEqualTo("Rejected");
        assertThat(result.getVersion()).isEqualTo(1L);
        verify(historyRepo).save(argThat(h -> h.getClaimId().equals(1)
                && "Rejected".equals(h.getStatus())
                && "admin".equals(h.getChangedBy())
                && "Missing hospital bill".equals(h.getReason())));
    }

    @Test
    @DisplayName("reject throws BadRequestException when reason is null or blank")
    void reject_blankReason_throwsBadRequest() {
        assertThatThrownBy(() -> service.reject(1, null, 0L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("required");
        assertThatThrownBy(() -> service.reject(1, "   ", 0L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("required");

        verifyNoInteractions(repo);
        verifyNoInteractions(historyRepo);
    }

    @Test
    @DisplayName("reject throws BadRequestException when reason exceeds 500 characters")
    void reject_tooLongReason_throwsBadRequest() {
        String tooLong = "a".repeat(501);

        assertThatThrownBy(() -> service.reject(1, tooLong, 0L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("500");

        verifyNoInteractions(repo);
        verifyNoInteractions(historyRepo);
    }

    @Test
    @DisplayName("startReview moves a Pending claim to Under review and records history when version matches")
    void startReview_pendingClaim_updatesStatusAndRecordsHistory() {
        Claim claim = Claim.builder().id(1).polId(1).status("Pending")
                .date(LocalDate.now()).amount(new BigDecimal("500")).version(0L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));
        when(repo.save(any(Claim.class))).thenAnswer(inv -> inv.getArgument(0));
        when(policyRepo.findById(1)).thenReturn(Optional.of(samplePolicy()));
        when(customerRepo.findById(5)).thenReturn(Optional.of(Customer.builder().id(5).name("Jane").build()));

        ClaimDTO result = service.startReview(1, 0L);

        assertThat(result.getStatus()).isEqualTo("Under review");
        assertThat(result.getVersion()).isEqualTo(0L);
        verify(historyRepo).save(argThat(h -> h.getClaimId().equals(1)
                && "Under review".equals(h.getStatus())
                && "admin".equals(h.getChangedBy())));
    }

    @Test
    @DisplayName("startReview throws ConflictException on a stale version")
    void startReview_staleVersion_throwsConflict() {
        Claim claim = Claim.builder().id(1).polId(1).status("Pending")
                .date(LocalDate.now()).amount(new BigDecimal("500")).version(2L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));

        assertThatThrownBy(() -> service.startReview(1, 1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("updated by another admin");
        verify(repo, never()).save(any());
        verify(historyRepo, never()).save(any());
    }

    @Test
    @DisplayName("approve throws ConflictException on a stale version")
    void approve_staleVersion_throwsConflict() {
        Claim claim = Claim.builder().id(1).polId(1).status("Under review")
                .date(LocalDate.now()).amount(new BigDecimal("500")).version(2L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));

        assertThatThrownBy(() -> service.approve(1, new BigDecimal("200"), "Partial cover", 1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("updated by another admin");
        verify(repo, never()).save(any());
        verify(historyRepo, never()).save(any());
    }

    @Test
    @DisplayName("reject throws ConflictException on a stale version")
    void reject_staleVersion_throwsConflict() {
        Claim claim = Claim.builder().id(1).polId(1).status("Under review")
                .date(LocalDate.now()).amount(new BigDecimal("500")).version(2L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));

        assertThatThrownBy(() -> service.reject(1, "Not covered", 1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("updated by another admin");
        verify(repo, never()).save(any());
        verify(historyRepo, never()).save(any());
    }

    @Test
    @DisplayName("startReview rejects a claim when version is missing")
    void startReview_missingVersion_throwsBadRequest() {
        Claim claim = Claim.builder().id(1).polId(1).status("Pending")
                .date(LocalDate.now()).amount(new BigDecimal("500")).version(0L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));

        assertThatThrownBy(() -> service.startReview(1, null))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("version is required");
        verify(repo, never()).save(any());
        verify(historyRepo, never()).save(any());
    }

    @Test
    @DisplayName("startReview rejects a claim that is not Pending")
    void startReview_notPending_throwsConflict() {
        Claim claim = Claim.builder().id(1).polId(1).status("Under review")
                .date(LocalDate.now()).amount(new BigDecimal("500")).version(1L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));

        assertThatThrownBy(() -> service.startReview(1, 1L))
                .isInstanceOf(ConflictException.class);
        verify(repo, never()).save(any());
        verify(historyRepo, never()).save(any());
    }

    @Test
    @DisplayName("approve rejects a claim that is not Under review")
    void approve_notUnderReview_throwsConflict() {
        Claim claim = Claim.builder().id(1).polId(1).status("Pending")
                .date(LocalDate.now()).amount(new BigDecimal("500")).version(0L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));

        assertThatThrownBy(() -> service.approve(1, new BigDecimal("200"), "Partial cover", 0L))
                .isInstanceOf(ConflictException.class);
        verify(repo, never()).save(any());
        verify(historyRepo, never()).save(any());
    }

    @Test
    @DisplayName("reject rejects a claim that is not Under review")
    void reject_notUnderReview_throwsConflict() {
        Claim claim = Claim.builder().id(1).polId(1).status("Pending")
                .date(LocalDate.now()).amount(new BigDecimal("500")).version(0L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));

        assertThatThrownBy(() -> service.reject(1, "Not covered", 0L))
                .isInstanceOf(ConflictException.class);
        verify(repo, never()).save(any());
        verify(historyRepo, never()).save(any());
    }

    @Test
    @DisplayName("getHistory returns ordered status history for an existing claim")
    void getHistory_existingClaim_returnsOrderedHistory() {
        Claim claim = Claim.builder().id(1).polId(1).status("Under review")
                .date(LocalDate.now()).amount(new BigDecimal("500")).build();
        List<ClaimStatusHistory> entries = List.of(
                new ClaimStatusHistory(1, 1, "Pending", "customer:5", LocalDateTime.now().minusHours(2), null),
                new ClaimStatusHistory(2, 1, "Under review", "admin", LocalDateTime.now().minusHours(1), null)
        );
        when(repo.findById(1)).thenReturn(Optional.of(claim));
        when(historyRepo.findByClaimIdOrderByIdAsc(1)).thenReturn(entries);

        List<ClaimStatusHistory> result = service.getHistory(1);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).getStatus()).isEqualTo("Pending");
        assertThat(result.get(1).getStatus()).isEqualTo("Under review");
    }

    @Test
    @DisplayName("getHistory throws ResourceNotFoundException for an unknown claim")
    void getHistory_unknownClaim_throwsNotFound() {
        when(repo.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getHistory(99))
                .isInstanceOf(ResourceNotFoundException.class);
        verifyNoInteractions(historyRepo);
    }

    @Test
    @DisplayName("getHistoryForCustomer returns history for the owning customer")
    void getHistoryForCustomer_ownClaim_returnsHistory() {
        Claim claim = Claim.builder().id(1).polId(1).status("Pending")
                .date(LocalDate.now()).amount(new BigDecimal("500")).build();
        ClaimStatusHistory entry = new ClaimStatusHistory(1, 1, "Pending", "customer:5", LocalDateTime.now(), null);
        when(repo.findById(1)).thenReturn(Optional.of(claim));
        when(policyRepo.findById(1)).thenReturn(Optional.of(samplePolicy()));
        when(historyRepo.findByClaimIdOrderByIdAsc(1)).thenReturn(List.of(entry));

        List<ClaimStatusHistory> result = service.getHistoryForCustomer(1, 5);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getStatus()).isEqualTo("Pending");
    }

    @Test
    @DisplayName("getHistoryForCustomer forbids viewing another customer's claim history")
    void getHistoryForCustomer_otherCustomersClaim_throwsForbidden() {
        Claim claim = Claim.builder().id(1).polId(1).status("Pending")
                .date(LocalDate.now()).amount(new BigDecimal("500")).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));
        when(policyRepo.findById(1)).thenReturn(Optional.of(samplePolicy()));

        assertThatThrownBy(() -> service.getHistoryForCustomer(1, 99))
                .isInstanceOf(ForbiddenException.class);
        verifyNoInteractions(historyRepo);
    }

    @Test
    @DisplayName("getByCustomerId returns an empty list when the customer has no policies")
    void getByCustomerId_noPolicies_returnsEmptyList() {
        when(policyRepo.findByCustId(5)).thenReturn(List.of());

        List<ClaimDTO> result = service.getByCustomerId(5);

        assertThat(result).isEmpty();
        verifyNoInteractions(repo);
    }
    @Test
    @DisplayName("create forbids claiming on another customer's policy")
    void create_otherCustomersPolicy_throwsForbidden() {
        ClaimDTO dto = ClaimDTO.builder()
                .polId(1).amount(new BigDecimal("500"))
                .date(LocalDate.now().toString())
                .description("Broken arm").build();
        when(policyRepo.findById(1)).thenReturn(Optional.of(samplePolicy()));

        assertThatThrownBy(() -> service.create(dto, 99, null))
                .isInstanceOf(ForbiddenException.class);
        verify(repo, never()).save(any());
        verify(historyRepo, never()).save(any());
    }

    @Test
    @DisplayName("getByCustomerId returns claims for all of the customer's policies")
    void getByCustomerId_withPolicies_returnsMatchingClaims() {
        Policy policy = samplePolicy();
        Claim claim = Claim.builder().id(1).polId(1).status("Pending")
                .date(LocalDate.now()).amount(new BigDecimal("500")).build();
        when(policyRepo.findByCustId(5)).thenReturn(List.of(policy));
        when(repo.findByPolIdIn(List.of(1))).thenReturn(List.of(claim));
        when(policyRepo.findById(1)).thenReturn(Optional.of(policy));
        when(customerRepo.findById(5)).thenReturn(Optional.of(Customer.builder().id(5).name("Jane").build()));

        List<ClaimDTO> result = service.getByCustomerId(5);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getPolicyNumber()).isEqualTo("POL-001");
    }

    @Test
    void approve_lessThanRequestedWithoutReason_isRejected() {
        Claim claim = Claim.builder().id(1).polId(1).amount(new BigDecimal("500"))
                .status("Under review").version(0L).build();
        when(repo.findById(1)).thenReturn(Optional.of(claim));

        assertThatThrownBy(() -> service.approve(1, new BigDecimal("200"), " ", 0L))
                .isInstanceOf(BadRequestException.class);
        verify(repo, never()).save(any());
    }

    @Test
    void create_wrongDocumentType_isRejected() {
        ClaimDTO dto = ClaimDTO.builder()
                .polId(1).amount(new BigDecimal("500"))
                .date(java.time.LocalDate.now().toString())
                .description("Broken arm").build();
        when(policyRepo.findById(1)).thenReturn(Optional.of(samplePolicy()));
        when(repo.save(any())).thenReturn(Claim.builder().id(1).polId(1)
                .amount(new BigDecimal("500")).status("Pending").build());
        var file = new org.springframework.mock.web.MockMultipartFile(
                "documents", "notes.txt", "text/plain", "hello".getBytes());

        assertThatThrownBy(() -> service.create(dto, 5,
                new org.springframework.web.multipart.MultipartFile[]{file}))
                .isInstanceOf(BadRequestException.class);
        verify(attachmentRepo, never()).save(any());
    }

    @Test
    void attachment_otherCustomer_isForbidden() {
        when(repo.findById(1)).thenReturn(Optional.of(Claim.builder().id(1).polId(1).build()));
        when(policyRepo.findById(1)).thenReturn(Optional.of(samplePolicy()));

        assertThatThrownBy(() -> service.getAttachmentForCustomer(1, 1, 99))
                .isInstanceOf(com.insurance.exception.ForbiddenException.class);
        verifyNoInteractions(attachmentRepo);
    }
}
