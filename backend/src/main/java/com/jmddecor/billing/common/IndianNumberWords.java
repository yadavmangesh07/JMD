package com.jmddecor.billing.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Indian numbering system converter supporting Crores, Lakhs, Thousands, Rupees, and Paise.
 */
public final class IndianNumberWords {

    private static final String[] UNITS = {
            "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
            "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
    };

    private static final String[] TENS = {
            "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
    };

    private IndianNumberWords() {}

    public static String toWords(BigDecimal value) {
        if (value == null) return "Rupees Zero Only";
        BigDecimal scaled = value.abs().setScale(2, RoundingMode.HALF_UP);
        long rupees = scaled.longValue();
        int paise = scaled.remainder(BigDecimal.ONE).movePointRight(2).intValueExact();

        String prefix = value.signum() < 0 ? "Minus " : "";
        StringBuilder sb = new StringBuilder(prefix).append("Rupees ");
        sb.append(rupees == 0 ? "Zero" : convertLong(rupees));
        if (paise > 0) {
            sb.append(" and ").append(convertLong(paise)).append(" Paise");
        }
        sb.append(" Only");
        return sb.toString().replaceAll("\\s+", " ").trim();
    }

    public static String toWords(double value) {
        return toWords(BigDecimal.valueOf(value));
    }

    private static String convertLong(long n) {
        if (n < 20) return UNITS[(int) n];
        if (n < 100) return TENS[(int) (n / 10)] + (n % 10 != 0 ? " " + UNITS[(int) (n % 10)] : "");
        if (n < 1000) return UNITS[(int) (n / 100)] + " Hundred" + (n % 100 != 0 ? " " + convertLong(n % 100) : "");
        if (n < 100000) return convertLong(n / 1000) + " Thousand" + (n % 1000 != 0 ? " " + convertLong(n % 1000) : "");
        if (n < 10000000) return convertLong(n / 100000) + " Lakh" + (n % 100000 != 0 ? " " + convertLong(n % 100000) : "");
        return convertLong(n / 10000000) + " Crore" + (n % 10000000 != 0 ? " " + convertLong(n % 10000000) : "");
    }
}
