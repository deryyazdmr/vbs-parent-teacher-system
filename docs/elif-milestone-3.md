# Elif Nur Hırlı – Milestone 3 Teslim Notları

Tarih: 18 Aralık 2026  
Branch: `elif/fix-teacher-homework-calendar`

## Kapsam ve gerçekleştirilen işler

| WBS | İş | Sonuç | Kanıt |
| --- | --- | --- | --- |
| 1.4.3 | Takvimi gerçek ödev teslim tarihlerine bağlama | Tamamlandı | `d1ed04b` |
| 1.7.4 | Veli panelinde taslak ödevleri gizleme | Tamamlandı | `e4022d1` |
| 1.4.2 | Öğrenci silmede sınıf aidiyeti kontrolü | Tamamlandı | `ee1957c` |
| 1.4.1–1.4.4 | Öğretmen modülü akışları | Test edildi | Aşağıdaki test tablosu |
| 1.7.3–1.7.4 | Veli ödev görünürlüğü | Test edildi | Aşağıdaki test tablosu |
| 1.8.1 | Duyuru akışı | Test edildi | Aşağıdaki test tablosu |

Öğretmen ayarlarındaki sahte 2FA seçeneği branch açıldığında zaten bulunmadığı için bu dosyada gereksiz bir değişiklik yapılmadı.

## Uygulama ve test ortamı

- Node.js: 24.19.0
- Next.js: 16.1.6
- PostgreSQL: 17, yerel Docker konteyneri `vbs-elif-postgres`
- Veritabanı: `vbs_elif`
- Test verisi: tamamı uydurma iki öğretmen, iki sınıf, iki öğrenci, yayınlanmış/taslak ödevler ve sınıf bazlı duyurular
- Uygulama adresi: `http://127.0.0.1:3000`

## Test raporu

| Test | Beklenen | Sonuç |
| --- | --- | --- |
| Yayınlanmış ödev takvimde görünür | Doğru teslim gününde görünür | Pass |
| Takvim ilk açılışı | Aralık 2026 ile açılır | Pass |
| Taslak ödev takvimde | Görünmez | Pass |
| Başka sınıfın ödevi takvimde | Görünmez | Pass |
| Taslak ödev veli dashboard'unda | Görünmez | Pass |
| Yayınlanan ödev veli dashboard'unda | Doğru çocukta görünür | Pass |
| Veli ödev sayfası sınıf izolasyonu | Yalnızca aktif çocuğun sınıfı | Pass |
| Duyuru oluşturma | Öğretmen ve ilgili velide görünür | Pass |
| Duyuru düzenleme | Yeni başlık/içerik görünür | Pass |
| Duyuru silme | Öğretmen ve veli sayfasından kalkar | Pass |
| Başka sınıf öğrencisini silme | `student-not-in-class` ile reddedilir, kayıt korunur | Pass |
| Sahte 2FA kontrolü | Ayarlarda çalışmayan seçenek yok | Pass |
| Kapsam dosyalarında ESLint | Hata yok | Pass |
| TypeScript `tsc --noEmit` | Hata yok | Pass |
| Production build | Derleme tamamlanır | Pass |

## Derya PR review notu

PR: `#1 [Derya] fix(core)`  
İncelenen commit: `b0fbd5b`

- TypeScript: Pass
- Production build: Pass
- Lint: 6 hata. Hataların tamamı merge sırasında önce kaldırılması planlanan mesaj API/bileşenlerinde.
- Derya'nın değiştirdiği core dosyalarda yeni lint hatası bulunmadı.
- Auth, push, dosya indirme güvenliği ve sınıf kodu değişikliklerinde bloklayıcı bulgu yok.
- Prisma/ESLint geliştirme araç zincirinde audit uyarıları sürüyor; uygulama runtime'ında kullanılmadığı risk kaydında belirtilmeli.
- Son karar: Sena'nın mesaj silme PR'ı merge edilip CI yeşile döndükten sonra onaylanabilir.

GitHub entegrasyonu review yazma isteğini `403 Resource not accessible by integration` ile reddetti. Bu nedenle review metni PR'a otomatik olarak eklenemedi.

## IEEE raporu – proje planı ve EVM bölümü

### Proje planı

Milestone 3 çalışması rol bazlı dallara ayrılmıştır. Elif Nur Hırlı; öğretmen modülü, ödev, takvim ve ilgili veli görünürlüğünden sorumludur. Çalışma `develop` tabanından açılan `elif/fix-teacher-homework-calendar` dalında, küçük ve WBS kodlu commit'lerle yürütülmüştür. Takvim verisi yeni bir tablo oluşturulmadan mevcut `Homework.dueDate` ve `Homework.publishStatus` alanlarından elde edilmiştir. Sınıf izolasyonu hem sorgu filtreleri hem de silme öncesi aidiyet kontrolüyle doğrulanmıştır.

