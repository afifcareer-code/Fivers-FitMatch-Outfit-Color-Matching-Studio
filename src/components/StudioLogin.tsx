import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Sparkles, Wand2 } from 'lucide-react';

interface StudioLoginProps {
  onSuccess: (user: { name: string; email: string }) => void;
  onBackToOverview: () => void;
}

export function StudioLogin({ onSuccess, onBackToOverview }: StudioLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (password.length < 4) {
      setError('Kata sandi minimal 4 karakter.');
      return;
    }
    setError(null);
    const displayName = trimmedEmail.split('@')[0] || 'Stylist';
    onSuccess({ name: displayName, email: trimmedEmail });
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F6F5F1] text-[#141413] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-4xl overflow-hidden rounded-3xl border border-[#141413]/10 bg-white shadow-[0_24px_64px_-28px_rgba(20,20,19,0.22)] grid grid-cols-1 lg:grid-cols-12">
        {/* Left editorial showcase */}
        <aside
          aria-hidden="true"
          className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#141413] p-8 text-[#F6F5F1]"
        >
          <span className="inline-flex items-center gap-2 self-start rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            FitMatch Virtual Studio
          </span>
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-bold leading-snug">
              Masuk untuk mulai meracik kombinasi warna outfit.
            </h2>
            <p className="text-xs leading-relaxed text-[#F6F5F1]/75">
              Simpan look favorit, bagikan tautan outfit, dan ekspor kartu gaya PNG langsung dari ruang studio pribadi Anda.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 text-xs text-[#F6F5F1]/80">
            21 Warna Menswear · 4 Layer Pakaian · Skor Harmoni Otomatis
          </div>
        </aside>

        {/* Right login form */}
        <section className="p-7 sm:p-10 lg:col-span-7 flex flex-col justify-between gap-6">
          <div>
            <button
              type="button"
              onClick={onBackToOverview}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57544D] hover:text-[#141413] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Overview</span>
            </button>

            <h1 className="mt-5 font-display text-2xl font-bold tracking-tight">
              Masuk ke FitMatch Studio
            </h1>
            <p className="mt-1.5 text-sm text-[#57544D]">
              Masuk terlebih dahulu untuk membuka kanvas interaktif dan menyimpan kombinasi outfit Anda.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="fitmatch-email" className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Email
                </label>
                <input
                  id="fitmatch-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-xl border border-[#141413]/15 bg-[#F6F5F1] px-4 py-2.5 text-sm outline-none focus:border-[#141413] focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label htmlFor="fitmatch-password" className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#57544D]" />
                  <input
                    id="fitmatch-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 4 karakter"
                    className="w-full rounded-xl border border-[#141413]/15 bg-[#F6F5F1] pl-10 pr-11 py-2.5 text-sm outline-none focus:border-[#141413] focus:bg-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#57544D] hover:text-[#141413] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#141413] px-5 py-3 text-sm font-semibold text-[#F6F5F1] hover:bg-[#2B2B29] transition-colors cursor-pointer"
              >
                <Wand2 className="h-4 w-4" />
                <span>Masuk &amp; Buka Studio</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
