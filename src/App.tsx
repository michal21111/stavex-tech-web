import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, Check, Copy, MapPin, Phone, RotateCcw } from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { DrillCrownScene, type WallMaterial } from '@/components/DrillCrownScene';
import stavexLogo from '@/assets/stavex-logo.png';

const phone = '+420601345409';
const phoneDisplay = '+420 601 345 409';

function BrandLogo({ className = 'brand-logo' }: { className?: string }) {
  return (
    <img
      src={stavexLogo}
      alt="Stavex Tech s.r.o."
      className={className}
      width={168}
      height={56}
      decoding="async"
    />
  );
}

function App() {
  const [material, setMaterial] = useState<WallMaterial>('beton');
  const [form, setForm] = useState({
    obec: '',
    material: '',
    count: '',
    diameter: '',
    thickness: '',
  });
  const [message, setMessage] = useState('');
  const [manuallyEdited, setManuallyEdited] = useState(false);
  const [copied, setCopied] = useState(false);

  const generatedMessage = useMemo(() => {
    const lines = ['Dobrý den, mám zájem o diamantové jádrové vrtání.'];
    if (form.obec.trim()) lines.push(`Obec: ${form.obec.trim()}`);
    if (form.material) lines.push(`Materiál: ${form.material}`);
    if (form.count.trim()) lines.push(`Počet otvorů: ${form.count.trim()}`);
    if (form.diameter.trim()) lines.push(`Průměr otvoru: ${form.diameter.trim()} mm`);
    if (form.thickness.trim()) lines.push(`Tloušťka stěny: ${form.thickness.trim()} cm`);
    lines.push('Prosím o domluvu ceny a termínu. Děkuji.');
    return lines.join('\n');
  }, [form]);

  useEffect(() => {
    if (!manuallyEdited) {
      setMessage(generatedMessage);
    }
  }, [generatedMessage, manuallyEdited]);

  const updateForm = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const activeMessage = message || generatedMessage;
  const smsHref = `sms:${phone}?body=${encodeURIComponent(activeMessage)}`;

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(activeMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      const area = document.querySelector<HTMLTextAreaElement>('#request-message');
      if (area) {
        area.focus();
        area.select();
        try {
          document.execCommand('copy');
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2600);
          return;
        } catch {
          // Selection remains highlighted for manual copy
        }
      }
      setCopied(false);
    }
  };

  return (
    <ErrorBoundary resetKey="/">
      <>
        <a className="skip-link" href="#domu">
          Přeskočit na obsah
        </a>

        <header className="site-header">
          <div className="wrap header-inner">
            <a className="brand" href="#domu" aria-label="Stavex Tech s.r.o. – úvod" data-testid="link-brand">
              <BrandLogo />
            </a>

            <nav className="nav-links" aria-label="Hlavní navigace">
              <a href="#sluzby" data-testid="nav-sluzby">
                Prostupy
              </a>
              <a href="#postup" data-testid="nav-postup">
                Postup
              </a>
              <a href="#oblast" data-testid="nav-oblast">
                Oblast
              </a>
              <a href="#poptavka" data-testid="nav-poptavka">
                Poptávka
              </a>
              <a href="#faq" data-testid="nav-faq">
                Otázky
              </a>
            </nav>

            <a className="header-call" href={`tel:${phone}`} data-testid="link-header-call">
              {phoneDisplay}
            </a>
          </div>

          <nav className="mobile-subnav" aria-label="Rychlá navigace po stránce">
            <a href="#sluzby">Prostupy</a>
            <a href="#postup">Postup</a>
            <a href="#oblast">Oblast</a>
            <a href="#poptavka">Poptávka</a>
            <a href="#faq">Otázky</a>
          </nav>
        </header>

        <main id="domu">
          <section className="hero" aria-labelledby="hero-heading">
            <span className="hero-index" aria-hidden="true">
              ST / 01 — JÁDROVÉ VRTÁNÍ
            </span>
            <div className="wrap hero-inner">
              <div className="hero-copy">
                <div className="eyebrow">Přesný kruhový prostup bez bourání</div>
                <h1 id="hero-heading">
                  Diamantové{' '}
                  <br />
                  <span>jádrové vrtání</span>
                </h1>
                <p className="hero-lead">
                  Vrtáme přesné otvory do monolitického betonu a cihelného zdiva.
                </p>
                <p className="regions" data-testid="hero-regions">
                  <MapPin size={14} aria-hidden="true" />
                  <span>Královéhradecký kraj</span>
                  <i aria-hidden="true" />
                  <span>Pardubický kraj</span>
                </p>
                <div className="hero-actions">
                  <a className="btn btn-orange" href={`tel:${phone}`} data-testid="cta-call">
                    <Phone size={17} aria-hidden="true" /> Zavolat {phoneDisplay}
                  </a>
                  <a className="btn btn-outline" href="#poptavka" data-testid="cta-inquiry">
                    Připravit poptávku <ArrowDown size={15} aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="hero-art" aria-label="Ukázka diamantové korunky při vrtání">
                <div className="toggle" role="group" aria-label="Přepínač materiálu stěny">
                  <button
                    type="button"
                    aria-pressed={material === 'beton'}
                    onClick={() => setMaterial('beton')}
                    data-testid="toggle-beton"
                  >
                    Beton
                  </button>
                  <button
                    type="button"
                    aria-pressed={material === 'cihla'}
                    onClick={() => setMaterial('cihla')}
                    data-testid="toggle-cihla"
                  >
                    Cihla
                  </button>
                </div>

                <DrillCrownScene material={material} />

                <div className="scene-caption">
                  {material === 'beton'
                    ? 'Monolitický beton · dutá korunka a jádro'
                    : 'Cihelné zdivo · dutá korunka a jádro'}
                </div>
              </div>
            </div>
          </section>

          <div className="strip" aria-label="Specializace">
            <div className="wrap strip-inner">
              <div className="strip-item">
                <b>01</b> Monolitický beton
              </div>
              <div className="strip-item">
                <b>02</b> Cihelné zdivo
              </div>
              <div className="strip-item">
                <b>03</b> Hradec Králové, Pardubice a oba kraje
              </div>
            </div>
          </div>

          <section className="section wrap" aria-labelledby="intro-title">
            <div className="intro-layout">
              <div>
                <div className="eyebrow measure">01 / Přesný řez</div>
                <h2 className="section-title" id="intro-title">
                  Otvor tam,
                  <br />
                  kde má být.
                </h2>
              </div>
              <p className="intro-text">
                Diamantové jádrové vrtání vytváří čistý kruhový otvor v monolitickém betonu i
                cihelném zdivu bez zbytečného sekání a poškození okolní konstrukce. Nejrychlejší
                cesta je krátký telefonát — probereme materiál, umístění otvoru a domluvíme postup.
              </p>
            </div>
          </section>

          <section className="section applications" id="sluzby" aria-labelledby="services-title">
            <div className="wrap application-layout">
              <div>
                <div className="eyebrow measure">02 / Příklady prostupů</div>
                <h2 className="section-title" id="services-title">
                  Prostupy pro
                  <br />
                  rozvody.
                </h2>
                <p className="intro-text">
                  Připravujeme přesné kruhové prostupy konstrukcí pro běžné stavební instalace v
                  betonu i cihle.
                </p>
              </div>
              <div className="app-list">
                <article className="app-row">
                  <span className="app-no">Ø / 01</span>
                  <div>
                    <h3>Voda</h3>
                    <p>Kruhové prostupy pro přívody a rozvody vody stěnami i stropy.</p>
                  </div>
                  <span className="app-ring" aria-hidden="true" />
                </article>
                <article className="app-row">
                  <span className="app-no">Ø / 02</span>
                  <div>
                    <h3>Odpady</h3>
                    <p>Přesné otvory pro vedení odpadního a kanalizačního potrubí.</p>
                  </div>
                  <span className="app-ring" aria-hidden="true" />
                </article>
                <article className="app-row">
                  <span className="app-no">Ø / 03</span>
                  <div>
                    <h3>Vzduchotechnika</h3>
                    <p>Otvory pro odtah, rekuperaci a vedení vzduchotechniky.</p>
                  </div>
                  <span className="app-ring" aria-hidden="true" />
                </article>
                <article className="app-row">
                  <span className="app-no">Ø / 04</span>
                  <div>
                    <h3>Kabely</h3>
                    <p>Čisté prostupy pro silnoproudé a datové kabelové trasy.</p>
                  </div>
                  <span className="app-ring" aria-hidden="true" />
                </article>
              </div>
            </div>
          </section>

          <section className="section dark-band" id="postup" aria-labelledby="process-title">
            <div className="wrap process-layout">
              <div>
                <div className="eyebrow measure">03 / Postup domluvy</div>
                <h2 className="section-title" id="process-title">
                  Od poptávky
                  <br />
                  po termín.
                </h2>
                <p className="dark-lead">
                  Vše řešíme napřímo a srozumitelně. Cenu i termín vždy domlouváme podle konkrétního
                  zadání.
                </p>
              </div>
              <div className="process-steps">
                <article className="step">
                  <span className="step-number">01 / POPTÁVKA</span>
                  <div>
                    <h3>Zavoláte nebo pošlete SMS</h3>
                    <p>
                      Řeknete nám obec, materiál konstrukce a přibližný rozsah. Stačí i základní
                      představa.
                    </p>
                  </div>
                </article>
                <article className="step">
                  <span className="step-number">02 / UPŘESNĚNÍ</span>
                  <div>
                    <h3>Probereme detaily otvorů</h3>
                    <p>
                      Společně upřesníme počet otvorů, průměr, tloušťku stěny a přístup k místu
                      vrtání.
                    </p>
                  </div>
                </article>
                <article className="step">
                  <span className="step-number">03 / DOMLUVA</span>
                  <div>
                    <h3>Domluvíme cenu a termín</h3>
                    <p>
                      Na základě konkrétního zadání si odsouhlasíme cenu a termín realizace.
                    </p>
                  </div>
                </article>
              </div>
            </div>
          </section>

          <section className="section wrap" id="oblast" aria-labelledby="area-title">
            <div className="area-layout">
              <div className="area-graphic" aria-label="Oblast působnosti v Královéhradeckém a Pardubickém kraji">
                <span className="area-point one">Královéhradecký kraj</span>
                <span className="area-point two">Pardubický kraj</span>
                <div className="area-mark">
                  HK · PU
                  <small>VÝJEZDOVÁ OBLAST</small>
                </div>
              </div>
              <div className="area-copy">
                <div className="eyebrow measure">04 / Oblast působnosti</div>
                <h2 className="section-title" id="area-title">
                  Hradec Králové,
                  <br />
                  Pardubice a okolí.
                </h2>
                <p>
                  Jádrové vrtání provádíme v celém Královéhradeckém a Pardubickém kraji, včetně
                  Hradce Králové a Pardubic. Při poptávce prosím uveďte obec realizace.
                </p>
                <div className="area-list">
                  <span>Hradec Králové</span>
                  <span>Pardubice</span>
                  <span>Královéhradecký kraj</span>
                  <span>Pardubický kraj</span>
                </div>
              </div>
            </div>
          </section>

          <section className="section inquiry" id="poptavka" aria-labelledby="inquiry-title">
            <div className="wrap form-layout">
              <div className="form-intro">
                <div className="eyebrow measure">05 / Příprava poptávky</div>
                <h2 className="section-title" id="inquiry-title">
                  Připravte si
                  <br />
                  text zprávy.
                </h2>
                <p>
                  Z vyplněných údajů se hned sestaví upravitelný text pro SMS nebo zkopírování.
                  Údaje nikam neodesíláme ani neukládáme — odeslání je plně na vás.
                </p>
                <p className="mono form-hint">
                  ROZMĚRY LZE PŘESKOČIT — POLE NECHTE PRÁZDNÁ.
                </p>
              </div>

              <form className="inquiry-form" onSubmit={(e) => e.preventDefault()}>
                <div className="field">
                  <label htmlFor="locality">Obec</label>
                  <input
                    id="locality"
                    type="text"
                    placeholder="Např. Hradec Králové"
                    value={form.obec}
                    onChange={(e) => updateForm('obec', e.target.value)}
                    data-testid="input-obec"
                  />
                </div>
                <div className="field">
                  <label htmlFor="material">Materiál</label>
                  <select
                    id="material"
                    value={form.material}
                    onChange={(e) => updateForm('material', e.target.value)}
                    data-testid="select-material"
                  >
                    <option value="">Vyberte materiál (volitelné)</option>
                    <option value="Monolitický beton">Monolitický beton</option>
                    <option value="Cihelné zdivo">Cihelné zdivo</option>
                    <option value="Beton i cihla">Beton i cihla</option>
                    <option value="Zatím nevím">Zatím nevím</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="count">Počet otvorů (volitelné)</label>
                  <input
                    id="count"
                    type="number"
                    min="1"
                    inputMode="numeric"
                    placeholder="Např. 2"
                    value={form.count}
                    onChange={(e) => updateForm('count', e.target.value)}
                    data-testid="input-pocet"
                  />
                </div>
                <div className="field">
                  <label htmlFor="diameter">Průměr v mm (lze přeskočit)</label>
                  <input
                    id="diameter"
                    type="number"
                    min="1"
                    inputMode="numeric"
                    placeholder="Pokud víte"
                    value={form.diameter}
                    onChange={(e) => updateForm('diameter', e.target.value)}
                    data-testid="input-prumer"
                  />
                </div>
                <div className="field wide">
                  <label htmlFor="thickness">Tloušťka stěny v cm (lze přeskočit)</label>
                  <input
                    id="thickness"
                    type="number"
                    min="1"
                    inputMode="numeric"
                    placeholder="Pokud víte"
                    value={form.thickness}
                    onChange={(e) => updateForm('thickness', e.target.value)}
                    data-testid="input-tloustka"
                  />
                </div>
                <div className="field wide">
                  <div className="message-label-row">
                    <label htmlFor="request-message">Text poptávky – můžete volně upravit</label>
                    {manuallyEdited && (
                      <button
                        type="button"
                        className="reset-link"
                        onClick={() => {
                          setManuallyEdited(false);
                          setMessage(generatedMessage);
                        }}
                        data-testid="button-reset-message"
                      >
                        <RotateCcw size={12} aria-hidden="true" /> Obnovit z polí
                      </button>
                    )}
                  </div>
                  <textarea
                    className="request-message"
                    id="request-message"
                    value={message}
                    onChange={(e) => {
                      setManuallyEdited(true);
                      setMessage(e.target.value);
                    }}
                    data-testid="textarea-zprava"
                  />
                </div>
                <div className="form-actions">
                  <a className="btn btn-orange" href={smsHref} data-testid="link-sms">
                    <Phone size={16} aria-hidden="true" /> Otevřít v SMS ({phoneDisplay})
                  </a>
                  <button
                    className="btn btn-dark"
                    type="button"
                    onClick={copyMessage}
                    data-testid="button-copy"
                  >
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    {copied ? 'Zkopírováno' : 'Kopírovat text'}
                  </button>
                </div>
                <p className="form-note">
                  Odkaz otevře aplikaci SMS na číslo {phoneDisplay}. Text před odesláním vždy vidíte
                  a sami rozhodnete, zda zprávu odešlete. Nic se neukládá.
                </p>
                <p className="copy-status" role="status" aria-live="polite" data-testid="status-copy">
                  {copied ? 'Text poptávky je zkopírovaný do schránky.' : ''}
                </p>
              </form>
            </div>
          </section>

          <section className="section wrap" id="faq" aria-labelledby="faq-title">
            <div className="faq-layout">
              <div>
                <div className="eyebrow measure">06 / Časté otázky</div>
                <h2 className="section-title" id="faq-title">
                  Než
                  <br />
                  zavoláte.
                </h2>
              </div>
              <div>
                <article className="faq-item">
                  <h3>Jaké podklady pomohou pro domluvu ceny?</h3>
                  <p>
                    Nejvíc pomůže obec realizace, materiál konstrukce (monolitický beton nebo
                    cihelné zdivo), počet otvorů, jejich průměr v mm a tloušťka stěny v cm. Cenu
                    vždy domlouváme individuálně podle konkrétního zadání.
                  </p>
                </article>
                <article className="faq-item">
                  <h3>Co když přesné rozměry zatím neznám?</h3>
                  <p>
                    Nevadí — rozměry v přípravě poptávky klidně přeskočte. Stačí zavolat nebo poslat
                    SMS s tím, co víte (například obec a k čemu prostup slouží), a zbytek společně
                    upřesníme.
                  </p>
                </article>
              </div>
            </div>
          </section>

          <section className="section contact" id="kontakt" aria-labelledby="contact-title">
            <div className="wrap contact-layout">
              <div>
                <div className="eyebrow">07 / Přímý kontakt</div>
                <h2 className="section-title" id="contact-title">
                  Potřebujete přesný otvor?
                  <br />
                  Zavolejte přímo.
                </h2>
              </div>
              <a className="contact-call" href={`tel:${phone}`} data-testid="cta-contact-call">
                {phoneDisplay} <ArrowRight size={22} aria-hidden="true" />
              </a>
            </div>
          </section>
        </main>

        <footer className="footer">
          <div className="wrap footer-inner">
            <a
              className="brand"
              href="#domu"
              aria-label="Stavex Tech s.r.o. – zpět na začátek"
            >
              <BrandLogo className="brand-logo brand-logo-footer" />
            </a>
            <span className="footer-legal" data-testid="footer-legal">
              Stavex Tech s.r.o. · IČO 23419768
            </span>
            <a href={`tel:${phone}`} data-testid="link-footer-phone">
              {phoneDisplay}
            </a>
          </div>
        </footer>

        <a className="mobile-call" href={`tel:${phone}`} data-testid="mobile-call">
          <Phone size={15} aria-hidden="true" /> Zavolat {phoneDisplay}
        </a>
      </>
    </ErrorBoundary>
  );
}

export default App;
