package com.jmddecor.billing.document;

import com.jmddecor.billing.challan.Challan;
import com.jmddecor.billing.creditnote.CreditNote;
import com.jmddecor.billing.invoice.Invoice;
import com.jmddecor.billing.wcc.WorkCompletionCertificate;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/convert")
@RequiredArgsConstructor
public class DocumentConversionController {

    private final DocumentConversionService conversionService;

    @PostMapping("/estimates/{id}/to-challan")
    public Challan estimateToChallan(@PathVariable String id) {
        return conversionService.estimateToChallan(id);
    }

    @PostMapping("/estimates/{id}/to-invoice")
    public Invoice estimateToInvoice(@PathVariable String id, Principal principal) {
        return conversionService.estimateToInvoice(id, principal != null ? principal.getName() : "SYSTEM");
    }

    @PostMapping("/challans/{id}/to-invoice")
    public Invoice challanToInvoice(@PathVariable String id, Principal principal) {
        return conversionService.challanToInvoice(id, principal != null ? principal.getName() : "SYSTEM");
    }

    @PostMapping("/challans/{id}/to-wcc")
    public WorkCompletionCertificate challanToWcc(@PathVariable String id) {
        return conversionService.challanToWcc(id);
    }

    @PostMapping("/invoices/{id}/to-credit-note")
    public CreditNote invoiceToCreditNote(@PathVariable String id) {
        return conversionService.invoiceToCreditNote(id);
    }

    @PostMapping("/invoices/{id}/to-wcc")
    public WorkCompletionCertificate invoiceToWcc(@PathVariable String id) {
        return conversionService.invoiceToWcc(id);
    }
}
