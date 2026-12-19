/* CV als vector-PDF, client-side gegenereerd. jsPDF wordt pas geladen bij de klik. */
import { SKILLS, EMAIL } from "../data.js";

let jsPdfPromise = null;
function loadJsPDF() {
  if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  if (!jsPdfPromise) {
    jsPdfPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = new URL("../../vendor/jspdf.umd.min.js", import.meta.url).href;
      s.onload = () => resolve(window.jspdf.jsPDF);
      s.onerror = () => { jsPdfPromise = null; reject(new Error("jsPDF kon niet geladen worden")); };
      document.head.appendChild(s);
    });
  }
  return jsPdfPromise;
}

export async function downloadCV() {
  const jsPDF = await loadJsPDF();
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const CW = W - M * 2;
  let y = M + 20;

  const accentHex = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3b82f6";
  const n = parseInt(accentHex.replace("#", ""), 16);
  const ACC = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const DARK = [12, 16, 24];
  const GRAY = [90, 99, 112];

  // header band
  doc.setFillColor(...DARK);
  doc.rect(0, 0, W, 138, "F");
  doc.setFillColor(...ACC);
  doc.rect(0, 138, W, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(30);
  doc.setTextColor(255, 255, 255);
  doc.text("ARYAN IMANIPOUR", M, y + 14);
  doc.setFont("courier", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(...ACC);
  doc.text("> Infrastructure & Security · Trainee Cyber Security", M, y + 36);
  doc.setTextColor(180, 188, 200);
  doc.setFontSize(9);
  doc.text(`${EMAIL}  |  linkedin.com/in/aryan-imanipour  |  imanipour.nl`, M, y + 54);
  y = 168;

  const para = (str, size = 9.5, color = GRAY, lh = 13.5) => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(size); doc.setTextColor(...color);
    doc.splitTextToSize(str, CW).forEach((l) => { doc.text(l, M, y); y += lh; });
  };
  const heading = (str) => {
    y += 12;
    doc.setFont("courier", "bold"); doc.setFontSize(9); doc.setTextColor(...ACC);
    doc.text(`// ${str.toUpperCase()}`, M, y);
    doc.setDrawColor(225, 228, 233); doc.setLineWidth(0.6);
    doc.line(M + doc.getTextWidth(`// ${str.toUpperCase()}`) + 10, y - 3, W - M, y - 3);
    y += 16;
  };
  const sub = (title, right) => {
    doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...DARK);
    doc.text(title, M, y);
    if (right) { doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...GRAY); doc.text(right, W - M, y, { align: "right" }); }
    y += 14;
  };

  heading("Profiel");
  para("IT'er met focus op infrastructuur, security en kostenoptimalisatie. Bewezen in het veilig en efficiënt inrichten van complexe infrastructuur via strategisch advies en procesverbetering. Combineert technische diepgang met een zakelijke blik op veiligheid: geen security om de security, maar oplossingen die aantoonbaar risico verlagen en kosten besparen.");

  heading("Ervaring");
  sub("Trainee Cyber Security · Kadaster", "sinds okt 2026");
  para("Cyber security traineeship binnen een grote publieke organisatie.");
  y += 4;
  sub("Adviesrapport Back-up Security · Belastingdienst");
  para("Strategisch en technisch advies ter voorkoming van ongeautoriseerde toegang tot back-updata. Diepgaande analyse met technische én procesmatige oplossingen, meerdere scenario's met impact-analyses, vertaald naar besluitvormingsklaar advies voor management.");
  y += 4;
  sub("Enterprise Log Routing & Kostenoptimalisatie");
  para("Herontwerp van de log-infrastructuur met een routeringslaag tussen bron en analyseplatform: alle logs naar goedkope objectopslag, alleen security-incidenten naar het SIEM/SOC. Resultaat: 17× goedkoper, volledige compliance en scherpere alerting.");

  heading("Opleiding");
  sub("HBO-ICT, Infrastructure & Security Management", "HAN");
  para("Cloud, DevOps & Security · Enterprise Infrastructuur & Netwerken (HA) · Technical Research & Auditing · Security by Design & SecDevOps.");

  heading("Skills");
  const colW = CW / 2;
  doc.setFontSize(9.5);
  SKILLS.forEach((s, i) => {
    const col = i % 2;
    if (col === 0 && i > 0) y += 15;
    const x = M + col * colW;
    doc.setFillColor(...ACC);
    doc.rect(x, y - 6, 4, 4, "F");
    doc.setFont("helvetica", "normal"); doc.setTextColor(...DARK);
    doc.text(s.name, x + 10, y, { maxWidth: colW - 16 });
  });
  y += 24;

  doc.setFont("helvetica", "italic"); doc.setFontSize(10); doc.setTextColor(...GRAY);
  doc.text("\u201CSecurity is \u00E9\u00E9n grote puzzel. En die los ik graag op.\u201D", M, Math.min(y + 10, H - 60));

  doc.setFont("courier", "normal"); doc.setFontSize(7.5); doc.setTextColor(170, 176, 186);
  doc.text(`generated client-side @ imanipour.nl · ${new Date().toISOString().slice(0, 10)}`, M, H - 28);

  doc.save("Aryan_Imanipour_CV.pdf");
}
