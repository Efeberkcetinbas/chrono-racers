# Friends on Track 1.2 · Performans raporu

15 Aralık 2026 · RTX 3050 6 GB Laptop GPU · Chrome 158, Edge 159 · WebGL2

| Senaryo | Çözünürlük | Araç | FPS ortalaması | Kare aralığı p95 |
|---|---|---:|---:|---:|
| V1.2 yerel botlar · Chrome | 1920 × 1080 | 10 | 139,60 | 12,2 ms |
| V1.2 yerel botlar · Edge | 1920 × 1080 | 10 | 135,58 | 12,4 ms |
| V1.2 canlı oda · Chrome | 1920 × 1080 | 10 | 137,66 | 12,3 ms |

İlk iki satırda [ölçüm betiği](./scripts/measure.mjs) yerel üretim paketini 22'şer saniye çalıştırdı. Üçüncü satırda [canlı koşu](./scripts/grid.mjs) GitHub Pages ve Render arasında bir tarayıcı, dokuz Socket.IO istemcisi ve 4.221 tarayıcı karesi kullandı. Tümünde grafik profili Medium ve adaptif kalite açıktı. Tuval çözünürlüğü değişmedi. Bunlar penceresiz tarayıcı kare çağrılarıdır. Sistem yükü ve kare zamanlaması değiştiğinden V1.1'e göre fark doğrudan yazılım hızlanması olarak yorumlanmamalıdır.

## Sunucu ve aktarım

- Canlı on araçta ortalama 16,08 güncelleme/sn, en büyük JSON durum mesajı 847 bayt ve sunucu döngüsü p95 0,079 ms ölçüldü. Mesaj ölçüsü Socket.IO, WebSocket ve TLS ek yüklerini içermez. Dokuz bağımsız istemcinin son RTT değerleri 59–68 ms aralığındaydı.
- Üç eşzamanlı Chrome sayfası ve iki botla farklı bir koşuda ortalamalar 82,7–83,6 FPS arasında değişti. [Ayrıntılı test raporunda](./MULTIPLAYER_TEST_REPORT.md) RTT, onay, jitter ve rövanş sonuçları bulunur.
- Aynı anda on dolu odanın uzun süreli yük testi yapılmadı. Oda başına 10, toplamda 10 oda uygulama sınırıdır.
- Çevrim içi kod menüden girilince ayrı paket olarak yüklenir. Anlık konumlar 14 öğeli tampon üzerinden okunur. Kareler React ağacına yayınlanmaz. Göstergeler ve Web Audio mevcut yarış ekranını kullanır.
- Yerel üretim varlıkları 1.583.866 bayt, 1,51 MiB. 2,50 MiB bütçe geçildi. Three.js paketinin boyut uyarısı devam ediyor. Actions bazı Pages eylemlerinin eski Node hedeflerini Node 24'te çalıştırdığına ilişkin uyarı verdi.

---

## Arşiv · Full Throttle 1.1 — Performans ve denge raporu

14 Aralık 2026 · Windows · Yerel üretim paketi

## 10 araçlı gerçek tarayıcı ölçümü

Playwright, Chrome ve Edge'i penceresiz modda sırayla açtı. Her birinde 1920 × 1080 çözünürlük, Medium, adaptif çözünürlük, Sunset Circuit ve dokuz bot kullanıldı. ANGLE, NVIDIA GeForce RTX 3050 6GB Laptop GPU ve Direct3D 11 bildirdi. Sayaç açıldıktan itibaren her tarayıcıda yaklaşık 22 saniye boyunca requestAnimationFrame aralıkları ölçüldü. Tuval iki koşuda da 1920 × 1080 kaldı.

| Tarayıcı | Kare | Ort. FPS | Ortalama aralık | p95 | p99 | 25 ms üzeri |
|---|---:|---:|---:|---:|---:|---:|
| Chrome 158 | 1.726 | 78,42 | 12,75 ms | 24,2 ms | 30,2 ms | 21 |
| Edge 159 | 1.758 | 79,87 | 12,52 ms | 24,2 ms | 30,2 ms | 24 |

