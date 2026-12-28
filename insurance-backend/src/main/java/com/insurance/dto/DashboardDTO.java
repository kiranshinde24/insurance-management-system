package com.insurance.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;

public class DashboardDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AdminDashboard {
        private long totalCustomers;
        private long totalPolicies;
        private long totalClaims;
        private long activePolicies;
        private long pendingClaims;
        private List<PolicyDTO> recentPolicies;

        // Chart data — trailing 6 months, oldest first
        private List<MonthPoint> policiesSoldTrend;
        private List<MonthPoint> claimsTrend;
    }

    // One data point on a monthly trend chart
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MonthPoint {
        private String label;   // e.g. "Jan 2026"
        private long count;     // e.g. policies sold / claims filed that month
        private BigDecimal amount; // optional numeric value for future chart metrics
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CustomerDashboard {
        private long totalPolicies;
        private long activePolicies;
        private long pendingClaims;
        private long pastClaims;
        private List<PolicyDTO> recentPolicies;
    }
}
