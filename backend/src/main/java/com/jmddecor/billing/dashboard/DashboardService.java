package com.jmddecor.billing.dashboard;

import com.jmddecor.billing.challan.ChallanRepository;
import com.jmddecor.billing.client.ClientRepository;
import com.jmddecor.billing.common.TaxCalculator;
import com.jmddecor.billing.creditnote.CreditNote;
import com.jmddecor.billing.creditnote.CreditNoteRepository;
import com.jmddecor.billing.estimate.EstimateRepository;
import com.jmddecor.billing.invoice.Invoice;
import com.jmddecor.billing.invoice.InvoiceRepository;
import com.jmddecor.billing.purchase.Purchase;
import com.jmddecor.billing.purchase.PurchaseRepository;
import com.jmddecor.billing.wcc.WccRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.CompletableFuture;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private static final DateTimeFormatter MONTH_LABEL = DateTimeFormatter.ofPattern("MMM yy");
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final InvoiceRepository invoiceRepository;
    private final ClientRepository clientRepository;
    private final EstimateRepository estimateRepository;
    private final ChallanRepository challanRepository;
    private final CreditNoteRepository creditNoteRepository;
    private final WccRepository wccRepository;
    private final PurchaseRepository purchaseRepository;

    @Cacheable("dashboard")
    public Map<String, Object> getStats() {
        var invoicesF = CompletableFuture.supplyAsync(invoiceRepository::findAll);
        var purchasesF = CompletableFuture.supplyAsync(purchaseRepository::findAll);
        var creditsF = CompletableFuture.supplyAsync(creditNoteRepository::findAll);
        var clientCountF = CompletableFuture.supplyAsync(clientRepository::count);
        var estimateCountF = CompletableFuture.supplyAsync(estimateRepository::count);
        var challanCountF = CompletableFuture.supplyAsync(challanRepository::count);
        var wccCountF = CompletableFuture.supplyAsync(wccRepository::count);

        CompletableFuture.allOf(invoicesF, purchasesF, creditsF, clientCountF, estimateCountF, challanCountF, wccCountF).join();

        List<Invoice> invoices = invoicesF.join();
        List<Purchase> purchases = purchasesF.join();
        List<CreditNote> credits = creditsF.join();

        BigDecimal totalRevenue = BigDecimal.ZERO;
        BigDecimal pendingAmount = BigDecimal.ZERO;
        BigDecimal collectedAmount = BigDecimal.ZERO;
        Map<YearMonth, BigDecimal> revByMonth = new TreeMap<>();
        Map<YearMonth, BigDecimal> expByMonth = new TreeMap<>();

        for (Invoice inv : invoices) {
            BigDecimal tot = inv.getTotal() == null ? BigDecimal.ZERO : inv.getTotal();
            BigDecimal paid = inv.getAmountPaid() == null ? BigDecimal.ZERO : inv.getAmountPaid();
            totalRevenue = totalRevenue.add(tot);
            collectedAmount = collectedAmount.add(paid);

            String st = inv.getStatus() == null ? "" : inv.getStatus().toUpperCase();
            if ("PENDING".equals(st) || "UNPAID".equals(st) || "PARTIAL".equals(st)) {
                pendingAmount = pendingAmount.add(tot.subtract(paid).max(BigDecimal.ZERO));
            }
            if (inv.getIssuedAt() != null) {
                YearMonth ym = YearMonth.from(inv.getIssuedAt().atZone(IST));
                revByMonth.merge(ym, tot, BigDecimal::add);
            }
        }

        BigDecimal totalPurchases = BigDecimal.ZERO;
        for (Purchase p : purchases) {
            BigDecimal tot = p.getTotalAmount() == null ? BigDecimal.ZERO : p.getTotalAmount();
            totalPurchases = totalPurchases.add(tot);
            if (p.getInvoiceDate() != null) {
                YearMonth ym = YearMonth.from(p.getInvoiceDate());
                expByMonth.merge(ym, tot, BigDecimal::add);
            }
        }

        BigDecimal totalCredits = credits.stream()
                .map(c -> c.getTotalAmount() == null ? BigDecimal.ZERO : c.getTotalAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Build continuous 6-month (or active span) revenue vs expense series
        TreeSet<YearMonth> months = new TreeSet<>();
        YearMonth now = YearMonth.now(IST);
        for (int i = 5; i >= 0; i--) months.add(now.minusMonths(i));
        months.addAll(revByMonth.keySet());
        months.addAll(expByMonth.keySet());

        List<YearMonth> tail = new ArrayList<>(months);
        if (tail.size() > 12) tail = tail.subList(tail.size() - 12, tail.size());

        List<Map<String, Object>> monthlyStats = new ArrayList<>();
        for (YearMonth ym : tail) {
            monthlyStats.add(Map.of(
                    "month", ym.format(MONTH_LABEL),
                    "revenue", TaxCalculator.scale(revByMonth.getOrDefault(ym, BigDecimal.ZERO)),
                    "expense", TaxCalculator.scale(expByMonth.getOrDefault(ym, BigDecimal.ZERO))
            ));
        }

        List<Invoice> recent = new ArrayList<>(invoices);
        recent.sort(Comparator.comparing(
                (Invoice i) -> i.getIssuedAt() != null ? i.getIssuedAt() : (i.getCreatedAt() != null ? i.getCreatedAt() : LocalDate.of(1970, 1, 1).atStartOfDay(IST).toInstant()),
                Comparator.reverseOrder()
        ));
        if (recent.size() > 6) recent = recent.subList(0, 6);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalRevenue", TaxCalculator.scale(totalRevenue));
        result.put("netRevenue", TaxCalculator.scale(totalRevenue.subtract(totalCredits)));
        result.put("collectedAmount", TaxCalculator.scale(collectedAmount));
        result.put("pendingAmount", TaxCalculator.scale(pendingAmount));
        result.put("totalPurchases", TaxCalculator.scale(totalPurchases));
        result.put("totalCredits", TaxCalculator.scale(totalCredits));
        result.put("totalClients", clientCountF.join());
        result.put("totalInvoices", invoices.size());
        result.put("totalEstimates", estimateCountF.join());
        result.put("totalChallans", challanCountF.join());
        result.put("totalCreditNotes", credits.size());
        result.put("totalWcc", wccCountF.join());
        result.put("monthlyStats", monthlyStats);
        result.put("recentInvoices", recent);
        result.put("pipeline", List.of(
                Map.of("stage", "Estimates", "count", estimateCountF.join()),
                Map.of("stage", "Challans", "count", challanCountF.join()),
                Map.of("stage", "Invoices", "count", invoices.size()),
                Map.of("stage", "WCC", "count", wccCountF.join()),
                Map.of("stage", "Credits", "count", credits.size())
        ));
        return result;
    }

    @CacheEvict(value = "dashboard", allEntries = true)
    public void evict() {}
}
