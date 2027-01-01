package com.insurance.controller;

import com.insurance.exception.BadRequestException;
import com.insurance.model.PolicyType;
import com.insurance.service.PolicyTypeService;
import com.insurance.service.PremiumCalculationService;
import com.insurance.service.QuoteCalculator;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Read-only endpoints for visitors: the plan list and a premium estimate. Nothing is saved. */
@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final PolicyTypeService typeService;
    private final PremiumCalculationService premiumService;

    public PublicController(PolicyTypeService typeService, PremiumCalculationService premiumService) {
        this.typeService = typeService;
        this.premiumService = premiumService;
    }

    @GetMapping("/plans")
    public List<PolicyType> plans() {
        return typeService.getAll();
    }

    @GetMapping("/quote")
    public QuoteCalculator.Quote quote(@RequestParam Integer typeId,
                                       @RequestParam BigDecimal sumAssured,
                                       @RequestParam int age,
                                       @RequestParam int years,
                                       @RequestParam(required = false) String addons) {
        if (sumAssured.compareTo(new BigDecimal("10000")) < 0 || sumAssured.compareTo(new BigDecimal("10000000")) > 0)
            throw new BadRequestException("Cover must be between 10,000 and 1,00,00,000");
        if (age < 18 || age > 80) throw new BadRequestException("Age must be between 18 and 80");
        if (years < 1 || years > 30) throw new BadRequestException("Term must be between 1 and 30 years");

        PolicyType type = typeService.getById(typeId);
        LocalDate start = LocalDate.now();
        // One year of base premium from the same engine staff use to issue policies.
        BigDecimal basePerYear = premiumService.calculate(sumAssured, type,
                start.minusYears(age), start, start.plusYears(1));
        try {
            return QuoteCalculator.quote(basePerYear, sumAssured, years, type.getName(),
                    QuoteCalculator.parse(addons));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException(e.getMessage().startsWith("No enum")
                    ? "Unknown add-on" : e.getMessage());
        }
    }
}
