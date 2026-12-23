package com.jmddecor.billing.purchase;

import com.jmddecor.billing.common.CacheEvictionService;
import com.jmddecor.billing.common.ResourceNotFoundException;
import com.jmddecor.billing.common.TaxCalculator;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PurchaseService {

    private final PurchaseRepository repository;
    private final CacheEvictionService cacheEviction;

    @Cacheable("purchases")
    public List<Purchase> listAll() {
        return repository.findAllByOrderByInvoiceDateDesc();
    }

    public Purchase save(Purchase p, String actor) {
        if (p.getTotalAmount() == null) p.setTotalAmount(BigDecimal.ZERO);
        if (p.getAmountPaid() == null) p.setAmountPaid(BigDecimal.ZERO);

        if (p.getAmountPaid().compareTo(p.getTotalAmount()) >= 0 && p.getTotalAmount().signum() > 0) {
            p.setStatus("PAID");
        } else if (p.getAmountPaid().signum() > 0) {
            p.setStatus("PARTIAL");
        } else {
            p.setStatus("UNPAID");
        }
        if (p.getCreatedBy() == null || p.getCreatedBy().isBlank()) {
            p.setCreatedBy(actor);
        }
        Purchase saved = repository.save(p);
        cacheEviction.evict("purchases", "dashboard");
        return saved;
    }

    public Purchase update(String id, Purchase req, String actor) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Purchase not found: " + id);
        }
        req.setId(id);
        return save(req, actor);
    }

    public void delete(String id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Purchase not found: " + id);
        }
        repository.deleteById(id);
        cacheEviction.evict("purchases", "dashboard");
    }

    public Map<String, Object> stats(Integer month, Integer year) {
        LocalDate now = LocalDate.now();
        int m = month != null ? month : now.getMonthValue();
        int y = year != null ? year : now.getYear();
        int fyStart = now.getMonthValue() >= 4 ? now.getYear() : now.getYear() - 1;
        LocalDate fyFrom = LocalDate.of(fyStart, 4, 1);
        LocalDate fyTo = LocalDate.of(fyStart + 1, 3, 31);

        List<Purchase> all = repository.findAll();

        BigDecimal mTotal = BigDecimal.ZERO, mPaid = BigDecimal.ZERO;
        BigDecimal yTotal = BigDecimal.ZERO, yPaid = BigDecimal.ZERO;

        for (Purchase p : all) {
            if (p.getInvoiceDate() == null) continue;
            BigDecimal t = p.getTotalAmount() == null ? BigDecimal.ZERO : p.getTotalAmount();
            BigDecimal paid = p.getAmountPaid() == null ? BigDecimal.ZERO : p.getAmountPaid();

            if (p.getInvoiceDate().getMonthValue() == m && p.getInvoiceDate().getYear() == y) {
                mTotal = mTotal.add(t);
                mPaid = mPaid.add(paid);
            }
            if (!p.getInvoiceDate().isBefore(fyFrom) && !p.getInvoiceDate().isAfter(fyTo)) {
                yTotal = yTotal.add(t);
                yPaid = yPaid.add(paid);
            }
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("monthly", Map.of(
                "totalExpense", TaxCalculator.scale(mTotal),
                "totalPaid", TaxCalculator.scale(mPaid),
                "totalUnpaid", TaxCalculator.scale(mTotal.subtract(mPaid).max(BigDecimal.ZERO))
        ));
        res.put("yearly", Map.of(
                "totalExpense", TaxCalculator.scale(yTotal),
                "totalPaid", TaxCalculator.scale(yPaid),
                "totalUnpaid", TaxCalculator.scale(yTotal.subtract(yPaid).max(BigDecimal.ZERO)),
                "financialYear", fyStart + "-" + String.format("%02d", (fyStart + 1) % 100)
        ));
        return res;
    }
}
