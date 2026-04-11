import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";

const labels = {
  subhanallah: "سبحان الله",
  alhamdulillah: "الحمد لله",
  allahuakbar: "الله أكبر"
};

function stripMurhumPrefix(fullName) {
  const s = String(fullName || "").trim();
  return s.replace(/^المرحوم\s+/u, "").trim() || s;
}

export default function MemorialPage() {
  const { id } = useParams();
  const mainRef = useRef(null);
  const [data, setData] = useState(null);
  const [duaText, setDuaText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bgEnabled, setBgEnabled] = useState(false);

  const pageLink = useMemo(() => window.location.href, [id]);

  useEffect(() => {
    async function fetchMemorial() {
      try {
        setLoading(true);
        const res = await fetch(`/api/sadaqa/${id}`);
        if (!res.ok) throw new Error("تعذر تحميل الصفحة");
        const body = await res.json();
        setData(body);
        setError("");
      } catch (err) {
        setError("تعذر تحميل صفحة الصدقة الجارية");
      } finally {
        setLoading(false);
      }
    }

    fetchMemorial();
  }, [id]);

  useEffect(() => {
    async function registerVisit() {
      await fetch(`/api/sadaqa/${id}/visit`, { method: "POST" });
    }
    registerVisit();
  }, [id]);

  async function addTasbeeh(zikrKey) {
    const res = await fetch(`/api/sadaqa/${id}/tasbeeh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ zikrKey })
    });
    if (!res.ok) return;

    const body = await res.json();
    setData((prev) => ({ ...prev, ...body }));
  }

  async function markDuaRead(duaId) {
    const res = await fetch(`/api/sadaqa/${id}/dua/read`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duaId })
    });
    if (!res.ok) return;

    const updated = await res.json();
    setData((prev) => ({
      ...prev,
      duas: prev.duas.map((item) => (item.id === updated.id ? updated : item))
    }));
  }

  async function addNewDua(e) {
    e.preventDefault();
    if (!duaText.trim()) return;

    const res = await fetch(`/api/sadaqa/${id}/dua/add`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: duaText })
    });

    if (!res.ok) return;
    const created = await res.json();
    setData((prev) => ({ ...prev, duas: [created, ...prev.duas] }));
    setDuaText("");
  }

  async function copyText(text) {
    await navigator.clipboard.writeText(text);
  }

  function startSadaqa() {
    mainRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  function goToDua() {
    document.getElementById("قسم-الأدعية")?.scrollIntoView({ behavior: "smooth" });
  }

  async function copyLink() {
    await navigator.clipboard.writeText(pageLink);
  }

  if (loading) return <div className="state-box">جاري تحميل الصفحة المباركة...</div>;
  if (error || !data) return <div className="state-box">{error || "الصفحة غير متاحة"}</div>;

  const whatsAppLink = `https://wa.me/?text=${encodeURIComponent(`صدقة جارية للمرحوم - ${pageLink}`)}`;
  const deceasedNameLine = stripMurhumPrefix(data.name);

  return (
    <div className="page" dir="rtl">
      <section className="hero">
        <div className="hero-overlay" />
        <div className="hero-card fade-in">
          <div className="portrait-shell">
            <img src={data.image} alt={data.name} className="portrait" />
          </div>
          <p className="hero-epithet">المرحوم</p>
          <h1 className="hero-name">{deceasedNameLine}</h1>
          <p className="hero-dua">{data.mainDua}</p>
          <div className="hero-actions">
            <button className="main-btn" onClick={startSadaqa}>ابدأ الصدقة الجارية</button>
            <button className="ghost-btn" onClick={goToDua}>الدعاء للمتوفي</button>
          </div>
        </div>
      </section>

      <main ref={mainRef} className="content fade-in">
        <section className="panel">
          <h2>الأذكار</h2>
          <div className="grid">
            {Object.entries(data.tasbeehCounters).map(([key, value]) => (
              <article className="card" key={key}>
                <h3>{labels[key]}</h3>
                <p className="metric">{value}</p>
                <button onClick={() => addTasbeeh(key)}>تسبيح</button>
              </article>
            ))}
          </div>
          <p className="total">إجمالي التسبيح: {data.totalHasanat}</p>
        </section>

        <section className="panel" id="قسم-الأدعية">
          <h2>الأدعية</h2>
          <form className="dua-form" onSubmit={addNewDua}>
            <input
              value={duaText}
              onChange={(e) => setDuaText(e.target.value)}
              placeholder="أضف دعاء جديدًا"
            />
            <button type="submit">إضافة دعاء</button>
          </form>

          <div className="grid">
            {data.duas.map((dua) => (
              <article className="card" key={dua.id}>
                <p className="dua-text">{dua.text}</p>
                <p className="tiny">عدد مرات القراءة: {dua.readCount}</p>
                <div className="inline-actions">
                  <button onClick={() => copyText(dua.text)}>نسخ</button>
                  <button onClick={() => markDuaRead(dua.id)}>تمت القراءة</button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>القرآن</h2>
          <div className="grid">
            {data.quran.map((surah) => (
              <article className="card" key={surah.id}>
                <h3>{surah.title}</h3>
                {surah.reciter ? (
                  <p className="tiny">{surah.reciter}</p>
                ) : null}
                <audio controls src={surah.audio} preload="metadata" />
              </article>
            ))}
          </div>

          <div className="toggle-row">
            <label htmlFor="صوت-خلفي">تفعيل تلاوة خلفية</label>
            <input
              id="صوت-خلفي"
              type="checkbox"
              checked={bgEnabled}
              onChange={() => setBgEnabled((prev) => !prev)}
            />
          </div>
          {bgEnabled ? (
            <audio controls autoPlay loop src={data.quran[0].audio} className="bg-player" />
          ) : null}
        </section>

        <section className="panel">
          <h2>مشاركة</h2>
          <div className="inline-actions">
            <button onClick={copyLink}>نسخ رابط</button>
            <a href={whatsAppLink} target="_blank" rel="noreferrer">
              مشاركة واتساب
            </a>
          </div>
        </section>
      </main>

      <footer className="page-footer">
        <span className="copy-mark">©</span> Mohamed Rady
      </footer>
    </div>
  );
}
