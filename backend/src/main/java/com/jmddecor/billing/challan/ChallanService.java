package com.jmddecor.billing.challan;

import com.jmddecor.billing.client.ClientRepository;
import com.jmddecor.billing.common.CacheEvictionService;
import com.jmddecor.billing.common.DocumentSequenceService;
import com.jmddecor.billing.common.ResourceNotFoundException;
import com.jmddecor.billing.common.TaxCalculator;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ChallanService {

    public static final String NUMBER_PREFIX = "DC";

    private final ChallanRepository repository;
    private final ClientRepository clientRepository;
    private final DocumentSequenceService sequenceService;
    private final CacheEvictionService cacheEviction;

    @Cacheable("challans")
    public List<Challan> listAll() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    public Challan getById(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Challan not found: " + id));
    }

    public String previewNextNumber() {
        return sequenceService.previewNextNumber(NUMBER_PREFIX);
    }

    public Challan create(Challan req) {
        req.setId(null);
        if (req.getChallanNo() == null || req.getChallanNo().isBlank()) {
            req.setChallanNo(sequenceService.nextNumber(NUMBER_PREFIX));
        } else if (repository.existsByChallanNo(req.getChallanNo().trim())) {
            throw new IllegalArgumentException("Challan number " + req.getChallanNo() + " already exists");
        }
        if (req.getChallanDate() == null) req.setChallanDate(Instant.now());
        if (req.getStatus() == null || req.getStatus().isBlank()) req.setStatus("DISPATCHED");

        if ((req.getClientName() == null || req.getClientName().isBlank()) && req.getClientId() != null) {
            clientRepository.findById(req.getClientId()).ifPresent(c -> {
                req.setClientName(c.getName());
                if (req.getClientAddress() == null || req.getClientAddress().isBlank()) req.setClientAddress(c.getAddress());
                if (req.getClientGst() == null || req.getClientGst().isBlank()) req.setClientGst(c.getGstin());
                if (req.getClientState() == null || req.getClientState().isBlank()) req.setClientState(c.getState());
                if (req.getClientStateCode() == null || req.getClientStateCode().isBlank()) req.setClientStateCode(c.getStateCode());
            });
        }
        req.setClientStateCode(TaxCalculator.resolveStateCode(req.getClientStateCode(), req.getClientGst(), "27"));

        Challan saved = repository.save(req);
        cacheEviction.evict("challans", "dashboard", "clients");
        return saved;
    }

    public Challan update(String id, Challan req) {
        Challan existing = getById(id);
        if (req.getChallanNo() != null && !req.getChallanNo().isBlank()
                && !req.getChallanNo().equals(existing.getChallanNo())) {
            if (repository.existsByChallanNo(req.getChallanNo().trim())) {
                throw new IllegalArgumentException("Challan number " + req.getChallanNo() + " already exists");
            }
            existing.setChallanNo(req.getChallanNo().trim());
        }

        existing.setChallanDate(req.getChallanDate() != null ? req.getChallanDate() : existing.getChallanDate());
        existing.setOrderNo(req.getOrderNo());
        existing.setOrderDate(req.getOrderDate());
        existing.setVehicleNo(req.getVehicleNo());
        existing.setTransportMode(req.getTransportMode());
        existing.setClientId(req.getClientId());
        existing.setClientName(req.getClientName());
        existing.setClientAddress(req.getClientAddress());
        existing.setClientGst(req.getClientGst());
        existing.setClientState(req.getClientState());
        existing.setClientStateCode(TaxCalculator.resolveStateCode(req.getClientStateCode(), req.getClientGst(), "27"));
        existing.setContactPerson(req.getContactPerson());
        existing.setNotes(req.getNotes());
        existing.setStatus(req.getStatus() != null ? req.getStatus() : existing.getStatus());
        existing.setItems(req.getItems());

        Challan saved = repository.save(existing);
        cacheEviction.evict("challans", "dashboard", "clients");
        return saved;
    }

    public void delete(String id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Challan not found: " + id);
        }
        repository.deleteById(id);
        cacheEviction.evict("challans", "dashboard", "clients");
    }
}
