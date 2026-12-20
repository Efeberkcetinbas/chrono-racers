# Chrono Racers 1.5.0 · Grand Prix Experience

20 Aralık 2026 · [Oyun](https://efeberkcetinbas.github.io/chrono-racers/) · [Sunucu](https://chrono-racers-friends.onrender.com/health) · [V1.4.1 geri dönüş noktası](https://github.com/Efeberkcetinbas/chrono-racers/tree/checkpoint/v1.4.1-before-1.5) (`5e44084`).

Yayın paketi `181d59b` oyun kodunu ve 1.5.0 protokolünü kullanıyor. Pages ve Render aynı main sürümünden dağıtılmalı ve gerektiğinde birlikte geri alınmalı. Yerel oyun ve sunucu için `npm run dev:online` kullanılır.

- Multiplayer → Create Room → Format. Etap numarasını seçerek pist, tur, hava, sayaç, turbo ve botları düzenleyin. Kapasite ortaktır. Random Championship tekrarsız pist seçer. İlk geri sayımda kadro kilitlenir.
- Yarış bittiğinde bağlı pilotlar sonraki etaba hazır kabul edilir. Beklemek isteyen pilot Ready durumunu iptal edebilir. Host yeni yarışı başlatınca diğer ekranlardaki tekrar kapanır. Sonuçlar sırasında host yetkisi devredilebilir. Rövanş takvimi korur ve tabloyu sıfırlar.
- DNF sıfır puan. Ortak birinciler 25’er puan kazanır. Puan eşitse birincilikten onunculuğa kadar bitiriş sayıları karşılaştırılır. Tam eşitlikte derece paylaşılır. İstatistik ödülleri için iki katılımcı ve en az üç geçerli hamle gerekir. Genel şampiyon maç puanlarına göre belirlenir.
- Yarış içi duraklatma menüsündeki Retire & Spectate o etap için kalıcı DNF verir. Bitirenler otomatik izleyici olur. Özeti Space, Esc veya Skip ile geçebilirsiniz.
- `npm run check`, production build ve paket kontrolü (1,62 / 2,5 MB) geçti. 77 eski ve 8 yeni test geçti. İlk koşuda 5 saniyeyi aşan simülasyon iki işçiyle aynı zaman sınırında geçti. 15/15 Playwright senaryosu geçti (Chrome, Pixel 5 ve iPhone 13 yatay emülasyonu).
- Soket testleri 3/5/10 etap, tekil puan, host devri, tekrar bağlanma, DNF ve rövanşı kapsar. `node scripts/grand-prix.mjs` yerel 4173 ve 3001 portlarında üç etap, iki ekran, ortak birincilik, izleyici kameraları ve tekrar sırasında yeni başlangıç sınar. Üç istemci + yedi botla tek yarışta 447 güncellemede kayıp yoktu. Yeniden bağlanan istemcinin ilk otomatik STOP isteği zaman sınırı dışında reddedildi. Yayın öncesi yerel denemede aynı pilotun aynı turdaki eski zaman damgası reddedildi ve yeni tuş girişi kabul edildi. Eski kayıttaki ret sebebinin hangi zaman eşiği olduğu belirlenemedi. Eşikler değiştirilmedi.
- [Performans](./PERFORMANCE_REPORT.md) · [Yerel görüntüler ve video](./docs/screenshots/v1.5/index.html). Test kayıtları Git dışında tutulur.

## Chrono Racers 1.4.1 · Vehicle & Garage Expansion

20 Aralık 2026 · [Oyun](https://efeberkcetinbas.github.io/chrono-racers/) · [Sunucu sağlığı](https://chrono-racers-friends.onrender.com/health) · [V1.4.0 geri dönüş noktası](https://github.com/Efeberkcetinbas/chrono-racers/tree/checkpoint/v1.4.0-before-1.4.1) (de44003).

Yayın paketi 673aa74 oyun kodunu ve 1.4.1 ağ protokolünü kullanıyor. Pages ve Render aynı main sürümünden dağıtılır. Geri dönüşte iki servis birlikte de44003 sürümüne alınmalı. Fiyat, görsel kalite, ses, çözünürlük ve kronometre korunuyor. İlk STOP kontrolüne sunucu yanıtı ölçümü eklendi. [Karşılaştırmalı ölçümler](./PERFORMANCE_REPORT.md).

- 20 prosedürel model aynı garaj ve yarış bileşenini kullanıyor. Gövde, aks, far, egzoz ve lastik ölçüleri modelden geliyor. Boya ve numara geometriye işleniyor. Dış model, logo, ses kaydı veya doku eklenmedi.
- Yeni araçlar 1.800–12.000 coin. Eski fiyatlar, yükseltmeler ve ödüller korundu. Yerel kayıt anahtarı ve şeması geriye uyumlu. Geçersiz tasarımlar diğer kayıt alanlarını etkilemeden fabrika görünümüne döner. Çevrimiçi seçimler sahiplikten bağımsız ve eşit performanslı.
- [Yerel görüntü galerisi](./docs/screenshots/v1.4.1/index.html) ve [performans raporu](./PERFORMANCE_REPORT.md). Ham ölçüm ve ekran görüntüleri önceki sürümlerdeki gibi Git dışında.
- Tip denetimi, 77/77 mantık ve entegrasyon testi, üretim derlemesi ve boyut denetimi geçti. 15/15 tarayıcı senaryosu geçti. Eski garaj seçicisi yerine görünür araç başlığını kullanan üç ses senaryosu yeniden çalıştırıldı. Pixel 5 ve iPhone 13 yatay emülasyonları kullanıldı.
- Chrome'da 20 garaj ve 20 yarış kontrolü yapıldı. İki ayrı sıkışık grupta 40/40 tekerlek döndü, 10/10 gövdede süspansiyon ve arıza tepkisi izlendi. Her gruptaki 40 alev katmanının başlangıcı en yakın gövde noktasına 0,034 model biriminden daha yakındı.
- Yerel Tropical Rush testinde Orion One, Leviathan, Dust Wolf ve yedi bot yarıştı. İlk denemede sıralı STOP kontrolü zaman aşımına uğradı. Girişler bağımsız izlendiğinde üç istemcide tasarımlar, yağmurda aynı kimlikle dönüş, ortak sonuç ve rövanş doğrulandı. Kare paketleri kozmetik içermedi. Yerel ön izlemede `VEHICLE_QA=1` ile `npm run test:online` bu senaryoyu çalıştırır.
- Ortalama 60 FPS aşıldı. Kare süresi hedefi sağlanmadı.

---

## Önceki sürüm

# Chrono Racers 1.4.0 — World Expansion

19 Aralık 2026 · Yerel `feature/v1.4-world-expansion` · Başlangıç ve geri dönüş etiketi `checkpoint/v1.3.1-before-1.4` (`b471b1b`). [Canlı oyun](https://efeberkcetinbas.github.io/chrono-racers/) V1.3.1'de bırakıldı. GitHub Pages, Render ve ücretli planda değişiklik yok.

- Quick Race ve Practice ekranlarında 10 ayrı parkur, altı sabit hava, piste özel varsayılan, rastgele seçim ve dinamik geçiş var. Eski kayıtların eksik hava alanı piste özel varsayılana dönüşür. Mevcut kariyer etkinlikleri ve ekonomi aynı kaldı.
- Yedi yeni çevre seçilen pist için üretilir. Atmosferde renk, sis, gökyüzü, yüzey parlaklığı, ışıklar, ambiyans ve GPU parçacıkları birlikte değişir. Islak asfalt yansımaları ve far izleri stilize shader efektleridir. Ray tracing kullanılmaz.
- Yerel protokol `1.4.0`. Sunucu oda sahibinin pist ve hava seçimini doğrular. Rastgele seçim yarış başında sunucuda yapılır. Dinamik sırada her profilde 8 saniye sabit hava ve 6 saniye geçiş vardır. İstemciler sunucunun ortak GO zamanı ve hava sırasıyla aynı evreyi hesaplar. Gelecekteki yayında istemci ve sunucu birlikte güncellenmeli.
- Tip denetimi, 55/55 mantık ve entegrasyon testi, 12/12 Playwright testi, üretim derlemesi ve boyut denetimi geçti. Mobil testler emülasyonda yapıldı. Yerel Tropical Rush yarışında üç istemci ve yedi bot ile güneşten yağmura geçiş, yağmurda aynı kimlikle dönüş, ortak sonuç ve güneşli rövanş doğrulandı.
- [Ekran görüntüleri](./docs/screenshots/v1.4/index.html) ve [ölçümler](./PERFORMANCE_REPORT.md) hazır. Görüntüler ve ham veriler yerel QA dizininde, Git dışında. Ortalama FPS hedefi sağlandı. 60 FPS altına düşmeyen kesintisiz akış doğrulanmadı.

---

## Önceki yayın

# Chrono Racers 1.3.1 — Canlı sürüm

19 Aralık 2026 · [Oyunu aç](https://efeberkcetinbas.github.io/chrono-racers/) · [Oyun kodu 8a41b00](https://github.com/Efeberkcetinbas/chrono-racers/commit/8a41b0043f40ace8517b30edd89f8e31af91e1f8) · [GitHub Actions 50531329608](https://github.com/Efeberkcetinbas/chrono-racers/actions/runs/50531329608)

`feature/v1.3-motorsport-polish` dalı `main` ile fast-forward olarak birleştirildi. V1.2 için [geri dönüş etiketi](https://github.com/Efeberkcetinbas/chrono-racers/tree/rollback/v1.2-before-v1.3.1) `rollback/v1.2-before-v1.3.1` doğrudan `d8fcb91` sürümünü gösteriyor. Yayın öncesinde sunucuda açık oda ve bağlantı yoktu.

- **Dağıtım** — Yerel tip denetimi, 35/35 mantık ve entegrasyon testi, 9/9 tarayıcı testi, istemci ve sunucu üretim paketleri ve varlık denetimi geçti. Pages build ve deploy işleri başarılı oldu. Başlık ve menü seri adı olarak V1.3 gösteriyor. Paket sürümü 1.3.1. Canlı HTML ile Pages ayarlarıyla üretilen yerel HTML eşleşti. İki CSS ve beş JavaScript dosyasının SHA-256 özetleri de eşleşti.
- **Sunucu** — [Render sağlık kontrolü](https://chrono-racers-friends.onrender.com/health) başarılı. Mevcut `d8fcb91` dağıtımı ve `1.2.0` protokolü ile uyumluluk doğrulandı. Sunucu çalışma kodu değişmediği için elle dağıtım veya yeniden başlatma gerekmedi. Plan, sunucu ayarları, oyun ve ağ adresleri korundu.
- **Canlı multiplayer** — Üç ayrı Chrome bağlamında iki masaüstü ve bir yatay Pixel 5 emülasyonu ile Neon City'de üç pilot ve iki bot yarıştı. Oyun tarafından oluşturulan davet adresi, oda kodu, WSS, aynı başlangıç zamanı ve sayaç profili, Space ve dokunmatik STOP, bağlantı kesilmesi, aynı kimlikle dönüş, ortak beş araçlık sonuç, rövanş ve çıkış doğrulandı. Ağ ekranındaki örnekte RTT 60,3 ms, jitter 1,2 ms, kayıp 0/239. Çıkıştan sonra açık oda ve bağlantı kalmadı.
- **Canlı tek oyunculu** — Quick Race, duraklatma, devam etme, garajda altı araç ve kariyerde Sunset Warm-Up sınandı. Ayrı bir test profilinde 15 girişle biten iki turluk yarışı, bir sonraki ligin açılmasını ve kaydın yeniden yüklemeden sonra korunmasını doğruladık. Motorsport Lab'da üç pistin güncel geometrileri, hareket, yön değişimi ve parçacıklar gözlendi. Ayrıca önizleme kullanmadan bir Lab yarışında ENGINE FAILURE, PERFECT SHIFT ve bir sollama kaydedildi.
- **Sınırlar** — Mobil doğrulama emülatörde yapıldı. İlk yarış ve geri sayım takılmaları sürebiliyor. %1 Low 60 FPS hedefi karşılanmadı. [Ölçümler ve bilinen sınırlamalar](./PERFORMANCE_REPORT.md) önceki performans çalışmasına ait. Yayın sırasında oyun koduna, yarış dengesine veya kalite ayarlarına müdahale edilmedi.

Kritik yayın hatası saptanmadı. Geri dönüş gerekirse oyun değişiklikleri `main` üzerinde yeni bir geri alma commit'iyle geri çevrilebilir. Yayın kaydı ve etiketler korunur. V1.2'nin Pages çalışması [49395756877](https://github.com/Efeberkcetinbas/chrono-racers/actions/runs/49395756877).

---

## Yayın öncesi geliştirme kayıtları

# Chrono Racers 1.3.1 — Performans düzeltmesi

19 Aralık 2026 · `feature/v1.3-motorsport-polish` · Başlangıç `2e5c959` · Yerel üretim paketi

**Durum** — Takılmalar azaldı. Sabit 60 FPS ve %1 Low hedefi doğrulanmadı. [Performans raporu](./PERFORMANCE_REPORT.md) yöntem, Chrome izleri, koşu tabloları ve kalan darboğazları içeriyor. [Yerel ekran karşılaştırması](./docs/screenshots/v1.3.1/index.html) için altı özgün 1080p PNG kaydedildi. Ham veriler ve görüntüler Git dışında.

| RTX 3050 6 GB · 1080p Medium · 10 araç | V1.3 | V1.3.1 |
|---|---:|---:|
| Normal yarış %1 Low | 18,95 FPS | 37,02 FPS |
| Normal yarış P95 / P99 | 18,2 / 24,3 ms | 17,9 / 18,6 ms |
| Normal yarış en uzun kare, 1,4 sn sonrası | 224,2 ms | 48,5 ms |
| İlk tam yarışta en uzun kare | 254,5 ms | 121,4 ms |
| 10 yarışta 33,33 ms üzeri kare | 13 | 6 |
| Üç istemci açıkken oda sahibinin %1 Low değeri | 22,17 FPS | 28,24 FPS |

İlk hızlanma sırasında GPU raster beklemeleri ve HUD boyama yükü belirgindi. HUD'a yazılan değişkenlerin kapsamı daraltıldı, ilk efektler ve dokular geri sayımda hazırlanıyor. Web Audio tamponlarının sentezi mevcut worker'a taşındı. Parçacık havuzundan GPU'ya yalnız kullanılan aralıklar gönderiliyor. Araç çiftleri, kamera ve ağ interpolasyonunda yinelenen hesaplamalar azaltıldı. Sayaç, STOP zaman damgası, simülasyon ve sunucu kodu korunuyor. Grafik profilleri, üç pist, altı araç, sürüş dengesi, efekt sayıları, kariyer ve kayıt biçimi aynı. Ölçümlerde adaptif kalite kapalı.

## Doğrulama

- `npm run check`, `npm test` (10 dosya, 35/35), `npm run build` (istemci ve sunucu) ve `npm run perf:audit` geçti. Varlıklar 1,54 MB / 2,5 MB. Vite'ın büyük paket uyarısı sürüyor. Three.js parçası sıkıştırılmadan 1.133 kB, gzip 319 kB.
- `npm run test:e2e -- --workers=1` ile masaüstü ve iki mobil tarayıcı profili 9/9 geçti. Eski kayıt geçişi, izole Lab, ses, duraklatma, garaj, ayarlar ve tek tuşla yarış sınandı. Mobil kontroller emülasyonda denendi.
- `node scripts/session.mjs` üretim paketinde 73,90 saniye, 7.396 kare, 25 pencere ve 21 giriş izledi. Sayaç ve RPM şeridi uyumsuzluğu, beklenmeyen araç duruşu, yarış içi React commit ve sayfa hatası sıfır. Kilitli durumda 692 kare izlendi. Yeniden başlatma sonrası 802 × 293 görünümde 10 sıra görünür kaldı.
- 10 tam yarışın her birinde önceki sürümle aynı sonuçlar elde edildi. Yerel multiplayer'da ortak başlangıç ve sonuç, bağlantı kaybı ve aynı kimlikle dönüş, rövanş ve çıkış geçti. Tek pencereli sunucu yarışı ayrıca ölçüldü.
- 716.250 sentez örneği birebir eşleşti. Üç eşleştirilmiş sahnede araç konumu, kamera ayarı, geometri ve parçacık sayıları aynı. Ekran görüntüleri arasında küçük piksel farkları var.
- İlk yarışta ve geri sayımda gecikmeler sürüyor. İlk açılışta ana iş parçacığı tepe süresi arttı. Ana Perfect koşusunda %1 Low geriledi. Üç ek Perfect denemesinde gerileme tekrarlanmadı. Kalite düşürülmedi.

Ana dala birleştirme, uzak depoya gönderim veya dağıtım yapılmadı. Canlı V1.2 ve ücretli Render planı değiştirilmedi. V1.4 kapsamında çalışma yapılmadı.

---

## Sürüm geçmişi

# Chrono Racers 1.3 — Motorsport Polish

19 Aralık 2026 · Yerel geliştirme dalı `feature/v1.3-motorsport-polish`

V1.2 başlangıcı `d8fcb91` üzerinde `checkpoint/v1.2-before-1.3` etiketiyle saklandı. Kaynak, medya ve test çıktıları yerelde. Ana dala birleştirme, uzaktaki depoya gönderim, Pages veya Render dağıtımı yapılmadı. Yayın öncesi kontrol sırasında [Pages](https://efeberkcetinbas.github.io/chrono-racers/) HTTP 200 ve V1.2 başlığıyla, [Render sağlık rotası](https://chrono-racers-friends.onrender.com/health) olumlu yanıt verdi. Canlı oda açılmadı. Sunucu planına dokunulmadı. Arşivdeki ücretsiz plan ifadesi önceki dağıtımı anlatır.

## Uygulama

- P0 ve P1 kapsamında kaynak ve raporlar incelendi, geri dönüş etiketi ve dal oluşturuldu. Üç eğrinin iç ve dış kenarları, bariyer zarfı, üçgen yönleri ve UV dikişleri sınandı. [Önce ve sonra ölçümleri](./PERFORMANCE_REPORT.md) kaydedildi.
- P2 ve P3 kapsamında [Director](./src/game/juice/Director.ts) yarış kayıtlarını okuyarak kamera, sürüş animasyonları, parçacıklar, ses ve HUD için zaman bilgisi sağlar. Onaylanmış tur ve artan ağ sıra numarası kullanılır. Devam eden yarışa katılımda ilk durum sessiz alınır. Rakibin önce en az 0,35 m önde, sonra 0,12 m geride olduğu gözlenir. Geçişler 285 ms toplanır. Sabit kanal aralıkları ve görsel öteleme yarış motoruna geri yazılmaz.
- P4 ve P5 kapsamında düşük, orta ve yüksek devir kayıtları çalışma anında özgün sentezle üretilir. Yakın rakip için bir konumsal motor kanalı, otomatik vites efekti, arıza ve toparlanma eklendi. Ayarlarda yoğunluk, ekran parlaması, kamera sarsıntısı ve azaltılmış hareket bulunur. [Motorsport Lab](http://127.0.0.1:4174/?lab&studio) ödül akışına girmez.
- P6 kapsamında [ölçümler ve sınırlar](./PERFORMANCE_REPORT.md) belgelendi. 1080p Medium'da üç senaryoda da ortalamalar hedefin üzerinde. En yavaş kareler nedeniyle kararlı 60 FPS için ilave inceleme gerekiyor. Ses çıkışı sayısal olarak sınandı. Öznel ses kalitesi onaylanmadı.

## Doğrulama

| Kontrol | Sonuç |
|---|---|
| TypeScript, Vite, sunucu paketi ve boyut denetimi | Geçti. Vite büyük Three.js parçası için uyarı üretti. |
| Vitest | 10 dosyada 35/35. Görsel gözlemci açık ve kapalı aynı tohumla aynı bitiş, sıralama ve yarış kayıtları. Yinelenen ağ durumu, yeniden katılım, ceza zamanlaması ve geçiş gruplama testleri dahil. |
| Playwright | 9/9. Masaüstü Chromium, Android görünümü ve yatay WebKit. Kayıt, garaj, ses kanalları, duraklatma, çıkış ve tek tuş kontrolü. |
| Tarayıcıda tam çevrim dışı yarış | Son koşuda 73,83 saniye, 25 pencere, 9.688 kontrol karesi ve bir geçiş. Göstergede sapma 0, hareket kesintisi 0, ölçüm aralığında React commit sayısı 0. Önceki 10.319 karelik koşuda da sapma görülmedi. |
| Perfect girişi | Normal yarışta SPACE olayıyla 100, PERFECT SHIFT ve yeni turda etkin STOP aynı tarayıcı koşusunda doğrulandı. |
| Yerel Socket.IO | Üç Chrome profili ve iki bot. Aynı başlangıç, yeniden bağlanan aynı pilot, aynı beş sonuç satırı, yeni başlangıç zamanıyla rövanş ve çıkış doğrulandı. |
| Görsel QA | Üç pistin iki kamera yüksekliğinde görüntüleri, efekt kareleri, iki video ve yerel ağ çıktıları kaydedildi. Galeride WebGL shader hatası gözlenmedi. |

Yerel galeri `docs/screenshots/v1.3/index.html` yolundan açılır. 23 PNG ve iki WebM dosyası bu klasördedir ve Git dışında tutulur. `effects.webm` HUD içeren sessiz görüntüdür. `track-audio.webm` yalnızca 3D tuval ve oyunun 12,48 saniyelik stereo ses çıkışını içerir. Mikrofon kullanılmadı. Çözülmüş sesin ilk kanalında örnek tepe 0,148 ve RMS 0,028 ölçüldü.

Sunucu ve paylaşılan yarış kodu korunmuştur. İstemci paket sürümü 1.3.0, bağlantı protokolü 1.2.0 olarak kalır. Yerel üç tarayıcılı koşu, diğer tarayıcı testleriyle eşzamanlı yürütüldüğü için performans karşılaştırmasına katılmadı. Bu koşuda istemci başına 38,1–39,7 FPS ve bir örnekte 278 güncellemede 1 eksik sıra görüldü. Fiziksel cihazlar ve internet üzerinden V1.3 oturumu sınanmadı.

---

## Arşiv · Chrono Racers 1.2 — Friends on Track

15 Aralık 2026 · GitHub Pages ve Render Free

[Oyunu aç](https://efeberkcetinbas.github.io/chrono-racers/) · [Kaynak](https://github.com/Efeberkcetinbas/chrono-racers) · [Hizmet sağlığı](https://chrono-racers-friends.onrender.com/health)

On bağlantılı ayrı canlı koşuda tüm pilotlar yarışı bitirdi. Üç ayrı tarayıcı oturumu canlı HTTPS adresinden WSS ile yarıştı. Doğal bitiş, aynı sonuç, bağlantıya dönüş ve rövanş doğrulandı. GitHub Actions [ilk dağıtım kaydı](https://github.com/Efeberkcetinbas/chrono-racers/actions/runs/49394670103) başarılıdır.

- [Sunucu ve istemci mimarisi](./NETWORK_ARCHITECTURE.md)
- [Multiplayer test raporu](./MULTIPLAYER_TEST_REPORT.md)
- [Türkçe kurulum ve dağıtım](./MULTIPLAYER_DEPLOYMENT.md)
- [Değişiklikler](./CHANGELOG.md)

Yerel V1.0 ve V1.1 yedekleri yayın dışında tutuldu. Tarayıcı profili korunuyor. Odalar RAM'de tutulur. Gerçek oyuncuların farklı fiziksel cihaz ve operatörlerdeki deneyimi ayrıca değerlendirilmelidir.

---

## Arşiv · Chrono Racers 1.1 — Full Throttle

14 Aralık 2026 · Yerel sürüm raporu

[Oyunu aç](http://127.0.0.1:4174/) · [Başlatıcı](./BASLAT.bat) · [Performans ve denge](./PERFORMANCE_REPORT.md)

## Yarış

1. **Mimari** — Yarış motoru mesafeyi ortak saatten ve zamanla değişen hızın integralinden hesaplar. Araç modelleri bu mesafeyi pist boyunca izler. Botlar her pencerenin başında hedef seçer. Boost birikmez.
2. **Akış** — V1.0'da araçlar sonucu beklerdi. V1.1'de sayaç açıkken ve STOP sonrasında 13 m/s taban hareket sürer. Kazançlar ortak anda uygulanır. En yakın iki bitiş 180 ms içindeyse foto finiş gösterilir. 1 ms altı farkta ortak birincilik verilir.
3. **Sayaç** — 1–70, 71–90 ve 91–100 bölümleri için sayı başına Beginner 50/40/35, Normal 32/25/22, Expert 26/20/18 ve Extreme 22/17/15 ms. Normal standart süre 2,96 sn. Önceden duyurulan ritim çeşitliliği varsayılan açık, Turbo Round kapalıdır.
4. **Boost** — 90 puanlık sayaç sonucu 85 boost puanı, 95 sonucu 105, 98 sonucu 125 ve 100 sonucu 150 verir. Temel dönüşüm puan başına 0,155 m. Perfect 1,55 sn içinde 23,25 m ek mesafe sağlar. [Tüm değerler ve formül](./GAME_DESIGN.md) aynı dosyada karşılaştırılabilir.
5. **Overload** — 100 bittikten sonra boost verilmez. 1,05 sn içinde hız en çok %36 azalır ve tabana döner. Transmission kaybı azaltır. Hemen sonraki girişte yeni boost alınabilir.
6. **Seriler** — 90+ seri oluşturur, düşük sonuç veya Overload seriyi keser. Üst üste Perfect özel duyuru üretir. Oynanış dengesi için standart seri ek hız vermez.
7. **Araç ve pist** — Tekerlek dönüşü, virajda direksiyon, gövde yatışı, yanal ayrışma, süspansiyon hareketi, parçacıklar, izler, egzoz, tribünler, bayraklar ve farklı pist aydınlatmaları eklendi.
8. **Kamera** — İleri bakış, hızla artan görüş açısı, Perfect ve sollama vurgusu, bitiş yakınlaşması, fare tekerleği ile zoom ve hareket azaltma seçenekleri bulunur.

## Ses

9. **Miks** — Master %65, müzik %30, motor %35, efekt %55, arayüz %30 ve ortam %20. Altı kanalda yumuşak kazanç geçişi, ana çıkışta 5,2 kHz filtre, kompresör ve tepe payı bulunur. Perfect ve bitişte müzik kısa süre geri çekilir.
10. **Motorlar** — Rookie üst harmonik, Storm hava gürültüsü, Bull alçak temel frekans, Apex yüksek devir, Phantom GT turbo sesi ve Nova X frekans modülasyonu kullanır. Hız değiştikçe oynatma oranı ve ses seviyesi değişir. Overload kesik motor sesi üretir.
11. **Müzik** — Özgün sekiz ölçülük ritimlerde bas, davul, akor ve melodi katmanları var. Menu, Garage, Race, High, Final, Victory ve Results arasında yumuşak geçiş yapılır. Yakın rakipler yoğunluğu yükseltir. [Lab](http://127.0.0.1:4174/?lab) içindeki Settings ekranında tüm motorlar, müzikler ve efektler tek tek denenebilir.

## Denge ve doğrulama

12. **Botlar** — 160 simülasyonda Normal gruptaki 12.627 bot sonucunun %21,60'ı 90+, %7,23'ü 95+, %0,61'i Perfect ve %4,07'si Overload oldu. Botlarda oyuncuya göre sonradan ayarlanan gizli hız çarpanı yoktur.
13. **Süre** — Aynı hedef dizisinde ortalama 103,35 saniyeden 71,25 saniyeye indi. Sapmalı Normal grubunda süre 72,86 saniye oldu. İlk boost ortalama 3,41 saniye, ilk sollama gerçekleştiği 54 yarışta ortalama 20,62 saniye sürdü.
14. **Simüle edilen oyuncu** — 92 hedefli ve ±300 ms sapmalı 60 koşuda 90+ %61,36, 95+ %25,08, Perfect %2,14, Overload %5,74. Bu değerler insan oyuncu ölçümü değildir.
15. **Performans** — RTX 3050 6 GB Laptop GPU, Medium, 1080p, 10 araç. Chrome 78,42 ve Edge 79,87 FPS ortalaması. Her ikisinde p95 kare süresi 24,2 ms. Sabit 60 FPS kanıtlanmadı.
16. **Testler** — TypeScript, 19 Vitest, 9 Playwright testi, üretim derlemesi ve boyut kontrolü geçti. Tam yarışta 4.862 kare örneğinde durma veya sayaç uyumsuzluğu gözlenmedi. [Ayrıntılar](./PERFORMANCE_REPORT.md) ölçüm koşullarını ve tekrarlama komutlarını içerir.
17. **Kayıt** — Mevcut `chrono-racers-profile-v1` anahtarı ve sürümü korundu. Eksik alanlar varsayılanlarla doldurulur. Coin, seçili araç, sahiplik, seviyeler, kariyer, istatistikler ve ayarlar taşınır. Önceki ses ayarları yeni profil değerlerine zorlanmaz. Geçiş örnek V1.0 verisiyle denendi. Lab, `chrono-racers-lab-11` kullanır. Önceki proje yedeği tarayıcı profilini içermez.
18. **Sınırlar** — Gerçek oyuncularla zorluk ve uzun süreli dinleme konforu değerlendirilmedi. Mobil cihazlar emüle edildi. Çok kısa sayı pencereleri düşük kare hızında atlanabilir. Şerit ayrımı görseldir. Keskin virajlarda tüm olası yakınlaşmalar için model kesişmesi dışlanamadı. Uzun süreli GPU bellek testi yapılmadı. Bazı menüler İngilizce ve Türkçeyi birlikte kullanıyor.
19. **Görsel kayıt** — 16 PNG ve WebM yerel proje arşivinde saklanır.
20. **Başlatma** — Windows'ta [BASLAT.bat](./BASLAT.bat) dosyasına çift tıklayın. Açık sunucu varsa aynı adresi kullanır. Quick Race ve Start Race ile başlayın. Space veya STOP sonucu kilitler. Esc duraklatır. [Kurulum ve komutlar](./README.md) proje kökündedir.

Proje mevcut klasöründe güncellendi. GitHub'a gönderim veya yayın yapılmadı.
