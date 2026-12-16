# Okul Iletisim

Okul Iletisim, ogretmen ve veliler icin hazirlanmis Next.js tabanli bir sinif iletisim ve takip uygulamasidir. Ogretmenler sinif olusturabilir, veli katilim kodu ve QR kod uretebilir, yoklama alabilir, odev yayinlayabilir, duyuru ve mesaj akislarini yonetebilir. Veliler ise cocuklarini sinifa baglayip odevleri, duyurulari, bildirimleri ve mesajlari takip edebilir.

## Teknolojiler

- Next.js 16 App Router
- React 19
- TypeScript
- PostgreSQL
- `pg` ile SQL tabanli veritabani erisimi
- Prisma schema dosyasi model/dokuman referansi
- QR kod uretimi ve QR kod tarama

## Gereklilikler

- Node.js 20 veya uzeri
- npm
- PostgreSQL
- Windows PowerShell veya uyumlu terminal

## Kurulum

Paketleri kurun:

```powershell
npm install
```

Proje kok dizininde `.env` dosyasi olusturun:

```env
DATABASE_URL="postgresql://postgres:SIFRENIZ@localhost:5432/okulprojesi?schema=public&sslmode=disable"
JWT_SECRET="uzun_rastgele_bir_metin"
NODE_ENV="development"
```

Veritabani tablolarini kurun:

```powershell
npm run db:setup
```

Gelistirme sunucusunu baslatin:

```powershell
npm run dev
```

Uygulamayi acin:

```text
http://localhost:3000
```

## Komutlar

```powershell
npm run dev
npm run build
npm run start
npm run lint
npm run db:setup
```

## Ozellikler

- Ogretmen kaydi ve girisi
- Veli kaydi ve girisi
- Sinif olusturma ve sinif kodu uretme
- Veli katilimi icin QR kod olusturma
- Veli kayit ekraninda QR kod tarama
- Dashboard uzerinde QR kodu buyutup gosterebilme
- Ayni veli hesabina birden fazla ogrenci ekleme
- Yoklama alma ve yoklama gecmisi
- Odev olusturma, yayinlama ve takip
- Odev ek dosyalari
- Sinif duyurulari
- Ogrenci bazli veli bildirimleri
- Ogretmen ve veli mesajlasmasi
- Sinif menu ve takvim sayfalari
- Karanlik mod destegi

## Veritabani

Uygulama veritabani erisiminde Prisma Client kullanmaz. Sorgular `lib/db.ts` uzerinden `pg` paketi ile calisir. `prisma/schema.prisma` dosyasi veritabani yapisini belgelemek icin tutulur.

Veritabani kurulum akisi `scripts/apply-schema.cjs` icindedir. Temel tablolar `schema.sql` ile, ek tablolar ve kolonlar ise `scripts/add-*.sql` dosyalariyla uygulanir.

## Arkadaslar Projeyi Cektikten Sonra

Projeyi GitHub'dan ceken biri su sirayla ilerlemelidir:

```powershell
npm install
```

Kendi bilgisayarindaki PostgreSQL bilgileriyle `.env` dosyasi olusturmalidir:

```env
DATABASE_URL="postgresql://postgres:SIFRENIZ@localhost:5432/okulprojesi?schema=public&sslmode=disable"
JWT_SECRET="uzun_rastgele_bir_metin"
NODE_ENV="development"
```

Sonra veritabani kurulumu ve gelistirme sunucusu calistirilir:

```powershell
npm run db:setup
npm run dev
```

`.env` dosyasi GitHub'a gonderilmez. Her gelistirici kendi `.env` dosyasini kendi bilgisayarinda hazirlamalidir.

## QR Kod Notlari

- Ogretmen panelindeki kucuk QR karta tiklaninca QR kod buyuk modal olarak acilir.
- Veli kayit ekraninda QR kod tarama kamera izni ister.
- Telefonda link WhatsApp icinden acilirsa kamera bazen baslamayabilir. Bu durumda linki Safari veya Chrome ile acmak gerekir.
- QR tarama HTTPS veya guvenli localhost ortaminda calisir.

## Yaygin Sorunlar

### `DATABASE_URL is not defined`

`.env` dosyasinin proje kok dizininde oldugundan ve `DATABASE_URL` degerinin dolu oldugundan emin olun.

### `relation "Announcement" does not exist` veya `relation "Notification" does not exist`

Veritabani ek tablolari kurulmamissa su komutu calistirin:

```powershell
npm run db:setup
```

### Kayit veya giris sirasinda veritabani hatasi

- PostgreSQL servisinin calistigini kontrol edin.
- `.env` icindeki kullanici adi, sifre, port ve veritabani adini kontrol edin.
- Yerel PostgreSQL icin `sslmode=disable` kullanin.

### Port 3000 kullanimda

Windows PowerShell:

```powershell
Stop-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess -Force
```

### `.next` veya build cache hatasi

Dev server aciksa kapatin, sonra `.next` klasorunu silip tekrar deneyin:

```powershell
Remove-Item -Recurse -Force .next
npm run build
```

## Gelistirici Notlari

- Uygulama Next.js App Router yapisini kullanir.
- Stil dosyalari agirlikli olarak `app/styles/globals.css` icindedir.
- Ortak sinif kodu formatlama yardimcilari `lib/classroom-format.ts` icindedir.
- QR tarama bileseni `components/QrScanner.tsx` dosyasindadir.
- Dashboard QR modal akisi `app/teacher/dashboard/TeacherDashboardClient.tsx` icindedir.
- Kod kontrolu icin push oncesi `npm run lint` calistirilmelidir.

## Katkida Bulunanlar

Projeye katkida bulunanlar arasinda su GitHub kullanicilari yer alir:

- deryyazdmr
- elifhirli
- senasanlann
- klimasitesi
