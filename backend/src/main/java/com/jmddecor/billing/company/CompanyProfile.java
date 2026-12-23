package com.jmddecor.billing.company;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "company_profile")
public class CompanyProfile {
    public static final String SINGLETON_ID = "MY_COMPANY";

    @Id
    private String id;

    private String companyName;
    private String address;
    private String pincode;
    private String state;
    private String stateCode;
    private String phone;
    private String secondaryPhone;
    private String email;
    private String secondaryEmail;
    private String website;

    // Tax / Registration
    private String gstin;
    private String udyamRegNo;

    // Bank
    private String bankName;
    private String accountName;
    private String accountNumber;
    private String ifscCode;
    private String branch;

    // Branding
    private String logoUrl;
    private String signatureUrl;
}
