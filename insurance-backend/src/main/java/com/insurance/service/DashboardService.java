package com.insurance.service;

import com.insurance.dto.DashboardDTO.*;
import com.insurance.dto.PolicyDTO;
import com.insurance.model.*;
import com.insurance.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private final CustomerRepository customerRepo;
    private final PolicyRepository policyRepo;
    private final ClaimRepository claimRepo;
    private final PolicyService policyService;

    public DashboardService(CustomerRepository customerRepo,
                            PolicyRepository policyRepo,
                            ClaimRepository claimRepo,
                            PolicyService policyService) {
        this.customerRepo = customerRepo;
        this.policyRepo = policyRepo;
        this.claimRepo = claimRepo;
        this.policyService = policyService;
    }

    public AdminDashboard getAdminDashboard() {
        List<Policy> policies = policyRepo.findAll();
        List<Claim> claims = claimRepo.findAll();

        long activePolicies = policies.stream()
                .filter(p -> "Active".equals(p.getStatus())).count();
        long pendingClaims = claims.stream()
                .filter(c -> "Pending".equals(c.getStatus())).count();

        List<PolicyDTO> recentPolicies = policies.stream()
                .sorted(Comparator.comparing(Policy::getId).reversed())
                .limit(5)
                .map(policyService::toDTO)
                .collect(Collectors.toList());

        return AdminDashboard.builder()
                .totalCustomers(customerRepo.count())
                .totalPolicies(policies.size())
                .totalClaims(claims.size())
                .activePolicies(activePolicies)
                .pendingClaims(pendingClaims)
                .recentPolicies(recentPolicies)
                .policiesSoldTrend(buildCountTrend(policies.stream().map(Policy::getStart).collect(Collectors.toList())))
                .claimsTrend(buildCountTrend(claims.stream().map(Claim::getDate).collect(Collectors.toList())))
                .build();
    }

    // Last 6 calendar months (oldest first, current month last), used as the x-axis for all trend charts
    private List<YearMonth> lastSixMonths() {
        YearMonth current = YearMonth.now();
        List<YearMonth> months = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            months.add(current.minusMonths(i));
        }
        return months;
    }

    private String monthLabel(YearMonth ym) {
        return ym.format(DateTimeFormatter.ofPattern("MMM yyyy"));
    }

    // Counts how many dates (policy start dates, claim dates) fall in each of the last 6 months
    private List<MonthPoint> buildCountTrend(List<java.time.LocalDate> dates) {
        Map<YearMonth, Long> counts = dates.stream()
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(YearMonth::from, Collectors.counting()));

        return lastSixMonths().stream()
                .map(ym -> MonthPoint.builder()
                        .label(monthLabel(ym))
                        .count(counts.getOrDefault(ym, 0L))
                        .build())
                .collect(Collectors.toList());
    }

    public CustomerDashboard getCustomerDashboard(Integer custId) {
        List<Policy> policies = policyRepo.findByCustId(custId);
        List<Integer> policyIds = policies.stream().map(Policy::getId).collect(Collectors.toList());
        List<Claim> claims = policyIds.isEmpty() ? List.of() : claimRepo.findByPolIdIn(policyIds);

        long activePolicies = policies.stream()
                .filter(p -> "Active".equals(p.getStatus())).count();
        long pendingClaims = claims.stream()
                .filter(c -> "Pending".equals(c.getStatus())).count();

        List<PolicyDTO> recentPolicies = policies.stream()
                .sorted(Comparator.comparing(Policy::getId).reversed())
                .limit(5)
                .map(policyService::toDTO)
                .collect(Collectors.toList());

        return CustomerDashboard.builder()
                .totalPolicies(policies.size())
                .activePolicies(activePolicies)
                .pendingClaims(pendingClaims)
                .pastClaims(claims.size())
                .recentPolicies(recentPolicies)
                .build();
    }
}