Ortalama FPS hedefi aşıldı. 60 Hz için 16,67 ms olan kare bütçesi bazı karelerde aşıldı. Kararlı 60 FPS doğrulanmadı. Başka testler çalışırken ilk denemede yaklaşık 63 ve 43 FPS görüldü. Ayarlar ve sistem yükü değiştiği için aradaki fark tek bir optimizasyona bağlanamaz. Bunlar tarayıcı kare çağrılarıdır. Ekran panelinin fiziksel yenileme hızı ölçülmedi. Son küçük mobil yerleşim, pist dekoru ve paylaşılan gölge değişikliklerinden önceki ölçümler yerel V1.1 arşivi içinde. Tekrar için `npm run build` ve `node scripts/measure.mjs` kullanılır.

### Tam yarış ve giriş doğrulaması

V1.1 Chrome oturumu son üretim paketinde 1366 × 768 görünümde 74,29 saniye sürdü. 25 pencere, 21 geçerli giriş ve 4.862 hareket örneği kaydedildi. Bunların 455'inde sonuç kilitliydi. İlerlemenin durduğu örnek sayısı 0, ekrandaki sayı veya ibrenin motorla uyuşmadığı örnek sayısı 0 oldu. React gözlemcisi ilk 10 güncellemeden sonra yarış süresince ek commit kaydetmedi. Tekrar yarışta 802 × 293 görünümde 10 satırın tamamı sığdı. Bu tek oturumda oyuncu sollama yapmadı. Sollama ayrı senaryoda kontrol edildi. Tekrar için `node scripts/session.mjs` kullanılır.

Saat testi 30, 60 ve 144 Hz aralıklarında aynı giriş damgalarıyla aynı bitiş zamanını verdi. Kontrollü örneklemede standart Normal sayacın ilk kare hizasında 30 Hz'de 89, 60 ve 144 Hz'de 100 farklı değer görüldü. Başlangıç fazı değiştirilerek yapılan 100 örneğin 30 Hz'de 66'sında, 60 ve 144 Hz'de tamamında 100 görünüyordu. Gerçek kare gecikmeleri ve daha kısa Expert veya Extreme pencereleri bazı sayıların çizilmesini engelleyebilir. Akıcı ibre kalan süreyi izlemeye yardımcı olur. Bir sonraki sayıya gizli tolerans verilmez. Farklı fiziksel panellerde insan refleksi ölçülmedi.

## Otomasyon ve paket

| Kontrol | Sonuç |
|---|---|
| V1.0 başlangıç denetimi | Vitest 9/9, Playwright 4/4 |
| V1.1 TypeScript ve Vite | Başarılı |
| Vitest | 6 dosya, 19/19 |
| Playwright | 9/9. Masaüstü Chromium, Pixel 5 ve iPhone 13 yatay emülasyonları |
| Üretim varlıkları | 1.506.404 bayt, 1,44 MiB. 2,50 MiB bütçe içinde |
| Three.js paketi | 1.132 kB ham, 318 kB gzip. Vite 500 kB uyarısı sürüyor |

Eski zamanlama ve mesafe testleri yeni pencere, Transmission ve sürekli hareket kurallarına uyarlandı. Testler bağımsız bot kararını, ortak çözümü, çift giriş engelini, duraklatmayı, farklı FPS değerlerini, tüm grid boyutlarını, üç pisti, seri sıfırlamayı, eşit performansı, kesirli finişi, beraberliği, profili ve yeni ses kanallarını kapsıyor. Tarayıcı senaryoları gerçek klavye ve dokunma olaylarını, garajı, yeniden yüklemeyi, ses kaynaklarını ve duraklatmayı kontrol ediyor. Ekran görüntüsü betiği ayrıca gerçek yarış motorunu kontrollü saatle çalıştırıyor. 46,15 ms foto finiş için iki eşit araç aynı hedeflerde kilitlendi. Bu senaryo doğal görülme sıklığı hakkında bilgi vermez.

Pistlerde örneklenmiş eğri tablosu, paylaşılan materyaller, birleştirilmiş araç geometrisi, örneklenmiş çevre nesneleri ve mesafe bazlı araç görünürlüğü kullanılıyor. Her karede sahne nesneleri doğrudan güncelleniyor. Sıralama ve göstergelerin bir bölümü yaklaşık 15 Hz yenileniyor. Parçacık bütçesi varsayılan oyuncuya 12, bot başına 3 adet. 10 araçta en çok 39 parçacık örneği var. Çoklu örnekleme High ve Ultra'da açık. Adaptif kalite gerekirse piksel oranı çarpanını 0,70'e kadar düşürüyor.

## Ses

