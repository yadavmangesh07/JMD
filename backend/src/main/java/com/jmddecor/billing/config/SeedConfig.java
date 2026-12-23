package com.jmddecor.billing.config;

import com.jmddecor.billing.auth.User;
import com.jmddecor.billing.auth.UserRepository;
import com.jmddecor.billing.company.CompanyProfile;
import com.jmddecor.billing.company.CompanyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class SeedConfig {

    @Value("${app.seed.admin-username:admin}")
    private String adminUsername;

    @Value("${app.seed.admin-password:password123}")
    private String adminPassword;

    @Bean
    public CommandLineRunner bootstrapData(
            UserRepository userRepository,
            CompanyRepository companyRepository,
            PasswordEncoder passwordEncoder) {
        return args -> {
            if (userRepository.findByUsername(adminUsername).isEmpty()) {
                User admin = User.builder()
                        .username(adminUsername)
                        .password(passwordEncoder.encode(adminPassword))
                        .role("ADMIN")
                        .createdBy("SYSTEM")
                        .build();
                userRepository.save(admin);
                log.info("Seeded default ADMIN account: {}", adminUsername);
            }

            if (companyRepository.findById(CompanyProfile.SINGLETON_ID).isEmpty()) {
                CompanyProfile defaults = CompanyProfile.builder()
                        .id(CompanyProfile.SINGLETON_ID)
                        .companyName("JMD DÉCOR")
                        .address("210 Ashirwad Industrial Estate, Bldg No. 5, Ram Mandir Road, Goregaon West, Mumbai")
                        .pincode("400104")
                        .state("Maharashtra")
                        .stateCode("27")
                        .phone("9819707090")
                        .secondaryPhone("9322821737")
                        .email("jmdsignage.2010@gmail.com")
                        .gstin("27AAOPY8409R1ZD")
                        .udyamRegNo("MH-19-0044729")
                        .bankName("Kotak Mahindra Bank")
                        .accountName("JMD DÉCOR")
                        .accountNumber("9111365107")
                        .ifscCode("KKBK0000643")
                        .branch("Jawahar Nagar, Mumbai 400062")
                        .build();
                companyRepository.save(defaults);
                log.info("Seeded default company profile: {}", CompanyProfile.SINGLETON_ID);
            }
        };
    }
}
