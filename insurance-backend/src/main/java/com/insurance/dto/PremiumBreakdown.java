package com.insurance.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PremiumBreakdown {
    private BigDecimal sumAssured;
    private BigDecimal baseRate;
    private BigDecimal ageFactor;
    private BigDecimal riskFactor;
    private BigDecimal termYears;
    private BigDecimal premium;
}
