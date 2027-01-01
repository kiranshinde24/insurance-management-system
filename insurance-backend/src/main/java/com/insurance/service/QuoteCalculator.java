package com.insurance.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Pure pricing rules used by the public quote calculator. Nothing is persisted. */
public final class QuoteCalculator {
    public enum AddOn { ACCIDENT("0.08"), ILLNESS("0.20"), RETURN("0.60");
        private final BigDecimal loading;
        AddOn(String loading) { this.loading = new BigDecimal(loading); }
    }
    private static final BigDecimal YEARLY_PRICE = new BigDecimal("0.95");
    public static final int MIN_RETURN_YEARS = 10;
    public record Option(BigDecimal payment, BigDecimal total, BigDecimal moneyBack) {}
    public record Quote(BigDecimal basePerYear, BigDecimal addOnsPerYear, BigDecimal cover, int years, Option yearly, Option monthly) {}
    private QuoteCalculator() {}

    public static boolean offersReturn(String planName) {
        return planName != null && planName.toLowerCase(Locale.ROOT).matches(".*\\b(life|term)\\b.*");
    }

    public static List<AddOn> parse(String csv) {
        List<AddOn> out = new ArrayList<>();
        if (csv == null || csv.isBlank()) return out;
        for (String part : csv.split(",")) {
            AddOn addOn = AddOn.valueOf(part.trim().toUpperCase(Locale.ROOT));
            if (!out.contains(addOn)) out.add(addOn);
        }
        return out;
    }

    public static Quote quote(BigDecimal basePerYear, BigDecimal cover, int years, String planName, List<AddOn> addOns) {
        boolean wantsReturn = addOns.contains(AddOn.RETURN);
        if (wantsReturn && (!offersReturn(planName) || years < MIN_RETURN_YEARS))
            throw new IllegalArgumentException("Return of premium needs a life or term plan of at least " + MIN_RETURN_YEARS + " years");
        BigDecimal rate = BigDecimal.ONE;
        for (AddOn addOn : addOns) rate = rate.add(addOn.loading);
        BigDecimal perYear = money(basePerYear.multiply(rate));
        BigDecimal refundShare = wantsReturn ? BigDecimal.ONE.add(AddOn.RETURN.loading).divide(rate, 10, RoundingMode.HALF_UP) : BigDecimal.ZERO;
        BigDecimal yearly = money(perYear.multiply(YEARLY_PRICE));
        BigDecimal monthly = money(perYear.divide(BigDecimal.valueOf(12), 10, RoundingMode.HALF_UP));
        return new Quote(money(basePerYear), perYear.subtract(money(basePerYear)), cover, years,
                option(yearly, yearly.multiply(BigDecimal.valueOf(years)), refundShare),
                option(monthly, monthly.multiply(BigDecimal.valueOf(12L * years)), refundShare));
    }

    private static Option option(BigDecimal payment, BigDecimal total, BigDecimal refundShare) { return new Option(payment, money(total), money(total.multiply(refundShare))); }
    private static BigDecimal money(BigDecimal value) { return value.setScale(2, RoundingMode.HALF_UP); }
}
