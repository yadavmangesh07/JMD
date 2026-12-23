package com.jmddecor.billing.estimate;

import com.jmddecor.billing.client.Client;
import com.jmddecor.billing.client.ClientRepository;
import com.jmddecor.billing.common.CacheEvictionService;
import com.jmddecor.billing.common.DocumentSequenceService;
import com.jmddecor.billing.common.ResourceNotFoundException;
import com.jmddecor.billing.common.TaxCalculator;
import com.jmddecor.billing.company.CompanyProfile;
import com.jmddecor.billing.company.CompanyRepository;
import com.jmddecor.billing.document.DocumentLineItem;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EstimateService {

    public static final String NUMBER_PREFIX = "EST";

    private final EstimateRepository repository;
    private final ClientRepository clientRepository;
    private final CompanyRepository companyRepository;
    private final DocumentSequenceService sequenceService;
    private final CacheEvictionService cacheEviction;

    @Cacheable("estimates")
    public List<Estimate> listAll() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    public Estimate getById(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Estimate not found: " + id));
    }

    public String previewNextNumber() {
        return sequenceService.previewNextNumber(NUMBER_PREFIX);
    }

    public Estimate create(Estimate req) {
        req.setId(null);
        if (req.getEstimateNo() == null || req.getEstimateNo().isBlank()) {
            req.setEstimateNo(sequenceService.nextNumber(NUMBER_PREFIX));
        } else if (repository.existsByEstimateNo(req.getEstimateNo().trim())) {
            throw new IllegalArgumentException("Estimate number " + req.getEstimateNo() + " already exists");
        }
        if (req.getEstimateDate() == null) req.setEstimateDate(Instant.now());
        if (req.getStatus() == null || req.getStatus().isBlank()) req.setStatus("DRAFT");

        enrichAndCompute(req);
        Estimate saved = repository.save(req);
        cacheEviction.evict("estimates", "dashboard", "clients");
        return saved;
    }

    public Estimate update(String id, Estimate req) {
        Estimate existing = getById(id);
        if (req.getEstimateNo() != null && !req.getEstimateNo().isBlank()
                && !req.getEstimateNo().equals(existing.getEstimateNo())) {
            if (repository.existsByEstimateNo(req.getEstimateNo().trim())) {
                throw new IllegalArgumentException("Estimate number " + req.getEstimateNo() + " already exists");
            }
            existing.setEstimateNo(req.getEstimateNo().trim());
        }

        // Preserve immutable snapshot fields from payload (never overwrite silently from master client)
        existing.setEstimateDate(req.getEstimateDate() != null ? req.getEstimateDate() : existing.getEstimateDate());
        existing.setValidUntil(req.getValidUntil());
        existing.setClientId(req.getClientId());
        existing.setClientName(req.getClientName());
        existing.setBillingAddress(req.getBillingAddress());
        existing.setShippingAddress(req.getShippingAddress());
        existing.setClientGst(req.getClientGst());
        existing.setClientState(req.getClientState());
        existing.setClientStateCode(req.getClientStateCode());
        existing.setAttention(req.getAttention());
        existing.setSubject(req.getSubject());
        existing.setNotes(req.getNotes());
        existing.setStatus(req.getStatus() != null ? req.getStatus() : existing.getStatus());
        existing.setItems(req.getItems());

        enrichAndCompute(existing);
        Estimate saved = repository.save(existing);
        cacheEviction.evict("estimates", "dashboard", "clients");
        return saved;
    }

    public void delete(String id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Estimate not found: " + id);
        }
        repository.deleteById(id);
        cacheEviction.evict("estimates", "dashboard", "clients");
    }

    private void enrichAndCompute(Estimate est) {
        if (est.getItems() == null || est.getItems().isEmpty()) {
            throw new IllegalArgumentException("Estimate must contain at least one item");
        }
        CompanyProfile company = companyRepository.findById(CompanyProfile.SINGLETON_ID).orElse(null);
        String supplierState = company != null
                ? TaxCalculator.resolveStateCode(company.getStateCode(), company.getGstin(), "27")
                : "27";

        if ((est.getClientName() == null || est.getClientName().isBlank()) && est.getClientId() != null) {
            clientRepository.findById(est.getClientId()).ifPresent(c -> fillMissingSnapshot(est, c));
        }

        String recipientState = TaxCalculator.resolveStateCode(est.getClientStateCode(), est.getClientGst(), supplierState);
        est.setClientStateCode(recipientState);
        boolean interState = TaxCalculator.isInterState(supplierState, recipientState);

        for (DocumentLineItem item : est.getItems()) {
            item.setAmount(TaxCalculator.scale(item.getQty().multiply(item.getRate())));
        }

        TaxCalculator.TaxSummary tax = TaxCalculator.compute(est.getItems(), interState);
        est.setInterState(tax.isInterState());
        est.setSubtotal(tax.getSubtotal());
        est.setCgstAmount(tax.getCgstAmount());
        est.setSgstAmount(tax.getSgstAmount());
        est.setIgstAmount(tax.getIgstAmount());
        est.setTaxAmount(tax.getTotalTax());
        est.setRoundOff(tax.getRoundOff());
        est.setTotal(tax.getGrandTotal());
    }

    private void fillMissingSnapshot(Estimate est, Client c) {
        if (est.getClientName() == null || est.getClientName().isBlank()) est.setClientName(c.getName());
        if (est.getBillingAddress() == null || est.getBillingAddress().isBlank()) est.setBillingAddress(c.getAddress());
        if (est.getShippingAddress() == null || est.getShippingAddress().isBlank()) est.setShippingAddress(c.getShippingAddress() != null ? c.getShippingAddress() : c.getAddress());
        if (est.getClientGst() == null || est.getClientGst().isBlank()) est.setClientGst(c.getGstin());
        if (est.getClientState() == null || est.getClientState().isBlank()) est.setClientState(c.getState());
        if (est.getClientStateCode() == null || est.getClientStateCode().isBlank()) est.setClientStateCode(c.getStateCode());
    }
}
