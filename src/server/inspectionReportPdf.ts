/** Private PDF bytes only: no URLs, HTML execution, network requests or public files. */
import path from "node:path";
import { existsSync } from "node:fs";
import { fail, WorkOrderError } from "./inspectionWorkOrders";
import { REPORT_FIELDS, REPORT_RESULTS } from "../shared/inspectionReports";
type Row = Record<string, any>;
const active = new Set<string>();
let total = 0;
export async function withReportPdf<T>(
  userId: string,
  fn: () => Promise<T>,
): Promise<T> {
  if (active.has(userId) || total >= 2)
    fail(429, "Rapor PDF üretimi sürüyor. Bitince tekrar deneyin.");
  active.add(userId);
  total++;
  try {
    return await fn();
  } finally {
    active.delete(userId);
    total--;
  }
}
export async function renderReportPdf(
  snapshot: Row,
  kind: "preview" | "submitted" | "approved",
  approval?: { actor: string; at: string; note: string },
): Promise<Buffer> {
  const { default: PDFDocument } = await import("pdfkit");
  const font = path.join(process.cwd(), "assets/fonts/DejaVuSans.ttf"),
    bold = path.join(process.cwd(), "assets/fonts/DejaVuSans-Bold.ttf");
  if (!existsSync(font) || !existsSync(bold))
    fail(
      503,
      "Türkçe PDF fontları eksik; deployment assets/fonts klasörünü kontrol edin.",
    );
  return new Promise((resolve, reject) => {
    const d = new PDFDocument({
      size: "A4",
      margins: { top: 58, bottom: 54, left: 42, right: 42 },
      bufferPages: true,
      info: {
        Title:
          (snapshot.test_only ? "TEST ONLY / DEMO · " : "") +
          (snapshot.content.title || "Gözetim Raporu"),
        Author: snapshot.test_only
          ? "TEST ONLY / DEMO"
          : "EXIMERA Gözetim Portalı",
        CreationDate: new Date(snapshot.captured_at),
      },
    });
    const chunks: Buffer[] = [];
    let bytes = 0,
      pages = 0,
      ended = false;
    d.on("data", (b: Buffer) => {
      bytes += b.length;
      if (bytes > 8 * 1024 * 1024) {
        d.destroy();
        if (!ended) {
          ended = true;
          reject(new WorkOrderError(413, "PDF 8 MB sınırını aşıyor."));
        }
      } else chunks.push(b);
    });
    d.on("error", reject);
    d.on("end", () => {
      if (!ended) {
        ended = true;
        resolve(Buffer.concat(chunks));
      }
    });
    try {
      d.registerFont("regular", font).registerFont("bold", bold);
      d.font("regular");
      const banner = () => {
        if (++pages > 200)
          fail(413, "PDF 200 sayfa sınırını aşıyor; sessiz kesme yapılmaz.");
        const x = d.x,
          y = d.y;
        d.save()
          .rect(0, 0, d.page.width, 42)
          .fill(snapshot.test_only ? "#991b1b" : "#172554");
        const status =
          kind === "approved"
            ? snapshot.test_only
              ? "DEMO ONAY ALIŞTIRMASI / NOT A REAL APPROVAL"
              : "EXIMERA · ONAY KARARI KAYITLI / APPROVAL RECORDED"
            : kind === "preview"
              ? "TASLAK · ONAYSIZ / DRAFT · UNAPPROVED"
              : "İNCELEME KOPYASI · ONAYSIZ / REVIEW COPY · UNAPPROVED";
        d.font("bold")
          .fillColor("white")
          .fontSize(snapshot.test_only ? 8 : 10);
        if (snapshot.test_only) {
          d.text("TEST ONLY / DEMO — NOT A REAL INSPECTION REPORT", 42, 8, {
            width: d.page.width - 84,
            lineBreak: false,
          });
          d.text(status, 42, 23, {
            width: d.page.width - 84,
            lineBreak: false,
          });
        } else
          d.text(status, 42, 16, {
            width: d.page.width - 84,
            lineBreak: false,
          });
        d.restore();
        d.font("regular").fillColor("#172554");
        d.x = x;
        d.y = y;
      };
      d.on("pageAdded", banner);
      banner();
      function section(title: string, value: unknown) {
        if (d.y > 710) d.addPage();
        d.moveDown(0.5)
          .font("bold")
          .fontSize(11)
          .fillColor("#172554")
          .text(title, { continued: false });
        d.moveDown(0.25)
          .font("regular")
          .fontSize(9)
          .fillColor("#1e293b")
          .text(String(value ?? "—") || "—", { lineGap: 2 });
      }
      section(snapshot.content.title, "EXIMERA · Gözetim / Inspection");
      section(
        "Rapor / Report",
        `${snapshot.report_no} · v${snapshot.version} · ${snapshot.content.report_language}\nİş emri / Work order: ${snapshot.sources.workOrder.wo_no}\nFirma / Company: ${snapshot.sources.workOrder.company_name}\nSnapshot UTC: ${snapshot.captured_at}\nHazırlayan oturum / Prepared by: ${snapshot.prepared_by}\nSunan oturum / Submitted by: ${snapshot.submitted_by || "SUNULMADI / NOT SUBMITTED"}`,
      );
      if (snapshot.test_only)
        section(
          "TEST ONLY / DEMO",
          "Sentetik eğitim senaryosudur. Gerçek numune, ölçüm, test, akreditasyon veya insan onayı iddiası değildir. Demo içindeki onay adımı yalnız iş akışı alıştırmasıdır. NOT FOR REAL BUSINESS USE.",
        );
      const en: Record<string, string> = {
        title: "Report title",
        surveyor: "Surveyor / author",
        inspection_type: "Inspection type",
        inspection_date: "Actual inspection date UTC",
        location: "Location",
        commodity: "Commodity",
        quantity_text: "Declared quantity (verbatim)",
        inspected_quantity: "Inspected quantity (verbatim)",
        scope_summary: "Scope",
        methodology: "Methodology",
        standards: "Standards / references",
        equipment: "Equipment / calibration declarations",
        observations: "Observations / findings",
        conclusion: "Human assessment / conclusion",
        limitations: "Limitations / exceptions",
      };
      for (const [key, label] of Object.entries(REPORT_FIELDS))
        if (key !== "title")
          section(
            snapshot.content.report_language === "en" ? en[key] : label,
            snapshot.content[key],
          );
      section(
        "İnsan değerlendirmesi / Human verdict",
        REPORT_RESULTS[snapshot.content.result] || snapshot.content.result,
      );
      if (approval)
        section(
          "EXIMERA onay kaydı / Approval record",
          `${approval.actor} · ${approval.at}\n${approval.note}\nBu kayıt ıslak/e-imzalı sertifika değildir. This portal record is not a wet or qualified electronic signature.`,
        );
      section(
        "Beyan sınırları / Declaration limits",
        "Laboratuvar ve akreditasyon alanları kaynak kullanıcı beyanlarıdır; EXIMERA rapor onayı ayrı bir akreditasyon teyidi değildir. PDF kaynak snapshotını gösterir; eklerin orijinalleri yalnız yetkili portal indirmesiyle alınır. Eski/geri alınmış sürümler güncel onay yerine kullanılamaz. / Source declarations are not automatically verified accreditation. Original evidence requires authorized portal access. Check current approval status in the portal.",
      );
      section("İçerik / Source SHA-256", snapshot.source_sha256);
      d.addPage();
      section(
        "Kaynak kayıt eki / Source record annex",
        "Aşağıdaki değerler kaynak kayıtlardan aynen alınmıştır; uygunluk otomatik hesaplanmamıştır. Void/superseded alanları geçmişi gösterir, geçerli yeni ölçüm oluşturmaz. / Verbatim source records; no automatic conformity determination.",
      );
      for (const [key, value] of Object.entries(snapshot.sources)) {
        section(
          key,
          Array.isArray(value) ? `${value.length} kayıt / records` : "",
        );
        if (Array.isArray(value)) {
          for (const [index, row] of value.entries())
            section(`${key} #${index + 1}`, JSON.stringify(row, null, 2));
        } else section(key, JSON.stringify(value, null, 2));
      }
      const range = d.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        d.switchToPage(i);
        d.font("regular")
          .fontSize(8)
          .fillColor("#475569")
          .text(
            `${snapshot.report_no} · v${snapshot.version} · ${i + 1}/${range.count} · ${(snapshot.test_only ? "TEST ONLY · " : "") + (kind === "approved" ? "Onay kaydı / Approval record" : "ONAYSIZ / UNAPPROVED")}`,
            42,
            d.page.height - 35,
            { width: d.page.width - 84, lineBreak: false, align: "center" },
          );
      }
      d.end();
    } catch (e) {
      d.destroy();
      if (!ended) {
        ended = true;
        reject(e);
      }
    }
  });
}