### Baseline ve gerçekleşen takvim

| Tarih | Baseline faaliyet | Gerçekleşen durum |
| --- | --- | --- |
| 17 Aralık | Kurulum ve kişisel branch | Branch ve kurulum tamamlandı |
| 18 Aralık | Core bağımlılığının hazır olması | Derya PR'ı incelendi; Sena bağımlılığı bekleniyor |
| 21 Aralık | Elif PR review/merge | Elif kodu ve testleri 18 Aralık'ta hazır; PR/merge bekliyor |
| 22 Aralık | Uçtan uca test ve release | Elif modülü yerel E2E testleri 18 Aralık'ta geçti |
| 23 Aralık | Rapor, slayt ve demo provası | Bu taslak hazırlandı; ortak rapora aktarım bekliyor |
| 24 Aralık | Sunum | Planlandı |

### EVM hesaplama yöntemi

- PV (Planned Value): Milestone 2 baseline'ında 18 Aralık tarihine kadar tamamlanması planlanan iş paketlerinin bütçelenmiş saat toplamı.
- EV (Earned Value): Kabul kriterleri geçen tamamlanmış iş paketlerinin baseline saat toplamı.
- AC (Actual Cost): Ekip üyelerinin gerçek çalışma saati kayıtları toplamı.
- Schedule Variance: `SV = EV - PV`
- Cost Variance: `CV = EV - AC`
- Schedule Performance Index: `SPI = EV / PV`
- Cost Performance Index: `CPI = EV / AC`

Milestone 2 baseline saatleri ve ekip çalışma saati kayıtları repoda bulunmadığı için PV, EV, AC, SV, CV, SPI ve CPI sayısal olarak hesaplanmamıştır. Bu alanlar kaynak veriler sağlandığında doldurulmalıdır; tahmini değer gerçek veri gibi yazılmamalıdır.

| Ölçüm | Değer | Kaynak |
| --- | --- | --- |
| PV | Veri bekleniyor | Milestone 2 baseline |
| EV | Veri bekleniyor | Baseline saatleri + geçen kabul testleri |
| AC | Veri bekleniyor | Ekip saat kayıtları |
| SV / SPI | Hesaplanmadı | PV ve EV gerekli |
| CV / CPI | Hesaplanmadı | EV ve AC gerekli |

## Sunum akışı

1. Gantt: 17–24 Aralık baseline ve gerçekleşen tarihlerin karşılaştırılması.
2. Effort tahmini: Milestone 2 baseline saatleri ve WBS 1.4, 1.7, 1.8 dağılımı.
3. EVM: PV, EV, AC ile SV/CV ve SPI/CPI yorumları.
4. Öğretmen demosu:
   - `elif.demo@okul.local` ile giriş.
   - `5-A Demo Sınıfı` takvimini açma.
   - Yayınlanmış ödevin 24 Aralık'ta göründüğünü gösterme.
   - Taslak ödevin takvimde ve veli panelinde bulunmadığını gösterme.
   - Duyuru oluşturma/düzenleme/silme akışı.
   - Başka sınıf verisinin görünmediğini açıklama.
5. Riskler ve alınan önlemler.

## Riskler

| Risk | Etki | Önlem / durum |
| --- | --- | --- |
| Sena mesaj silme PR'ı merge edilmeden CI lint kırmızı | Yüksek | Belirlenen merge sırasına uyulacak |
| Baseline ve saat kaydı eksik | Yüksek | EVM sayıları kaynak veri gelene kadar raporlanmayacak |
| GitHub entegrasyonunda review yazma yetkisi yok | Orta | Review metni hazır; yetkili hesapla PR #1'e eklenmeli |
| Yerel demo Docker'a bağımlı | Orta | Sunumdan önce `vbs-elif-postgres` ve uygulama sağlık kontrolü yapılacak |
| Prisma/ESLint geliştirme bağımlılıklarında audit uyarıları | Düşük/Orta | Runtime kullanımı yok; release risk kaydında izlenecek |

## Eksik kaynak veriler

EVM bölümünü kesinleştirmek için aşağıdakiler gereklidir:

1. Milestone 2 baseline: WBS bazında planlanan saatler.
2. Elif, Derya ve Sena'nın tarih/WBS/süre bazında gerçek saat kayıtları.
3. Ortak IEEE raporunun bulunduğu dosya veya branch.
