package com.jmddecor.billing.wcc;

import com.jmddecor.billing.common.CacheEvictionService;
import com.jmddecor.billing.common.DocumentSequenceService;
import com.jmddecor.billing.common.ResourceNotFoundException;
import com.jmddecor.billing.company.CompanyProfile;
import com.jmddecor.billing.company.CompanyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WccService {

    public static final String NUMBER_PREFIX = "WCC";

    private final WccRepository repository;
    private final CompanyRepository companyRepository;
    private final DocumentSequenceService sequenceService;
    private final CacheEvictionService cacheEviction;

    @Cacheable("wcc")
    public List<WorkCompletionCertificate> listAll() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    public WorkCompletionCertificate getById(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("WCC not found: " + id));
    }

    public String previewNextNumber() {
        return sequenceService.previewNextNumber(NUMBER_PREFIX);
    }

    public WorkCompletionCertificate create(WorkCompletionCertificate req) {
        req.setId(null);
        if (req.getRefNo() == null || req.getRefNo().isBlank()) {
            req.setRefNo(sequenceService.nextNumber(NUMBER_PREFIX));
        } else if (repository.existsByRefNo(req.getRefNo().trim())) {
            throw new IllegalArgumentException("WCC Ref No " + req.getRefNo() + " already exists");
        }
        if (req.getCertificateDate() == null) req.setCertificateDate(Instant.now());
        if (req.getCompanyName() == null || req.getCompanyName().isBlank()) {
            String companyName = companyRepository.findById(CompanyProfile.SINGLETON_ID)
                    .map(CompanyProfile::getCompanyName)
                    .orElse("JMD DÉCOR");
            req.setCompanyName(companyName);
        }
        WorkCompletionCertificate saved = repository.save(req);
        cacheEviction.evict("wcc", "dashboard", "clients");
        return saved;
    }

    public WorkCompletionCertificate update(String id, WorkCompletionCertificate req) {
        WorkCompletionCertificate existing = getById(id);
        if (req.getRefNo() != null && !req.getRefNo().isBlank() && !req.getRefNo().equals(existing.getRefNo())) {
            if (repository.existsByRefNo(req.getRefNo().trim())) {
                throw new IllegalArgumentException("WCC Ref No " + req.getRefNo() + " already exists");
            }
            existing.setRefNo(req.getRefNo().trim());
        }
        existing.setCertificateDate(req.getCertificateDate() != null ? req.getCertificateDate() : existing.getCertificateDate());
        existing.setStoreName(req.getStoreName());
        existing.setProjectLocation(req.getProjectLocation());
        existing.setPoNo(req.getPoNo());
        existing.setPoDate(req.getPoDate());
        existing.setGstin(req.getGstin());
        existing.setRemarks(req.getRemarks());
        existing.setClientId(req.getClientId());
        existing.setClientName(req.getClientName());
        existing.setCompanyName(req.getCompanyName());
        existing.setItems(req.getItems());

        WorkCompletionCertificate saved = repository.save(existing);
        cacheEviction.evict("wcc", "dashboard", "clients");
        return saved;
    }

    public void delete(String id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("WCC not found: " + id);
        }
        repository.deleteById(id);
        cacheEviction.evict("wcc", "dashboard", "clients");
    }
}
