package com.jmddecor.billing.invoice;

import com.jmddecor.billing.company.CompanyProfile;
import com.jmddecor.billing.company.CompanyRepository;
import com.jmddecor.billing.document.StudioPdfService;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.text.NumberFormat;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class InvoiceEmailService {

    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy").withZone(ZoneId.of("Asia/Kolkata"));

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;
    private final InvoiceService invoiceService;
    private final CompanyRepository companyRepository;
    private final StudioPdfService pdfService;

    @Value("${app.mail.from:billing@jmddecor.local}")
    private String fromAddress;

    public void sendInvoice(String invoiceId, String toEmail, String customMessage, List<MultipartFile> extraFiles) throws Exception {
        Invoice inv = invoiceService.getById(invoiceId);
        CompanyProfile company = companyRepository.findById(CompanyProfile.SINGLETON_ID)
                .orElseGet(() -> CompanyProfile.builder().companyName("JMD DÉCOR").build());

        byte[] pdf = pdfService.renderInvoice(inv);
        String subject = "Invoice " + inv.getInvoiceNo() + " — " + (company.getCompanyName() != null ? company.getCompanyName() : "JMD DÉCOR");

        NumberFormat inr = NumberFormat.getCurrencyInstance(Locale.of("en", "IN"));
        Context ctx = new Context();
        ctx.setVariable("subject", subject);
        ctx.setVariable("companyName", company.getCompanyName() != null ? company.getCompanyName() : "JMD DÉCOR");
        ctx.setVariable("companyAddress", company.getAddress() != null ? company.getAddress() : "");
        ctx.setVariable("companyContact", buildContact(company));
        ctx.setVariable("clientName", inv.getClientName() != null ? inv.getClientName() : "Valued Client");
        ctx.setVariable("invoiceNo", inv.getInvoiceNo());
        ctx.setVariable("issueDate", inv.getIssuedAt() != null ? DATE_FMT.format(inv.getIssuedAt()) : "-");
        ctx.setVariable("dueDate", inv.getDueDate() != null ? DATE_FMT.format(inv.getDueDate()) : "");
        ctx.setVariable("totalFormatted", inr.format(inv.getTotal() != null ? inv.getTotal() : 0));
        ctx.setVariable("bankDetails", buildBankLine(company));
        ctx.setVariable("bodyContent", (customMessage != null && !customMessage.isBlank())
                ? customMessage
                : "Thank you for your business. Please find attached tax invoice <strong>" + inv.getInvoiceNo() + "</strong>.");

        String html = templateEngine.process("invoice-mail", ctx);

        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(fromAddress);
        helper.setTo(toEmail.trim());
        helper.setSubject(subject);
        helper.setText(html, true);

        String safeFile = "Invoice_" + inv.getInvoiceNo().replace("/", "-") + ".pdf";
        helper.addAttachment(safeFile, new ByteArrayResource(pdf));

        if (extraFiles != null) {
            for (MultipartFile file : extraFiles) {
                if (file != null && !file.isEmpty() && file.getOriginalFilename() != null) {
                    helper.addAttachment(file.getOriginalFilename(), file);
                }
            }
        }

        mailSender.send(message);
        log.info("Dispatched invoice {} email to {}", inv.getInvoiceNo(), toEmail);
    }

    private String buildContact(CompanyProfile c) {
        String phone = c.getPhone() != null ? c.getPhone() : "";
        String email = c.getEmail() != null ? c.getEmail() : "";
        if (!phone.isEmpty() && !email.isEmpty()) return phone + "  •  " + email;
        return phone + email;
    }

    private String buildBankLine(CompanyProfile c) {
        if (c.getBankName() == null && c.getAccountNumber() == null) return "";
        return String.format("%s  |  A/C: %s  |  IFSC: %s  |  %s",
                c.getBankName() != null ? c.getBankName() : "",
                c.getAccountNumber() != null ? c.getAccountNumber() : "",
                c.getIfscCode() != null ? c.getIfscCode() : "",
                c.getBranch() != null ? c.getBranch() : "");
    }
}
