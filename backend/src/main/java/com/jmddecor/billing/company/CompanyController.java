package com.jmddecor.billing.company;

import com.jmddecor.billing.common.TaxCalculator;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/company")
@RequiredArgsConstructor
public class CompanyController {

    private final CompanyRepository companyRepository;

    @GetMapping
    @Cacheable("company")
    public CompanyProfile get() {
        return companyRepository.findById(CompanyProfile.SINGLETON_ID)
                .orElseGet(() -> CompanyProfile.builder().id(CompanyProfile.SINGLETON_ID).companyName("JMD DÉCOR").stateCode("27").state("Maharashtra").build());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = "company", allEntries = true)
    public CompanyProfile save(@RequestBody CompanyProfile profile) {
        profile.setId(CompanyProfile.SINGLETON_ID);
        profile.setStateCode(TaxCalculator.resolveStateCode(profile.getStateCode(), profile.getGstin(), "27"));
        return companyRepository.save(profile);
    }
}
