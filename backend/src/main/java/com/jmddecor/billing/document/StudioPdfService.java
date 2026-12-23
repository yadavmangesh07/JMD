package com.jmddecor.billing.document;

import com.jmddecor.billing.challan.Challan;
import com.jmddecor.billing.common.IndianNumberWords;
import com.jmddecor.billing.common.TaxCalculator;
import com.jmddecor.billing.company.CompanyProfile;
import com.jmddecor.billing.company.CompanyRepository;
import com.jmddecor.billing.creditnote.CreditNote;
import com.jmddecor.billing.estimate.Estimate;
import com.jmddecor.billing.invoice.Invoice;
import com.jmddecor.billing.wcc.WorkCompletionCertificate;
import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.net.URL;
import java.text.DecimalFormat;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Unified, modern architectural A4 PDF engine for ALL studio documents:
 * Invoices, Estimates, Delivery Challans, Credit Notes, and Work Completion Certificates.
 * Renders dynamic company branding, actual signature images, exact BigDecimal precision,
 * CGST+SGST vs IGST dynamic columns, and Indian Rupee/Paise words.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class StudioPdfService {

    private static final Color OBSIDIAN = new Color(18, 20, 27);
    private static final Color GOLD = new Color(196, 152, 71);
    private static final Color SOFT_BG = new Color(246, 245, 242);
    private static final Color BORDER = new Color(218, 214, 206);
    private static final Color MUTED = new Color(96, 100, 112);

    private static final Font F_DOC_TYPE = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, OBSIDIAN);
    private static final Font F_BRAND = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, OBSIDIAN);
    private static final Font F_SECTION = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 7.5f, GOLD);
    private static final Font F_LABEL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, MUTED);
    private static final Font F_BODY = FontFactory.getFont(FontFactory.HELVETICA, 8.5f, OBSIDIAN);
    private static final Font F_BODY_BOLD = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, OBSIDIAN);
    private static final Font F_SMALL = FontFactory.getFont(FontFactory.HELVETICA, 7.5f, MUTED);
    private static final Font F_TH = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 7.5f, Color.WHITE);
    private static final Font F_TOTAL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, Color.WHITE);

    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy").withZone(ZoneId.of("Asia/Kolkata"));
    private static final DecimalFormat MONEY = new DecimalFormat("#,##,##0.00");

    private final CompanyRepository companyRepository;

    public byte[] renderInvoice(Invoice inv) throws Exception {
        CompanyProfile company = loadCompany();
        return renderFinancialDocument(
                "TAX INVOICE",
                "Original for Recipient",
                company,
                inv.getInvoiceNo(),
                inv.getIssuedAt(),
                new String[][]{
                        {"PO Number", safe(inv.getPoNumber()), "PO Date", fmtDate(inv.getPoDate())},
                        {"Challan No", safe(inv.getChallanNo()), "Challan Date", fmtDate(inv.getChallanDate())},
                        {"E-Way Bill", safe(inv.getEwayBillNo()), "Transport", safe(inv.getTransportMode())},
                        {"Due Date", fmtDate(inv.getDueDate()), "Status", safe(inv.getStatus())}
                },
                inv.getClientName(), inv.getBillingAddress(), inv.getShippingAddress(),
                inv.getClientGst(), inv.getClientState(), inv.getClientStateCode(),
                inv.getItems(), inv.isInterState(),
                inv.getSubtotal(), inv.getCgstAmount(), inv.getSgstAmount(), inv.getIgstAmount(),
                inv.getTax(), inv.getRoundOff(), inv.getTotal(),
                "Certified that the particulars given above are true and correct and the amount indicated represents the price actually charged."
        );
    }

    public byte[] renderEstimate(Estimate est) throws Exception {
        CompanyProfile company = loadCompany();
        return renderFinancialDocument(
                "ESTIMATE / QUOTATION",
                est.getSubject() != null && !est.getSubject().isBlank() ? est.getSubject() : "Commercial Proposal",
                company,
                est.getEstimateNo(),
                est.getEstimateDate(),
                new String[][]{
                        {"Valid Until", fmtDate(est.getValidUntil()), "Attention", safe(est.getAttention())},
                        {"Status", safe(est.getStatus()), "Place of Supply", safe(est.getClientState())}
                },
                est.getClientName(), est.getBillingAddress(), est.getShippingAddress(),
                est.getClientGst(), est.getClientState(), est.getClientStateCode(),
                est.getItems(), est.isInterState(),
                est.getSubtotal(), est.getCgstAmount(), est.getSgstAmount(), est.getIgstAmount(),
                est.getTaxAmount(), est.getRoundOff(), est.getTotal(),
                est.getNotes() != null && !est.getNotes().isBlank()
                        ? est.getNotes()
                        : "This quotation is subject to standard project terms, site readiness, and material availability."
        );
    }

    public byte[] renderCreditNote(CreditNote cn) throws Exception {
        CompanyProfile company = loadCompany();
        return renderFinancialDocument(
                "CREDIT NOTE",
                "Original for Recipient",
                company,
                cn.getCreditNoteNo(),
                cn.getCreditNoteDate(),
                new String[][]{
                        {"Bill Ref No", safe(cn.getBillReferenceNo()), "Bill Ref Date", fmtDate(cn.getBillReferenceDate())},
                        {"PO Number", safe(cn.getPoNumber()), "PO Date", fmtDate(cn.getPoDate())},
                        {"SCN No", safe(cn.getScnNo()), "E-Way Bill", safe(cn.getEwayBillNo())},
                        {"Transport", safe(cn.getTransportMode()), "Reason", safe(cn.getReason())}
                },
                cn.getClientName(), cn.getBillingAddress(), cn.getShippingAddress(),
                cn.getClientGst(), cn.getClientState(), cn.getClientStateCode(),
                cn.getItems(), cn.isInterState(),
                cn.getSubtotal(), cn.getCgstAmount(), cn.getSgstAmount(), cn.getIgstAmount(),
                cn.getTaxAmount(), cn.getRoundOff(), cn.getTotalAmount(),
                "We declare that this Credit Note reflects the true adjustment value of goods/services described above."
        );
    }

    public byte[] renderChallan(Challan ch) throws Exception {
        CompanyProfile company = loadCompany();
        Document doc = new Document(PageSize.A4, 28, 28, 28, 28);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfWriter.getInstance(doc, out);
        doc.open();

        addHeader(doc, company, "DELIVERY CHALLAN", "Non-Commercial Dispatch Note");
        addMetaBar(doc, ch.getChallanNo(), ch.getChallanDate(), new String[][]{
                {"Order No", safe(ch.getOrderNo()), "Order Date", fmtDate(ch.getOrderDate())},
                {"Vehicle No", safe(ch.getVehicleNo()), "Transport", safe(ch.getTransportMode())},
                {"Contact / Site", safe(ch.getContactPerson()), "Status", safe(ch.getStatus())}
        });
        addSinglePartyBlock(doc, "CONSIGNEE / DELIVER TO", ch.getClientName(), ch.getClientAddress(),
                ch.getClientGst(), ch.getClientState(), ch.getClientStateCode());

        PdfPTable tbl = new PdfPTable(new float[]{0.6f, 4.4f, 1.4f, 1.4f, 1.1f, 1.1f});
        tbl.setWidthPercentage(100);
        tbl.setSpacingBefore(12);
        tbl.setHeaderRows(1);
        for (String h : new String[]{"#", "DESCRIPTION", "SIZE", "HSN", "UOM", "QTY"}) {
            tbl.addCell(headerCell(h, Element.ALIGN_CENTER));
        }
        int sr = 1;
        if (ch.getItems() != null) {
            for (DocumentLineItem i : ch.getItems()) {
                tbl.addCell(bodyCell(String.valueOf(sr++), Element.ALIGN_CENTER, F_BODY));
                tbl.addCell(bodyCell(safe(i.getDescription()), Element.ALIGN_LEFT, F_BODY_BOLD));
                tbl.addCell(bodyCell(safe(i.getSize()), Element.ALIGN_CENTER, F_BODY));
                tbl.addCell(bodyCell(safe(i.getHsnCode()), Element.ALIGN_CENTER, F_BODY));
                tbl.addCell(bodyCell(safe(i.getUom()), Element.ALIGN_CENTER, F_BODY));
                tbl.addCell(bodyCell(TaxCalculator.scaleQty(i.getQty()).toPlainString(), Element.ALIGN_RIGHT, F_BODY_BOLD));
            }
        }
        doc.add(tbl);

        if (ch.getNotes() != null && !ch.getNotes().isBlank()) {
            Paragraph notes = new Paragraph("Notes: " + ch.getNotes(), F_SMALL);
            notes.setSpacingBefore(12);
            doc.add(notes);
        }

        addDualSignatureFooter(doc, company, "RECEIVER'S SIGN & STAMP", "FOR " + safeUpper(company.getCompanyName()));
        doc.close();
        return out.toByteArray();
    }

    public byte[] renderWcc(WorkCompletionCertificate wcc) throws Exception {
        CompanyProfile company = loadCompany();
        Document doc = new Document(PageSize.A4, 28, 28, 28, 28);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfWriter.getInstance(doc, out);
        doc.open();

        addHeader(doc, company, "WORK COMPLETION CERTIFICATE", "Project Handover Verification");
        addMetaBar(doc, wcc.getRefNo(), wcc.getCertificateDate(), new String[][]{
                {"Store / Client", safe(wcc.getStoreName()), "GSTIN", safe(wcc.getGstin())},
                {"PO Number", safe(wcc.getPoNo()), "PO Date", fmtDate(wcc.getPoDate())},
                {"Project Location", safe(wcc.getProjectLocation()), "Vendor", safe(wcc.getCompanyName())}
        });

        PdfPTable tbl = new PdfPTable(new float[]{0.8f, 6.2f, 2f});
        tbl.setWidthPercentage(100);
        tbl.setSpacingBefore(14);
        tbl.setHeaderRows(1);
        for (String h : new String[]{"SR NO", "ACTIVITY / SCOPE OF WORK", "QTY / UNIT"}) {
            tbl.addCell(headerCell(h, Element.ALIGN_CENTER));
        }
        if (wcc.getItems() != null) {
            for (WorkCompletionCertificate.WccItem item : wcc.getItems()) {
                tbl.addCell(bodyCell(safe(item.getSrNo()), Element.ALIGN_CENTER, F_BODY));
                tbl.addCell(bodyCell(safe(item.getActivity()), Element.ALIGN_LEFT, F_BODY_BOLD));
                tbl.addCell(bodyCell(safe(item.getQty()), Element.ALIGN_CENTER, F_BODY));
            }
        }
        doc.add(tbl);

        Paragraph cert = new Paragraph(
                "\nCERTIFICATE OF COMPLETION\n\nI hereby certify that the works described above have been satisfactorily executed and completed in accordance with the specifications and purchase order terms.",
                F_BODY);
        cert.setSpacingBefore(18);
        cert.setLeading(14);
        doc.add(cert);

        Paragraph remarks = new Paragraph("\nRemarks: " + (wcc.getRemarks() != null && !wcc.getRemarks().isBlank() ? wcc.getRemarks() : "________________________________________________________________"), F_BODY);
        remarks.setSpacingBefore(10);
        doc.add(remarks);

        addDualSignatureFooter(doc, company, "STORE MANAGER SIGN & STAMP", "VENDOR SIGN & STAMP");
        doc.close();
        return out.toByteArray();
    }

    private byte[] renderFinancialDocument(
            String title,
            String subtitle,
            CompanyProfile company,
            String docNo,
            Instant docDate,
            String[][] metaRows,
            String clientName,
            String billingAddress,
            String shippingAddress,
            String clientGst,
            String clientState,
            String clientStateCode,
            List<DocumentLineItem> items,
            boolean interState,
            BigDecimal subtotal,
            BigDecimal cgst,
            BigDecimal sgst,
            BigDecimal igst,
            BigDecimal totalTax,
            BigDecimal roundOff,
            BigDecimal grandTotal,
            String declaration) throws Exception {

        Document doc = new Document(PageSize.A4, 24, 24, 24, 24);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfWriter.getInstance(doc, out);
        doc.open();

        addHeader(doc, company, title, subtitle);
        addMetaBar(doc, docNo, docDate, metaRows);
        addPartyPairBlock(doc, clientName, billingAddress,
                (shippingAddress != null && !shippingAddress.isBlank()) ? shippingAddress : billingAddress,
                clientGst, clientState, clientStateCode);

        // Items Table with exact UOM & GST%
        PdfPTable tbl = new PdfPTable(new float[]{0.5f, 3.6f, 1.0f, 0.75f, 0.75f, 1.1f, 1.25f, 0.75f, 1.3f});
        tbl.setWidthPercentage(100);
        tbl.setSpacingBefore(10);
        tbl.setHeaderRows(1);
        String[] headers = {"#", "DESCRIPTION", "HSN", "UOM", "QTY", "RATE", "TAXABLE", "GST%", "TOTAL"};
        int[] aligns = {Element.ALIGN_CENTER, Element.ALIGN_LEFT, Element.ALIGN_CENTER, Element.ALIGN_CENTER,
                Element.ALIGN_RIGHT, Element.ALIGN_RIGHT, Element.ALIGN_RIGHT, Element.ALIGN_RIGHT, Element.ALIGN_RIGHT};
        for (int i = 0; i < headers.length; i++) {
            tbl.addCell(headerCell(headers[i], aligns[i]));
        }

        int sr = 1;
        if (items != null) {
            for (DocumentLineItem item : items) {
                BigDecimal qty = item.getQty() == null ? BigDecimal.ZERO : item.getQty();
                BigDecimal rate = item.getRate() == null ? BigDecimal.ZERO : item.getRate();
                BigDecimal taxPct = item.getTaxRate() == null ? BigDecimal.ZERO : item.getTaxRate();
                BigDecimal taxable = TaxCalculator.scale(qty.multiply(rate));
                BigDecimal lineTax = TaxCalculator.scale(taxable.multiply(taxPct).divide(new BigDecimal("100"), 4, java.math.RoundingMode.HALF_UP));
                BigDecimal lineTotal = TaxCalculator.scale(taxable.add(lineTax));

                tbl.addCell(bodyCell(String.valueOf(sr++), Element.ALIGN_CENTER, F_BODY));
                tbl.addCell(bodyCell(safe(item.getDescription()), Element.ALIGN_LEFT, F_BODY_BOLD));
                tbl.addCell(bodyCell(safe(item.getHsnCode()), Element.ALIGN_CENTER, F_BODY));
                tbl.addCell(bodyCell(safe(item.getUom()), Element.ALIGN_CENTER, F_BODY));
                tbl.addCell(bodyCell(TaxCalculator.scaleQty(qty).toPlainString(), Element.ALIGN_RIGHT, F_BODY));
                tbl.addCell(bodyCell(MONEY.format(rate), Element.ALIGN_RIGHT, F_BODY));
                tbl.addCell(bodyCell(MONEY.format(taxable), Element.ALIGN_RIGHT, F_BODY));
                tbl.addCell(bodyCell(TaxCalculator.scaleQty(taxPct).toPlainString() + "%", Element.ALIGN_RIGHT, F_BODY));
                tbl.addCell(bodyCell(MONEY.format(lineTotal), Element.ALIGN_RIGHT, F_BODY_BOLD));
            }
        }
        doc.add(tbl);

        // Totals + Amount in words
        PdfPTable summary = new PdfPTable(new float[]{1.65f, 1.0f});
        summary.setWidthPercentage(100);
        summary.setSpacingBefore(10);

        PdfPCell wordsCell = new PdfPCell();
        wordsCell.setBorderColor(BORDER);
        wordsCell.setBackgroundColor(SOFT_BG);
        wordsCell.setPadding(10);
        wordsCell.addElement(new Paragraph("AMOUNT IN WORDS", F_SECTION));
        Paragraph pWords = new Paragraph(IndianNumberWords.toWords(grandTotal), F_BODY_BOLD);
        pWords.setSpacingBefore(4);
        wordsCell.addElement(pWords);
        Paragraph pType = new Paragraph(interState ? "Supply Type: Inter-State (IGST)" : "Supply Type: Intra-State (CGST + SGST)", F_SMALL);
        pType.setSpacingBefore(6);
        wordsCell.addElement(pType);
        summary.addCell(wordsCell);

        PdfPTable totalsInner = new PdfPTable(new float[]{1.1f, 1.0f});
        totalsInner.setWidthPercentage(100);
        addTotalRow(totalsInner, "Taxable Subtotal", "₹ " + MONEY.format(zero(subtotal)));
        if (interState) {
            addTotalRow(totalsInner, "IGST", "₹ " + MONEY.format(zero(igst)));
        } else {
            addTotalRow(totalsInner, "CGST", "₹ " + MONEY.format(zero(cgst)));
            addTotalRow(totalsInner, "SGST", "₹ " + MONEY.format(zero(sgst)));
        }
        if (roundOff != null && roundOff.signum() != 0) {
            addTotalRow(totalsInner, "Round Off", "₹ " + MONEY.format(roundOff));
        }

        PdfPCell grandLabel = new PdfPCell(new Phrase("GRAND TOTAL", F_TH));
        grandLabel.setBackgroundColor(OBSIDIAN);
        grandLabel.setBorderColor(OBSIDIAN);
        grandLabel.setPadding(8);
        grandLabel.setVerticalAlignment(Element.ALIGN_MIDDLE);
        totalsInner.addCell(grandLabel);

        PdfPCell grandVal = new PdfPCell(new Phrase("₹ " + MONEY.format(zero(grandTotal)), F_TOTAL));
        grandVal.setBackgroundColor(OBSIDIAN);
        grandVal.setBorderColor(OBSIDIAN);
        grandVal.setHorizontalAlignment(Element.ALIGN_RIGHT);
        grandVal.setPadding(8);
        totalsInner.addCell(grandVal);

        PdfPCell totalsWrap = new PdfPCell(totalsInner);
        totalsWrap.setPadding(0);
        totalsWrap.setBorderColor(BORDER);
        summary.addCell(totalsWrap);
        doc.add(summary);

        // Bank + Declaration + Signature
        PdfPTable footer = new PdfPTable(new float[]{1.65f, 1.0f});
        footer.setWidthPercentage(100);
        footer.setSpacingBefore(12);

        PdfPCell left = new PdfPCell();
        left.setBorderColor(BORDER);
        left.setPadding(10);
        left.addElement(new Paragraph("BANK DETAILS", F_SECTION));
        left.addElement(new Paragraph(safe(company.getBankName()) + "  •  A/C: " + safe(company.getAccountNumber()), F_BODY_BOLD));
        left.addElement(new Paragraph("IFSC: " + safe(company.getIfscCode()) + "  •  Branch: " + safe(company.getBranch()), F_SMALL));
        Paragraph decl = new Paragraph("Declaration: " + declaration, F_SMALL);
        decl.setSpacingBefore(8);
        left.addElement(decl);
        footer.addCell(left);

        PdfPCell right = new PdfPCell();
        right.setBorderColor(BORDER);
        right.setPadding(10);
        right.setHorizontalAlignment(Element.ALIGN_CENTER);
        right.setVerticalAlignment(Element.ALIGN_BOTTOM);
        Paragraph forComp = new Paragraph("For " + safeUpper(company.getCompanyName()), F_BODY_BOLD);
        forComp.setAlignment(Element.ALIGN_CENTER);
        right.addElement(forComp);
        Image sig = loadImage(company.getSignatureUrl(), false);
        if (sig != null) {
            sig.scaleToFit(90, 36);
            sig.setAlignment(Element.ALIGN_CENTER);
            sig.setSpacingBefore(6);
            sig.setSpacingAfter(4);
            right.addElement(sig);
        } else {
            right.addElement(new Paragraph("\n\n", F_BODY));
        }
        Paragraph auth = new Paragraph("Authorised Signatory", F_SMALL);
        auth.setAlignment(Element.ALIGN_CENTER);
        right.addElement(auth);
        footer.addCell(right);

        doc.add(footer);
        doc.close();
        return out.toByteArray();
    }

    private void addHeader(Document doc, CompanyProfile company, String docType, String subtitle) throws Exception {
        PdfPTable t = new PdfPTable(new float[]{1.9f, 1.1f});
        t.setWidthPercentage(100);

        PdfPCell left = new PdfPCell();
        left.setBorder(Rectangle.BOTTOM);
        left.setBorderWidthBottom(2f);
        left.setBorderColorBottom(GOLD);
        left.setPaddingBottom(10);

        Image logo = loadImage(company.getLogoUrl(), true);
        if (logo != null) {
            logo.scaleToFit(120, 38);
            left.addElement(logo);
        }
        Paragraph name = new Paragraph(safeUpper(company.getCompanyName()), F_BRAND);
        name.setSpacingBefore(logo != null ? 4 : 0);
        left.addElement(name);
        left.addElement(new Paragraph(safe(company.getAddress()) + (company.getPincode() != null ? " - " + company.getPincode() : ""), F_SMALL));
        left.addElement(new Paragraph("GSTIN: " + safe(company.getGstin()) + "  |  UDYAM: " + safe(company.getUdyamRegNo()), F_SMALL));
        left.addElement(new Paragraph(safe(company.getPhone()) + "  |  " + safe(company.getEmail()), F_SMALL));
        t.addCell(left);

        PdfPCell right = new PdfPCell();
        right.setBorder(Rectangle.BOTTOM);
        right.setBorderWidthBottom(2f);
        right.setBorderColorBottom(OBSIDIAN);
        right.setPaddingBottom(10);
        right.setVerticalAlignment(Element.ALIGN_BOTTOM);
        Paragraph pType = new Paragraph(docType, F_DOC_TYPE);
        pType.setAlignment(Element.ALIGN_RIGHT);
        right.addElement(pType);
        Paragraph pSub = new Paragraph(subtitle, F_SMALL);
        pSub.setAlignment(Element.ALIGN_RIGHT);
        right.addElement(pSub);
        t.addCell(right);
        doc.add(t);
    }

    private void addMetaBar(Document doc, String docNo, Instant docDate, String[][] extraRows) throws Exception {
        PdfPTable t = new PdfPTable(new float[]{1.1f, 1.4f, 1.1f, 1.4f});
        t.setWidthPercentage(100);
        t.setSpacingBefore(8);
        addKvRow(t, "Document No", safe(docNo), "Date", fmtDate(docDate), true);
        for (String[] row : extraRows) {
            addKvRow(t, row[0], row[1], row[2], row[3], false);
        }
        doc.add(t);
    }

    private void addKvRow(PdfPTable t, String l1, String v1, String l2, String v2, boolean highlight) {
        Color bg = highlight ? SOFT_BG : Color.WHITE;
        t.addCell(kvCell(l1, F_LABEL, bg));
        t.addCell(kvCell(v1, highlight ? F_BODY_BOLD : F_BODY, bg));
        t.addCell(kvCell(l2, F_LABEL, bg));
        t.addCell(kvCell(v2, highlight ? F_BODY_BOLD : F_BODY, bg));
    }

    private PdfPCell kvCell(String text, Font f, Color bg) {
        PdfPCell c = new PdfPCell(new Phrase(text, f));
        c.setBackgroundColor(bg);
        c.setBorderColor(BORDER);
        c.setPadding(5);
        return c;
    }

    private void addPartyPairBlock(Document doc, String name, String billAddr, String shipAddr, String gst, String state, String code) throws Exception {
        PdfPTable t = new PdfPTable(new float[]{1f, 1f});
        t.setWidthPercentage(100);
        t.setSpacingBefore(8);
        t.addCell(partyCell("BILLED TO", name, billAddr, gst, state, code));
        t.addCell(partyCell("SHIPPED TO", name, shipAddr, gst, state, code));
        doc.add(t);
    }

    private void addSinglePartyBlock(Document doc, String heading, String name, String addr, String gst, String state, String code) throws Exception {
        PdfPTable t = new PdfPTable(1);
        t.setWidthPercentage(100);
        t.setSpacingBefore(8);
        t.addCell(partyCell(heading, name, addr, gst, state, code));
        doc.add(t);
    }

    private PdfPCell partyCell(String heading, String name, String addr, String gst, String state, String code) {
        PdfPCell c = new PdfPCell();
        c.setBorderColor(BORDER);
        c.setPadding(8);
        c.addElement(new Paragraph(heading, F_SECTION));
        Paragraph pName = new Paragraph(safe(name), F_BODY_BOLD);
        pName.setSpacingBefore(2);
        c.addElement(pName);
        c.addElement(new Paragraph(safe(addr), F_BODY));
        Paragraph pMeta = new Paragraph("GSTIN: " + safe(gst) + "  |  State: " + safe(state) + " (" + safe(code) + ")", F_SMALL);
        pMeta.setSpacingBefore(4);
        c.addElement(pMeta);
        return c;
    }

    private void addDualSignatureFooter(Document doc, CompanyProfile company, String leftTitle, String rightTitle) throws Exception {
        PdfPTable t = new PdfPTable(new float[]{1f, 1f});
        t.setWidthPercentage(100);
        t.setSpacingBefore(36);

        PdfPCell l = new PdfPCell();
        l.setBorder(Rectangle.TOP);
        l.setBorderColorTop(BORDER);
        l.setPaddingTop(8);
        l.addElement(new Paragraph(leftTitle, F_BODY_BOLD));
        t.addCell(l);

        PdfPCell r = new PdfPCell();
        r.setBorder(Rectangle.TOP);
        r.setBorderColorTop(BORDER);
        r.setPaddingTop(8);
        Paragraph rp = new Paragraph(rightTitle, F_BODY_BOLD);
        rp.setAlignment(Element.ALIGN_RIGHT);
        r.addElement(rp);
        t.addCell(r);
        doc.add(t);
    }

    private PdfPCell headerCell(String text, int align) {
        PdfPCell c = new PdfPCell(new Phrase(text, F_TH));
        c.setBackgroundColor(OBSIDIAN);
        c.setBorderColor(OBSIDIAN);
        c.setHorizontalAlignment(align);
        c.setVerticalAlignment(Element.ALIGN_MIDDLE);
        c.setPadding(6);
        return c;
    }

    private PdfPCell bodyCell(String text, int align, Font f) {
        PdfPCell c = new PdfPCell(new Phrase(text, f));
        c.setBorderColor(BORDER);
        c.setHorizontalAlignment(align);
        c.setVerticalAlignment(Element.ALIGN_MIDDLE);
        c.setPadding(5);
        return c;
    }

    private void addTotalRow(PdfPTable t, String label, String val) {
        PdfPCell l = new PdfPCell(new Phrase(label, F_BODY));
        l.setBorderColor(BORDER);
        l.setPadding(5);
        t.addCell(l);
        PdfPCell v = new PdfPCell(new Phrase(val, F_BODY_BOLD));
        v.setBorderColor(BORDER);
        v.setHorizontalAlignment(Element.ALIGN_RIGHT);
        v.setPadding(5);
        t.addCell(v);
    }

    private CompanyProfile loadCompany() {
        return companyRepository.findById(CompanyProfile.SINGLETON_ID)
                .orElseGet(() -> CompanyProfile.builder().companyName("JMD DÉCOR").state("Maharashtra").stateCode("27").build());
    }

    private Image loadImage(String url, boolean fallbackToBundledLogo) {
        if (url != null && !url.isBlank() && (url.startsWith("http://") || url.startsWith("https://"))) {
            try {
                return Image.getInstance(new URL(url));
            } catch (Exception ex) {
                log.debug("Could not load remote image {}: {}", url, ex.getMessage());
            }
        }
        if (fallbackToBundledLogo) {
            try {
                URL res = getClass().getResource("/logo.png");
                if (res != null) return Image.getInstance(res);
            } catch (Exception ignored) {}
        }
        return null;
    }

    private BigDecimal zero(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }

    private String safe(String v) {
        return (v == null || v.isBlank()) ? "—" : v;
    }

    private String safeUpper(String v) {
        return (v == null || v.isBlank()) ? "JMD DÉCOR" : v.toUpperCase();
    }

    private String fmtDate(Instant v) {
        return v == null ? "—" : DATE_FMT.format(v);
    }
}
