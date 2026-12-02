import HeroVanta from "@/components/HeroVanta";
import RoughTitle from "@/components/RoughTitle";
import FeatureLottie from "@/components/FeatureLottie";
import NeoButton from "@/components/NeoButton";
import NeoCard from "@/components/NeoCard";

const STEPS = [
  {
    title: "Topup Saldo via QRIS",
    desc: "Scan QRIS owner, transfer sesuai nominal, lalu upload bukti bayar. Owner memverifikasi bukti melalui Telegram Bot.",
    src: "https://assets5.lottiefiles.com/packages/lf20_t9gkkhz4.json",
  },
  {
    title: "Pilih Negara & Layanan",
    desc: "Telusuri daftar negara dan layanan nomor kosong, bandingkan harga jual yang sudah termasuk markup secara transparan.",
    src: "https://assets10.lottiefiles.com/packages/lf20_ktwnwv5m.json",
  },
  {
    title: "Terima OTP di Dashboard",
    desc: "Saldo terpotong otomatis, nomor aktif, dan kode OTP muncul langsung di halaman order — tinggal copy.",
    src: "https://assets1.lottiefiles.com/packages/lf20_jcikwtux.json",
  },
];

const FEATURES = [
  {
    title: "Login Google",
    desc: "Masuk cepat dengan akun Google, tidak perlu mengingat password baru.",
    icon: (
      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z" />
    ),
  },
  {
    title: "Topup QRIS Manual",
    desc: "Isi saldo lewat transfer QRIS; bukti pembayaran diverifikasi owner dalam Telegram.",
    icon: <path d="M4 4h16v16H4z M8 8h8v3H8z M8 13h5v3H8z" />,
  },
  {
    title: "Order Nokos RuangOTP",
    desc: "Ribuan layanan SMS dari banyak negara dengan harga jual hasil markup rapi.",
    icon: <path d="M7 2h10v20H7z M10 18h4" />,
  },
  {
    title: "Deteksi Lokasi User",
    desc: "Alamat IP dan lokasi kota/negara dicatat otomatis untuk keamanan akun owner.",
    icon: <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />,
  },
];

export default function HomePage() {
  return (
    <>
      <HeroVanta>
        <div className="max-w-3xl">
          <span className="badge badge-blue mb-6">Marketplace Nomor Kosong (OTP)</span>
          <RoughTitle
            text="BELI NOMOR KOSONG, TERIMA OTP, TANPA RIBET."
            highlight="TANPA RIBET."
            className="text-4xl md:text-6xl leading-tight"
          />
          <p className="mt-6 text-lg font-medium max-w-xl">
            Topup saldo via QRIS, order nomor kosong dari provider RuangOTP, dan terima kode OTP
            langsung di dashboard Anda.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <NeoButton href="/login" variant="yellow" className="text-base">
              Mulai Sekarang
            </NeoButton>
            <NeoButton href="/#cara-order" variant="outline" className="text-base">
              Lihat Cara Order
            </NeoButton>
          </div>
        </div>
      </HeroVanta>

      <section id="cara-order" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl md:text-4xl text-center mb-12">Cara Order</h2>
        <div className="grid gap-8 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <NeoCard key={step.title}>
              <span className="badge badge-blue mb-3">Langkah {i + 1}</span>
              <FeatureLottie src={step.src} label={step.title} />
              <h3 className="mt-3 text-lg">{step.title}</h3>
              <p className="mt-2 text-sm font-medium leading-relaxed">{step.desc}</p>
            </NeoCard>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl md:text-4xl text-center mb-12">Kenapa ZYNEXOTP?</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <NeoCard key={f.title} krem>
              <svg viewBox="0 0 24 24" className="h-10 w-10 mb-4" fill="none" stroke="#1E3A8A" strokeWidth="1.8" strokeLinejoin="round">
                {f.icon}
              </svg>
              <h3 className="text-base">{f.title}</h3>
              <p className="mt-2 text-sm font-medium leading-relaxed">{f.desc}</p>
            </NeoCard>
          ))}
        </div>
      </section>
    </>
  );
}
