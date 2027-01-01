package com.insurance.service;

import com.insurance.service.QuoteCalculator.AddOn;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class QuoteCalculatorTest {

    private static final BigDecimal COVER = new BigDecimal("500000");
    private static final BigDecimal BASE = new BigDecimal("1200");

    @Test
    void yearlyPaymentIsFivePercentCheaperThanTwelveMonths() {
        var q = QuoteCalculator.quote(BASE, COVER, 2, "Health", List.of());
        assertThat(q.monthly().payment()).isEqualByComparingTo("100.00");
        assertThat(q.monthly().total()).isEqualByComparingTo("2400.00");
        assertThat(q.yearly().payment()).isEqualByComparingTo("1140.00");
        assertThat(q.yearly().total()).isEqualByComparingTo("2280.00");
        assertThat(q.yearly().moneyBack()).isEqualByComparingTo("0");
    }

    @Test
    void moneyBackLeavesOutOtherAddOns() {
        var q = QuoteCalculator.quote(BASE, COVER, 10, "Term Life", List.of(AddOn.ILLNESS, AddOn.RETURN));
        assertThat(q.monthly().total()).isEqualByComparingTo("21600.00");
        assertThat(q.monthly().moneyBack()).isEqualByComparingTo("19200.00");
    }

    @Test
    void returnOfPremiumNeedsLongLifeCover() {
        assertThatThrownBy(() -> QuoteCalculator.quote(BASE, COVER, 9, "Term Life", List.of(AddOn.RETURN)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> QuoteCalculator.quote(BASE, COVER, 20, "Vehicle", List.of(AddOn.RETURN)))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
