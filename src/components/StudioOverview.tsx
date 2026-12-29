import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Layers,
  Palette,
  Share2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { BASE_MODEL_ASSET, COLORS, OCCASIONS } from '../data/customizerData';

interface StudioOverviewProps {
  onEnterStudio: () => void;
}

const PILLARS = [
  {
    icon: Palette,
    title: '21 Warna Menswear Terkurasi',
    desc: 'Palet Neutrals, Blue, Green, Brown, hingga Burgundy yang sudah dikalibrasi agar mudah dipadukan.',
  },
  {
    icon: Layers,
    title: '4 Layer Pakaian Real-Time',
    desc: 'Padukan Outerwear, Top, Bottom, dan Shoes di atas kanvas model virtual secara instan.',
  },
  {
    icon: Sparkles,
    title: 'Skor Harmoni & Occasion',
    desc: 'Evaluasi keseimbangan kontras dan kecocokan warna otomatis untuk tiap suasana acara.',
  },
  {
    icon: Share2,
    title: 'Simpan, Export & Share Link',
    desc: 'Simpan kombinasi favorit, unduh gambar PNG, atau salin link look untuk dibagikan.',
  },
] as const;

const WORKFLOW = [
  {
    step: '01',
    title: 'Pilih Occasion',
    desc: 'Tentukan konteks acara seperti Casual, Smart Casual, Office, atau Evening.',
  },
  {
    step: '02',
    title: 'Padukan Warna per Layer',
    desc: 'Ganti warna atasan, bawahan, luaran, dan sepatu sambil melihat pratinjau langsung.',
  },
  {
    step: '03',
    title: 'Cek Skor & Simpan',
    desc: 'Lihat skor harmoni warna, lalu simpan ke Saved Looks atau bagikan via URL.',
  },
] as const;

const FAQS = [
  {
    q: 'Apakah perlu membuat akun untuk memakai FitMatch?',
    a: 'Tidak perlu. Semua fitur padu padan warna, skor harmoni, undo/redo, dan penyimpanan lokal berjalan langsung di browser.',
  },
  {
    q: 'Bagaimana cara membagikan kombinasi outfit yang sudah dibuat?',
    a: 'Klik tombol Share di bar atas studio untuk menyalin link unik (?look=...) yang otomatis memuat ulang kombinasi warna Anda.',
  },
  {
    q: 'Apakah bisa dipakai di layar HP?',
    a: 'Bisa. Tata letak studio menyesuaikan layar ponsel maupun desktop dengan kontrol sentuh yang nyaman.',
  },
] as const;

export function StudioOverview({ onEnterStudio }: StudioOverviewProps) {
  return (
    <div className="flex-1 overflow-y-auto bg-[#F6F5F1] text-[#141413]">
      {/* Hero Split */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:py-16">
        <div className="space-y-6 lg:col-span-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#141413]/12 bg-white px-3.5 py-1 text-xs font-semibold tracking-wide text-[#57544D]">
            <Wand2 className="h-3.5 w-3.5 text-[#141413]" />
            Men&apos;s Outfit Color Matching Studio
          </span>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl sm:leading-[1.1]">
            Padukan warna outfit pria dengan{' '}
            <span className="underline decoration-[#141413]/30 underline-offset-4">percaya diri.</span>
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-[#57544D]">
            Simulasikan kombinasi warna atasan, bawahan, luaran, dan sepatu secara real-time di atas
            model virtual lengkap dengan penilaian harmoni warna untuk setiap acara.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onEnterStudio}
              className="inline-flex items-center gap-2 rounded-xl bg-[#141413] px-6 py-3 text-sm font-semibold text-[#F6F5F1] shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <span>Buka Virtual Studio</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <a
              href="#fitmatch-workflow"
              className="inline-flex items-center gap-2 rounded-xl border border-[#141413]/15 bg-white px-5 py-3 text-sm font-semibold text-[#141413] transition-colors hover:bg-[#141413]/5"
            >
              Lihat Cara Kerja
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-[#57544D]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" /> {COLORS.length} Warna Terkurasi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" /> {OCCASIONS.length} Mode Occasion
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" /> Gratis tanpa login
            </span>
          </div>
        </div>

        {/* Visual Model & Swatch Preview Card */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-[#141413]/10 bg-white p-5 shadow-[0_24px_60px_-28px_rgba(20,20,19,0.2)] sm:p-6">
            <div className="grid items-center gap-6 sm:grid-cols-12">
              <div className="relative mx-auto aspect-[3/4] w-48 overflow-hidden rounded-2xl bg-[#F6F5F1] sm:col-span-6 sm:w-full">
                <img
                  src={BASE_MODEL_ASSET}
                  alt="FitMatch virtual model preview"
                  className="h-full w-full object-cover object-top"
                />
                <img
                  src="/assets/top/shirt/light-blue.webp"
                  alt="Light blue shirt layer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top"
                />
                <img
                  src="/assets/bottom/chino/navy.webp"
                  alt="Navy chino layer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top"
                />
              </div>

              <div className="space-y-4 sm:col-span-6">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#57544D]">
                    Harmony Score
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                    94 / 100
                  </span>
                </div>
                <div className="space-y-2 rounded-2xl bg-[#F6F5F1] p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#57544D]">Top · Shirt</span>
                    <span className="font-semibold">Light Blue</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#57544D]">Bottom · Chino</span>
                    <span className="font-semibold">Navy</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#57544D]">Kontras</span>
                    <span className="font-semibold text-emerald-700">Balanced</span>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#57544D]">
                    Palet Tersedia
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {COLORS.slice(0, 12).map((c) => (
                      <span
                        key={c.id}
                        title={c.name}
                        className="h-5 w-5 rounded-full border border-[#141413]/15"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Pillars */}
      <section className="mx-auto max-w-6xl px-5 pb-14 sm:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[#141413]/10 bg-white p-5 shadow-xs"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F6F5F1] text-[#141413]">
                <item.icon className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-bold">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#57544D]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section id="fitmatch-workflow" className="border-y border-[#141413]/8 bg-white py-14">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#57544D]">
              Cara Kerja Studio
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
              Tiga langkah menemukan kombinasi warna terbaik
            </h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {WORKFLOW.map((w) => (
              <div key={w.step} className="rounded-2xl bg-[#F6F5F1] p-5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#141413] text-xs font-bold text-[#F6F5F1]">
                  {w.step}
                </span>
                <h3 className="mt-3 text-base font-bold">{w.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#57544D]">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ & Bottom CTA */}
      <section className="mx-auto max-w-4xl space-y-8 px-5 py-14 sm:px-8">
        <div>
          <h2 className="text-center font-display text-2xl font-bold">Pertanyaan Umum</h2>
          <div className="mt-6 space-y-3">
            {FAQS.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-2xl border border-[#141413]/10 bg-white px-5 py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                  <span>{faq.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#57544D] transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[#57544D]">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 rounded-3xl bg-[#141413] p-8 text-center text-[#F6F5F1] sm:flex-row sm:text-left">
          <div>
            <h3 className="font-display text-xl font-bold">Siap meracik kombinasi outfit?</h3>
            <p className="mt-1 text-sm text-[#F6F5F1]/75">
              Buka kanvas virtual dan simpan look favorit Anda sekarang.
            </p>
          </div>
          <button
            type="button"
            onClick={onEnterStudio}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#F6F5F1] px-5 py-3 text-sm font-semibold text-[#141413] transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <Bookmark className="h-4 w-4" />
            <span>Mulai di Studio</span>
          </button>
        </div>
      </section>
    </div>
  );
}