V1.0 incelemesinde 18 sürekli osilatör gözlendi. V1.1 hazır tamponları yeniden kullanıyor. 16 kaynak sınırı ve 14 kaynaktan sonra efekt kabulünü durduran kontrol var. Chromium testinde altı gain değeri, altı motor, efektler ve müzik geçişleri denendi. Sesli seri testinde en fazla 14 kaynak, örneklenmiş mutlak tepe değeri yaklaşık 0,13–0,16 ölçüldü. Ölçülen aralıkta tam ölçek taşması görülmedi. Arka arkaya üç giriş ve çıkıştan sonra tek menü döngüsü kaldı. Duraklatma AudioContext'i askıya aldı. Bu Windows WebKit sürümü Web Audio sunmadığı için orada sessiz oynanış sınandı. Örnekleme bütün olası tepe noktalarını garanti etmez. Uzun dinlemede ses konforu ayrıca değerlendirilmeli.

## 160 seed tabanlı yarış

Sunset Circuit, Rookie, üç tur, toplam 10 araç, Normal sayaç. Tohumlar her grupta 1000'den başlar. 60 Normal yarış ve 20'şer Easy, Hard, Expert, sabit ritim ve eski hedef denemesi yapıldı. Oyuncu modeli 92 başlangıcına üçgen dağılımlı ±300 ms sapma ekler. Overload ortalamaya sıfır girer. Oyuncu yüzdeleri yarış ortalamaları, bot yüzdeleri tüm bot girişlerinden hesaplanmıştır.

| Politika | Süre | Ort. değer | 90+ | 95+ | Perfect | Overload | Sıra | Coin |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| V1.0, 20 eski hedef koşusu | 103,35 sn | 92,07 | — | — | %20 | %0 | 2,40 | 476,25 |
| V1.1, aynı hedefler | 71,25 sn | 92,00 | %60 | %40 | %20 | %0 | 1,10 | 675,00 |
| V1.1, sabit ritim | 73,09 sn | 87,83 | %63,89 | %26,87 | %3,48 | %3,89 | 1,95 | 427,50 |
| V1.1, Normal değişken | 72,86 sn | 85,94 | %61,36 | %25,08 | %2,14 | %5,74 | 2,30 | 376,67 |

Eski hedefler 82, 88, 93, 97 ve 100'e doğrudan basar. Bu politikanın sıfır Overload üretmesi beklenir. Aynı hedeflerde yarış yaklaşık %31 kısaldı. Yeni hata modeliyle süre 60–90 saniye hedefine uyuyor. Sabit ve değişken grupların büyüklüğü farklı. Gözlenen oranlar eğlence veya insan zorluğu hakkında kesin sonuç vermez.

Normal'de ortalama 22,13 geçerli giriş, 13,68 m ek mesafe/çözüm, 3,41 sn ilk boost, 4,22 kazanılan sıra, 9,45 sıra değişimi ve 3,72 lider değişimi ölçüldü. 54 yarışta ilk sollama ortalama 20,62 sn sonra gerçekleşti. 6 yarışta oyuncu hiç sollama yapmadı. Ortalama ilk iki araç farkı 22,73 metreydi. 6 yarış foto finişle sonuçlandı. Giriş kilitliyken bekleme boyunca otomobil hareket eder. Kilit, kontrolü bir sonraki pencereye kadar kapatır.

| Botlar | Örnek | Ort. | 90+ | 95+ | Perfect | Overload |
|---|---:|---:|---:|---:|---:|---:|
| Easy | 4.338 | 69,30 | %4,47 | %0 | %0 | %6,22 |
| Normal | 12.627 | 79,62 | %21,60 | %7,23 | %0,61 | %4,07 |
| Hard | 3.978 | 84,28 | %38,06 | %13,07 | %2,92 | %3,09 |
| Expert | 3.690 | 88,13 | %51,63 | %24,82 | %7,37 | %1,95 |

Normal botlarda 95+ yaklaşık her 14 sonuçta bir görüldü. Sürekli yüksek değer baskısı gözlenmedi. Hard ve Expert'te aynı politika ortalama 4,40 ve 6,35'inci oldu. Başlangıçtaki 500 coin ile 1.500 coin'lik Storm'a kalan 1.000 coin, 376,67 ortalama ödülle yaklaşık üç yarış eder. Kesin hedeflere basan bir oyuncu daha hızlı ilerler. Ekonomi ve kariyer temposu için gerçek oyuncu denemesi gerekiyor. `npm run simulate -- --reporter=verbose` grup özetlerini verir.
