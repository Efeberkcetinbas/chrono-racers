# V1.5.0 · Grand Prix performans kontrolü

20 Aralık 2026 · Yerel production build, RTX 3050 Laptop 6 GB, Chrome / ANGLE D3D11, Grand Prix Stadium, 1920 × 1080 Medium, Race Camera, adaptif kalite kapalı. Her değer V1.4.1 → V1.5.0 sırasıyla verildi. Aynı seed, 10 farklı araç, 16 saniyede tüm gruba 10 Perfect / Overload. Bunlar tek istemcide yarış sırasında ölçüldü. Podyum ve tekrar oynatma ölçüme dahil değil.

| Hava | Ort. FPS | %1 Low FPS | P95 ms | P99 ms | En uzun ms |
|---|---:|---:|---:|---:|---:|
| Yağmur | 102,08 → 87,57 | 19,09 → 17,07 | 18,2 → 18,3 | 24,2 → 24,4 | 169,7 → 199,9 |
| Kar | 109,24 → 96,77 | 41,24 → 39,29 | 18,2 → 18,2 | 18,4 → 24,2 | 30,1 → 30,4 |
| Gece | 105,16 → 88,44 | 41,71 → 36,21 | 18,2 → 18,4 | 18,4 → 24,4 | 30,4 → 30,5 |
| Yağmur, önce V1.5 çalıştırıldı | 75,19 → 91,41 | 15,50 → 17,40 | 24,3 → 18,3 | 30,4 → 24,4 | 290,8 → 187,7 |

İlk ölçümde üç ortalama da düştü. En uzun yağmur karesi iki sürümde de ilk 10 kare içindeydi. Ters sırada sonuç değişti. Yağmurda kalıcı bir fark kanıtlanmadı. Kar ve gecede P99 artışı tek koşuda gözlendi. Ortalama 60 FPS aşıldı, %1 Low 60 FPS sağlanmadı. Çözünürlük ve efekt bütçesi aynı. En yüksek çizim çağrısı sayıları her iki sürümde 36 / 40 / 40.

Özet için 4096 karelik Float32 tamponu (10 araçta 1.507.328 bayt) ve en çok 96 olay ayrılır. En fazla 12,5 Hz örnekleme ve son kare alınır. Bu sınır yalnızca kayıt verisini kapsar. Yeniden oynatım aynı WebGL tuvalinde ayrı bir görsel durum kullanır. Görüntüler, olaylar ve video ağ paketlerine eklenmez. Ham ölçümler yerel `docs/screenshots/v1.5/{before,after,rain-141,rain-150}/perf.json` dosyalarında.

## V1.5.0 yayın öncesi ölçüm

Aynı donanımda, 1080p Medium, 10 farklı araçlı yağmur testi ve 10 eşzamanlı efekt dalgası. Yerel Chrome'da yalnızca test sırasında kayıt yönteminin giriş ve çıkışı ölçüldü. 2.570 çağrıda 191 örnek ve 13 olay, toplam 11,9 ms, P99 0,1 ms, en uzun çağrı 0,5 ms. Kayıt sırasında izlenen WebGL çizim, kaynak oluşturma ve yükleme çağrısı sayısı sıfırdı. Bu ölçüm GPU'nun toplam süresini veya sürecin toplam belleğini göstermez. Tampon 1.507.328 bayt kaldı. Kayıt kapatılmadı, kalite değiştirilmedi.

Yerel üç istemcili Tropical Rush yarışında oda sahibi ayrılıp aynı pilot olarak döndü. Sunucunun hesapladığı giriş yaşı kasıtlı geciktirilen STOP için 769,6 ms (160 ms üst sınırını aştı), aynı turun yeni klavye girişi için 12,6 ms idi. İlk istek reddedildi, ikincisi kabul edildi. Kontrol tekrarında da 330,5 ms reddedildi, aynı turda 5,6 ms kabul edildi. Önceki testte yaş, jitter ve saat farkı kaydedilmediğinden o tek reddin asıl nedeni belirsiz. Saat eşitleme ve gecikme telafisi değişmedi.

## V1.4.1 · Yayın kontrolü

RTX 3050 Laptop 6 GB, Chrome / ANGLE D3D11, Grand Prix Stadium, RACE, 1920 × 1080 Medium. Adaptif kalite kapalı. Her satırda aynı 10 farklı araç, aynı sırayla 16 saniyede 10 eşzamanlı Overload / Perfect patlaması. Her çift önce 673aa74, sonra tam boy bildirim ön hazırlığı denemesini gösterir.

| Hava | FPS | %1 Low | P95 ms | P99 ms | En uzun ms |
|---|---:|---:|---:|---:|---:|
| Yağmur | 80,85 / 97,01 | 16,86 / 14,83 | 24,2 / 18,2 | 30,4 / 24,3 | 157,4 / 181,9 |
| Kar | 121,22 / 123,86 | 47,56 / 52,11 | 12,4 / 12,3 | 18,3 / 18,2 | 30,4 / 24,6 |
| Gece | 122,03 / 122,28 | 40,53 / 50,40 | 12,3 / 12,3 | 18,2 / 18,3 | 91,3 / 24,4 |

Ayrı Chrome Performance kayıtlarında ilk Overload sırasında yağmurda 237 ms, kar ilk çalıştırıldığında 224 ms kare aralığı görüldü. Chrome GPU raster kuyruğunda aynı anlarda 211 ve 209 ms süren RasterDecoder flush işlemleri vardı. İlk sıçramada yeni WebGL programı, geometri veya doku yüklemesi kaydedilmedi. Hava ve yarış parçacık havuzları, dinamik tampon aralıkları, shader ve doku ön hazırlığı ile V1.3.1 ses işçisi korunuyor. Her sıçramanın nedeni kesinleşmedi.

Yağmur tekrarında deneme 116,36 FPS, %1 Low 21,89 FPS, P95 18,1 ms, maksimum 181,9 ms verdi. En uzun kare uzadığı ve %1 Low tutarlı iyileşmediği için deneme geri alındı. Yayın kodu ilk sütunlardaki 673aa74 ile aynı. %1 Low 60 FPS hedefi sağlanmadı. Ham ölçümler yerel docs/screenshots/v1.4.1/release dizininde.

İlk STOP zaman aşımında sunucu yanıtı kaydedilmemişti. Test artık giriş ile LOCKED gözlemini eşzamanlı başlatır ve ilk sunucu yanıtını kaydeder. Yerel üç istemcili tekrarda ilk klavye ve dokunma kabul edildi (38 ve 25 ms). Eski zaman aşımının kaynağı kanıtlanamadı. Zamanlama pencereleri ve giriş toleransları aynı kaldı.

---

# V1.4.1 · Araç ve garaj testi

20 Aralık 2026 · Yerel üretim paketi · Chrome, ANGLE D3D11, RTX 3050 Laptop 6 GB · 1920 × 1080 Medium · RACE kamera · Adaptif kalite kapalı

Grand Prix Stadium'da her koşu 16 saniye sürdü. Her grupta 10 farklı araç aynı anda 10 kez sırayla Overload ve Perfect aldı. Hücreler ilk koşuyu ve tekrarı gösterir.

| Araç ve hava | Ortalama FPS | %1 Low | P95 ms | P99 ms | En uzun ms |
|---|---:|---:|---:|---:|---:|
| Vortex GP · yağmur | 78,20 / 82,29 | 16,87 / 16,39 | 24,3 / 18,7 | 30,4 / 24,5 | 212,2 / 157,5 |
| Glacier RX · kar | 71,11 / 80,76 | 29,93 / 29,80 | 24,3 / 24,2 | 30,3 / 30,3 | 37,1 / 42,3 |
| Orion One · gece | 90,54 / 103,97 | 29,46 / 31,82 | 24,2 / 18,3 | 30,3 / 24,4 | 42,5 / 42,6 |

**Kararlı 60 FPS sağlanmadı.** Altı koşunun ortalaması 60 FPS üzerinde. P95 tüm koşularda 16,67 ms'yi aştı. En uzun kareler ilk test olan yağmurda görüldü. İlk kullanım ve hava etkileri ayrı ölçülmediğinden neden ayrıştırılamadı. %1 Low en yavaş ⌈N/100⌉ karenin ortalama süresinden hesaplandı. Başka pist ve yüklerle yapılan V1.4.0 testleriyle doğrudan kıyaslanmamalı.

- Gövdeler yalnızca kullanılan modeller için üretilir. Model değişiminde eski gövde bırakılır. Renk, desen ve yarış numaraları ek doku kullanmaz. 40 tekerlek jant tipine göre en çok dört instanced çizimde işlenir. Mevcut 900 yuvalı efekt havuzu korundu. En çok 40 çizim ve 447 aktif yarış parçacığı ölçüldü.
- Aynı GPU üzerinde üç eşzamanlı istemciyle yerel yarışta 41,6–42,4 FPS ölçüldü. Bu ayrı bir iş yükü. Ağ örneğinde RTT 8,2 ms, jitter 4,0 ms, kayıp 1/400.
- Üretim varlıkları 1,60 MB / 2,50 MB. Three.js paket boyutu uyarısı sürüyor. Yerel ön izlemeyi 4173 portunda başlatıp `VEHICLE_QA_URL=http://127.0.0.1:4173/` ile `node scripts/vehicle-qa.mjs perf` çalıştırılabilir. [Galeri](./docs/screenshots/v1.4.1/index.html), perf-first.json ve perf.json yerel QA dizininde.

---

## Önceki sürümler

# World Expansion 1.4.0 · Yerel performans

19 Aralık 2026 · Chrome 159.0.8154.59 · ANGLE D3D11 · RTX 3050 6 GB Laptop · 1920 × 1080 Medium · 10 araç · RACE kamera · adaptif kalite kapalı

| Pist ve yük | FPS | %1 Low | P95 ms | P99 ms | En uzun ms | 33,33 ms üstü |
|---|---:|---:|---:|---:|---:|---:|
| Sunset Circuit · Perfect × 10 | 85,29 | 20,64 | 18,5 | 24,5 | 115,0 | 7 |
| Sunset Circuit · Overload × 10 | 95,81 | 32,98 | 18,3 | 24,4 | 48,4 | 2 |
| Monaco Coast · yağmur | 121,17 | 33,90 | 18,1 | 24,3 | 109,0 | 1 |
| Frozen Alps · kar | 91,29 | 36,20 | 18,4 | 24,4 | 36,5 | 2 |
| Grand Prix Stadium · güneşten gün batımına | 95,19 | 38,13 | 18,3 | 24,3 | 30,6 | 0 |

**Ortalama 60 FPS aşıldı. Kararlı 60 FPS sağlanmadı.** İlk seride beş koşuda da P95, 16,67 ms bütçesini aştı. Tekil uzun kareler özellikle ilk Perfect ve yağmurlu Monaco'da sürdü. Üç ayrı tarayıcı aynı GPU'da yerel ağ yarışını birlikte çizerken yaklaşık 49–51 FPS ölçüldü. Bu farklı bir yük.

Her sahnede 16 saniye boyunca 1,7 saniye arayla on araca aynı anda on kez efekt verildi. Son üç satırda Overload ve Perfect dönüşümlü kullanıldı. Yeni WebGL karelerinin rAF aralıkları ölçüldü. %1 Low, en yavaş ⌈N/100⌉ aralığın ortalamasından hesaplandı. İlk seride 36–39 çizim çağrısı ve en çok 449 aktif yarış parçacığı görüldü. Atmosfer için tek çizimde 1.200 hava ve 340 su püskürtme yuvası ayrıca ayrıldı. Çözünürlük değişmedi.

On pistte WebGL'e yüklenen yol tamponları tarandı. Birleşim farkı 0, dış raylar arası genişlik 10,76 m ve en küçük yatay üçgen çift alanı 0,00839 m². Ayrı geometri testlerinde 1.024 örnek üzerinden merkez, kenar ve bariyer kesişimleri denetlendi. Pist başına aynı tohum ve girişlerle Sunny, Heavy Rain ve Dynamic koşularında sıralama, skor ve bitiş zamanı eşleşti.

`npm run build` ardından `node scripts/world-qa.mjs gallery` ve `node scripts/world-qa.mjs perf` çalıştırın. [Görüntüler](./docs/screenshots/v1.4/index.html) ve ham veriler yerel `docs/screenshots/v1.4/` dizinindedir. İstemci varlıkları 1,56 MB, bütçe 2,5 MB. Vite'ın Three.js paket boyutu uyarısı sürüyor.

## Aynı koşullarda tekrar

Sunset Circuit'te arşivlenmiş V1.3.1 üretim paketi aynı Chrome, kamera, çözünürlük, araç ve efekt ayarlarıyla ölçüldü. İlk ölçümde eski sürümün eksik sekme simgesi 404 döndürdü. Tekrarda yalnızca bu simgenin konsol hatası filtrelendi.

| Koşu | FPS | %1 Low | P95 ms | P99 ms | En uzun ms | 33,33 ms üstü |
|---|---:|---:|---:|---:|---:|---:|
| 1.3.1 ilk · Perfect | 88,91 | 15,27 | 24,1 | 30,3 | 327,2 | 7 |
| 1.3.1 ilk · Overload | 87,35 | 29,61 | 24,1 | 30,2 | 42,6 | 5 |
| 1.3.1 tekrar · Perfect | 138,34 | 27,46 | 12,2 | 18,2 | 218,0 | 5 |
| 1.3.1 tekrar · Overload | 149,33 | 45,54 | 12,1 | 12,4 | 103,0 | 1 |
| 1.4.0 tekrar · Perfect | 136,04 | 34,86 | 12,2 | 18,3 | 66,6 | 5 |
| 1.4.0 tekrar · Overload | 148,01 | 71,05 | 12,1 | 12,3 | 24,5 | 0 |
| 1.4.0 tekrar · Monaco | 153,14 | 62,10 | 12,0 | 12,3 | 24,2 | 0 |
| 1.4.0 tekrar · Frozen Alps | 139,45 | 49,05 | 12,2 | 18,2 | 30,0 | 0 |
| 1.4.0 tekrar · Stadium | 145,35 | 54,04 | 12,2 | 12,4 | 36,5 | 1 |

Tekrarda iki sürümün P95 süreleri Sunset Circuit'te eşleşti. V1.4.0'da çizim sayısı 34'ten 37'ye çıktı. Ortalama FPS farkı Perfect'te −%1,7 ve Overload'da −%0,9. İki serinin değişkenliği bu farktan büyük. Kesin bir gerileme veya iyileşme sonucu çıkarılamaz. İkinci seride de Perfect, Frozen Alps ve Stadium için %1 Low 60'ın altında kaldı. İlk ölçümler `perf-first.json` ve `reference-first.json`, tekrarlar `perf.json` ve `reference.json` dosyalarında.

---

## Önceki sürümler

# Chrono Racers 1.3.1 — Kare süreleri

19 Aralık 2026 · Yerel dal `feature/v1.3-motorsport-polish` · V1.3 `2e5c959` → V1.3.1

**Normal yarışta %1 Low 18,95 → 37,02 FPS, en uzun kare 224,2 → 48,5 ms.** İlk hızlanmadaki büyük sıçramalar kısaldı. 10 tam yarışta 33,33 ms üzeri aralık sayısı 13'ten 6'ya düştü. İlk yarışta GO'dan 179 ms sonra hâlâ 121,4 ms'lik bir kare var. Bu aralık, 1,4 saniyeden sonra başlayan normal yarış örneğinin dışında kalıyor.

**Hedef kısmen karşılandı.** Altı temel koşuda ortalama 60 FPS aşıldı. %1 Low hiçbirinde 60'a ulaşmadı. P95 sadece Desert Canyon ve Overload'da 16,67 ms altında kaldı. P99 en iyi koşuda 18,3 ms. Neon City'de 33,33 ms üzeri kare sayısı birden ikiye çıktı, Overload'ın en uzun karesi ve ana Perfect ölçümünün %1 Low değeri geriledi. Kalite profilleri ve efekt yoğunluğu değiştirilmedi.

## Aynı ayarlarda karşılaştırma

Okun solunda yeniden ölçülen V1.3, sağında V1.3.1 var. Her iki sürümde RTX 3050 6 GB Laptop, Chrome 159, 1080p Medium, 10 araç ve sabit çözünürlük kullanıldı.

| Senaryo | Ort. FPS | %1 Low FPS | P95 ms | P99 ms | En uzun ms | 33,33 ms üstü kare |
|---|---:|---:|---:|---:|---:|---:|
| Sunset Circuit · normal | 103,99 → 124,31 | 18,95 → 37,02 | 18,20 → 17,90 | 24,30 → 18,60 | 224,20 → 48,50 | 6 → 3 |
| Desert Canyon · normal | 108,55 → 125,90 | 40,01 → 47,15 | 18,10 → 12,60 | 24,20 → 18,30 | 30,40 → 29,70 | 0 → 0 |
| Neon City · normal | 111,18 → 117,40 | 35,27 → 39,62 | 18,20 → 18,00 | 24,10 → 18,50 | 90,80 → 42,40 | 1 → 2 |
| Perfect × 10 | 104,89 → 113,69 | 39,47 → 36,48 | 18,20 → 18,10 | 24,20 → 23,90 | 30,40 → 66,80 | 0 → 1 |
| Overload × 10 | 110,35 → 126,98 | 39,66 → 44,76 | 18,20 → 12,50 | 18,60 → 18,40 | 36,40 → 42,20 | 1 → 1 |
| Yoğun sollama · 10 geçiş | 113,02 → 117,17 | 39,48 → 43,74 | 18,10 → 18,10 | 18,50 → 18,40 | 42,40 → 30,10 | 2 → 0 |

### Perfect testi ve ilk açılış

Ana koşudaki gerileme, 3,047 saniyede görülen 66,8 ms'lik tek aralıkla birlikte kaydedildi. Ayrıca her sürüm için yeni bir Chrome sürecinde, pist testlerini çalıştırmadan, sırayla üç yeni sayfada Perfect × 10 tekrarlandı.

| Senaryo | Ort. FPS | %1 Low FPS | P95 ms | P99 ms | En uzun ms | 33,33 ms üstü kare |
|---|---:|---:|---:|---:|---:|---:|
| İlk sayfa | 112,99 → 115,44 | 20,07 → 31,48 | 18,10 → 18,10 | 24,30 → 24,10 | 381,60 → 78,50 | 6 → 4 |
| İkinci sayfa | 108,76 → 116,74 | 38,11 → 39,53 | 18,20 → 18,10 | 24,10 → 18,70 | 36,30 → 48,40 | 2 → 1 |
| Üçüncü sayfa | 111,24 → 118,05 | 42,29 → 43,27 | 18,10 → 18,00 | 18,50 → 18,40 | 30,30 → 30,40 | 0 → 0 |

İlk sayfada en uzun aralık 381,6 → 78,5 ms oldu. Ana ölçümdeki gerileme bu üç ek denemede %1 Low açısından tekrarlanmadı. Test sırası ve ilk kullanım farklı sonuçlar verebildiği için iki grubu birleştirmedim.

## Arka arkaya 10 tam yarış

| Senaryo | Ort. FPS | %1 Low FPS | P95 ms | P99 ms | En uzun ms | 33,33 ms üstü kare |
|---|---:|---:|---:|---:|---:|---:|
| 1 · ilk açılış | 112,86 → 115,69 | 23,09 → 31,83 | 18,10 → 18,10 | 18,60 → 18,70 | 254,50 → 121,40 | 7 → 5 |
| 2 | 122,28 → 113,86 | 48,58 → 39,18 | 12,80 → 18,10 | 18,30 → 24,00 | 30,30 → 30,50 | 0 → 0 |
| 3 | 117,43 → 120,62 | 42,68 → 46,37 | 18,10 → 18,00 | 18,50 → 18,40 | 30,40 → 30,30 | 0 → 0 |
| 4 | 117,68 → 119,10 | 40,80 → 42,63 | 18,00 → 18,00 | 18,50 → 18,40 | 36,30 → 30,30 | 1 → 0 |
| 5 | 113,96 → 119,56 | 37,11 → 41,91 | 18,10 → 18,10 | 18,70 → 18,50 | 115,30 → 30,30 | 1 → 0 |
| 6 | 115,48 → 117,54 | 47,97 → 43,95 | 18,00 → 18,10 | 18,40 → 18,50 | 30,40 → 36,80 | 0 → 1 |
| 7 | 114,61 → 121,83 | 41,13 → 43,29 | 18,10 → 18,00 | 18,50 → 18,60 | 36,50 → 30,40 | 2 → 0 |
| 8 | 116,00 → 119,99 | 43,69 → 46,75 | 18,00 → 18,10 | 18,40 → 18,40 | 36,60 → 24,70 | 2 → 0 |
| 9 | 113,75 → 125,33 | 40,55 → 45,43 | 18,10 → 17,90 | 23,70 → 18,40 | 30,40 → 30,40 | 0 → 0 |
| 10 | 119,34 → 117,96 | 44,79 → 44,00 | 17,80 → 18,10 | 18,40 → 18,50 | 24,40 → 24,60 | 0 → 0 |
| 2–10 medyanı | 116,00 → 119,56 | 42,68 → 43,95 | 18,00 → 18,10 | 18,50 → 18,50 | 30,40 → 30,30 | 0 → 0 |

Her iki sürümde her yarışta sekiz adet 95, aynı 10 araçlık sıralama ve 24.312,056634 ms ilk bitiş zamanı elde edildi. Her sonuçta 800 ms sonra yarış tuvali kaldırılmıştı ve bir ses kaynağı aktifti. Bu kontrol uzun süreli GPU bellek testi kapsamıyor. İlk yarış sonrası dokuz denemede 33,33 ms üstü aralık 6 → 1, en uzun aralık 115,3 → 36,8 ms. P99 medyanı değişmedi.

## Yerel multiplayer · Neon City

| Render yükü | Ort. FPS | %1 Low FPS | P95 ms | P99 ms | En uzun ms |
|---|---:|---:|---:|---:|---:|
| Tek pencere, 1 pilot ve 9 sunucu botu | 110,54 → 117,41 | 35,15 → 43,46 | 18,10 → 18,10 | 18,60 → 18,50 | 133,10 → 30,40 |
| Üç pencere, 1080p oda sahibi | 48,16 → 63,45 | 22,17 → 28,24 | 30,40 → 24,30 | 36,40 → 30,30 | 139,30 → 85,30 |
| Üç pencere, ikinci masaüstü | 48,13 → 63,10 | 21,74 → 29,64 | 30,40 → 24,30 | 36,50 → 30,30 | 132,70 → 72,60 |
| Üç pencere, Pixel 5 yatay emülasyonu | 47,99 → 63,22 | 20,58 → 28,00 | 30,40 → 24,30 | 36,40 → 30,20 | 145,20 → 78,80 |

Tek pencerede yerel sunucuya bağlı 10 araçla GO'dan sonuç ekranına kadar 33,33 ms üzeri kare sayısı 3 → 0 oldu. Üç pencereli ayrı testte üç pilot ve yedi bot yarıştı. Üç Chrome bağlamı aynı GPU'da eşzamanlı çalıştı. Masaüstü pencereleri 1920 × 1080 ve 1280 × 720, mobil tuval 922 × 336. İki sürümde de ortak başlangıç, dokunmatik ve Space, bağlantı kaybı, aynı kimlikle dönüş, aynı 10 kişilik sonuç, yeni başlangıç zamanı ile rövanş ve çıkış doğrulandı.

Üç pencerede FPS ölçümü ikinci pilot geri döndükten sonra başlıyor ve ağ ekran görüntüsü alımını içeriyor. Çevrimiçi ölçümler tarayıcı rAF aralıklarını kullanıyor. Sunucu yarış tohumları ve canlı giriş zamanları değişebilir. Aynı bilgisayardaki üç pencerenin sonuçları tek cihaz performansı gibi yorumlanmamalı. Oda sahibinde 675 → 677 WebSocket iletisi için eşzamanlı onmessage işleme süresinde P95 0,4 → 0,4 ms, maksimum 3,8 → 2,4 ms. Bu ölçüm sonraki asenkron işleri veya internet gecikmesini kapsamıyor. Canlı Render kullanılmadı.

## İlk yarış neden takılıyordu?

Sunset'te V1.3'ün 1.665 aralığından yalnız 6'sı 33,33 ms'yi geçti. Beşi ilk hızlanmanın 3,37–3,84 saniye aralığında, biri 6,14 saniyede görüldü. Bu altı kare en yavaş 17 karenin ortalamasını belirgin biçimde yükseltti. V1.3.1'de aynı pencerelerde 42,5, 42,4 ve 48,5 ms ölçüldü. Aşağıdaki bağımsız Chrome Performance kaydı, bu kümelenmenin nerede oluştuğunu gösteriyor.

| Chrome DevTools · 16,5 sn, GO sonrası | V1.3 | V1.3.1 | Yorum |
|---|---:|---:|---|
| GPU raster Flush, en uzun | 131,59 ms | 47,25 ms | 16,67 ms üzeri 6 → 4 |
| GPU raster Flush, toplam | 1.104 ms | 455 ms | Grafik sürecinde bekleme dahil geçen süre |
| UpdateLayoutTree, toplam | 2.229 ms | 1.318 ms | Stil hesaplama maliyeti azaldı |
| Layout, en uzun | 13,32 ms | 5,36 ms | Yerleşim süresi |
| Paint, adet ve toplam süre | 4.711 / 828 ms | 2.613 / 412 ms | HUD ve efekt katmanları dahil |
| Ana iş parçacığı FunctionCall, en uzun | 28,85 ms | 8,87 ms | 16,67 ms üzeri 2 → 0 |
| Ana iş parçacığı RunTask, en uzun | 49,43 ms | 31,12 ms | 50 ms üzeri görev yok |
| React commit | 0 | 0 | Yarış penceresi |
| Küçük GC, adet ve en uzun | 12 / 3,62 ms | 26 / 3,10 ms | GC sayısı arttı |
| Büyük GC, adet ve en uzun | 0 / — | 2 / 7,05 ms | Kalan maliyet |
| WebGL compileShader / linkProgram işaretleri | 0 / 0 | 0 / 0 | Geri sayımda çağrı görüldü |
| createTexture / texSubImage2D işaretleri | 1 / 3 | 0 / 0 | V1.3'te en uzun yükleme çağrısı 0,8 ms |
| createBufferSource en uzun | 0,90 ms | 0,70 ms | Düğüm oluşturma tek başına sıçramayı açıklamıyor |
| Profilleme açıkken en uzun kare | 212,2 ms | 109,5 ms | Profilleme ek yük getirir |

**Başlıca bulgu** — İlk efektlerde Chrome grafik sürecindeki `RasterDecoderImpl::DoEndRasterCHROMIUM::Flush` çağrıları art arda uzadı. İlk kayıtta 3,13, 3,26, 3,41 ve 3,56 saniyede yaklaşık 132, 56, 81 ve 103 ms sürdüler. HUD'daki sonuç, rüzgâr, flaş ve sıralama katmanlarının boyanması aynı döneme denk geldi. Ana iş parçacığında ilk ses tamponlarının da oluşturulduğu iki geri çağrı yaklaşık 22 ve 29 ms sürdü. Yeni kayıtta 2,96 ve 5,87 saniyede yine yaklaşık 47 ms'lik iki Flush var. Başlangıçta da gecikme görüldü. Bu olaylar GPU kuyruğunda beklemeyi içerebilir. Kayıt, tek bir CSS kuralına veya sürücü derlemesine kesin süre atfetmeye yetmiyor.

İlk V1.3 yarışındaki büyük duraklamayı React, 50 ms üstü ana iş parçacığı görevleri, GC veya ağ işlemleri açıklamıyor. Offline yarışta ağ trafiği yok. WebGL API işaretleri JS çağrılarını ölçer, sürücünün gizli derlemelerini dışlamaz. Aynı olayın iç içe süreleri toplanmadı. İlk geçişte görülen üç `bufferData` çağrısı her iki sürümde de 0,3 ms veya altında kaldı. Kod incelemesinde araç ve pist geometri ve malzemeleri kurulumda hazırlanıyor. Sürekli yeni gölge haritası çizimi yok. Mevcut temas gölgeleri korundu.

**Başlangıç maliyeti** — Ölçüm penceresinin öncesinde, yarışa giriş ve geri sayım sırasında en uzun ana iş parçacığı görevi 907,0 → 1.262,7 ms, en uzun GPU raster Flush 378,7 → 325,2 ms. Yeni kayıtta ikinci bir 1.081,4 ms ana iş parçacığı görevi de var. İlk açılışta ışıkların akışı aksayabilir. Erken hazırlık bu pencereyi daha pahalı hale getirmiş olabilir. Tek izden sürenin tamamını hazırlığa atamak mümkün değil. Geri sayım süresi, STOP zamanı veya yarış başlangıcı değiştirilmedi.

## Neler değişti?

- **HUD** — Her kare güncellenen yüzde yalnızca RPM şeridine yazılıyor. Sıralama düğümleri saklanıyor, değişmeyen tur, konum, renk ve seri metinleri yeniden yazılmıyor. Geçiş animasyonu yerleşimi değiştirmeden aynı mesafeyi ve süreyi kullanıyor. Ağ göstergesi mevcut 66 ms güncelleme aralığına bağlandı. Sayaç, STOP ve simülasyon bundan bağımsız.
- **İlk kullanım** — Geri sayım uygunsa efekt katmanları ilk 640 ms boyunca 0,003 opaklıkta boyanıyor. Hareket azaltma açıkken ve yarış ortasında yeniden bağlantıda bu adım atlanıyor. Tabela ve isim dokuları sahne kurulurken yükleniyor. Hazırlık maliyeti başlangıca taşındı. Yarışta ek shader derleme çağrısı görülmediği için tüm sahneyi ikinci kez çizme yoluna gidilmedi.
- **Çizim ve kamera** — 900 kayıtlık parçacık havuzu, efekt süreleri, renkler ve üretim kuralları aynı. Dönüş matrisleri doğrudan yazılıyor, duman kamera matrisini paylaşıyor. Sadece kullanılan tampon aralıkları gönderiliyor. Bayrak renkleri ve sınır küresi ilk kurulumda hazırlanıyor. 10 aracın 90 yönlü uzaklık hesabı 45 çift ile yapılıyor. Kamera projeksiyonu yalnızca FOV değiştiğinde yenileniyor. Kamera hareketi, süspansiyon, modeller, grafik profilleri ve gölgeler korunuyor.
- **Ses** — Mevcut müzik worker'ı yakın rakip motorunu ve 19 efekti de hazırlıyor. İlk talepte eksik tampon varsa aynı sentez yerel olarak çalışıyor. Ses tamponları ve motor döngüleri yeniden kullanılıyor. Tek kullanımlık kaynak düğümlerinin davranışı, miks ve müzik aynı.
- **Ağ** — Her araç için geçici interpolasyon fonksiyonu oluşturma kaldırıldı. Sönüm katsayısı kare başına bir kez hesaplanıyor. Paket sıklığı, sunucu otoritesi, gecikme telafisi ve zaman damgaları aynı.

## Görsel ve işitsel kontrol

[Kaydırmalı yerel galeri](./docs/screenshots/v1.3.1/index.html) tam çözünürlüklü altı PNG'yi açar. Ekran görüntülerinde tohum 1234, süre 1,776 sn, olay yaşı 240 ms, RACE, kamera yüksekliği 14, FOV ayarı 44. Araç konumu ve yönü eşleşti. Her iki sürümde 34 çizim çağrısı var. Hazır yüklenen tabelalar nedeniyle o andaki doku sayısı 5'ten 8'e çıktı.

| Görüntü çifti | Parçacık önce → sonra | Geometri önce → sonra | Ort. mutlak RGB farkı / 255 | En az bir kanalda farkı 10'u aşan piksel |
|---|---:|---:|---:|---:|
| [Sunset önce](./docs/screenshots/v1.3.1/before/perfect.png) · [Perfect sonra](./docs/screenshots/v1.3.1/after/perfect.png) | 330 → 330 | 25 → 25 | 0,0263 | %0,099 |
| [Desert önce](./docs/screenshots/v1.3.1/before/overload.png) · [Overload sonra](./docs/screenshots/v1.3.1/after/overload.png) | 333 → 333 | 25 → 25 | 0,0256 | %0,093 |
| [Neon önce](./docs/screenshots/v1.3.1/before/overtake.png) · [Sollama sonra](./docs/screenshots/v1.3.1/after/overtake.png) | 13 → 13 | 24 → 24 | 0,2123 | %0,782 |

PNG'ler piksel düzeyinde birebir aynı değil. Neon City karşılaştırmasında özellikle eğik HUD yazılarında kenar yumuşatma farkı görülüyor. Karşılaştırmada yeniden boyutlandırma yapılmadı. Bu anlık görüntüler bütün animasyon karelerinin özdeş olduğunu kanıtlamaz.

`node --import tsx scripts/compare-pcm.mjs` ile `2e5c959` referansındaki altı motorun üçer katmanı ve 28 efekt aynı rastgelelik dizisiyle yeniden üretildi. 46 mono tampon, 22.050 Hz ve 716.250 örnek için fark sıfır. Bu kontrol miks öncesi ses verisini kapsıyor. Hoparlörden dinleme testi yapılmadı.

## Test düzeni ve tekrar

Her iki sürümde aynı bilgisayar, kurulu Chrome 159.0.8154.59 (penceresiz), ANGLE D3D11, RTX 3050 6 GB Laptop, 1920 × 1080 WebGL, Medium, RACE, 10 araç ve üretim paketi kullanıldı. Adaptif kalite iki ölçümde de kapalıydı. Her offline örnekte tuval boyutu denetlendi. V1.3 arşivindeki 118,86 / 19,30, 96,19 / 35,14 ve 100,91 / 34,18 değerleri eski koşulda ölçülmüştü. Aşağıdaki arşiv korunuyor. Karşılaştırmanın başlangıç noktası, aynı test betiğiyle `2e5c959` üzerinde yeniden ölçülen sabit profildir.

- Pist başına yeni sayfada 1,4 saniyeden sonra 16 saniye, sollama için GO'dan itibaren 24,5 saniye. Lab'da çevrimdışı yarış tohumu 1234. Eşit girdi koşulu için Space olayının zamanı 95 penceresinin 1 ms içine sabitlendi. Sollamada 5, 100, 100, 10, 100, 100, 5, 100 kullanıldı. Bu test girişten ekrana fiziksel gecikmeyi ölçmez.
- Stüdyo testinde on araç aynı anda efekt alıyor. 1,7 saniyede bir, 16 saniyede on tetikleme. Aynı sayfada Perfect, ardından Overload çalışıyor. 10 yarış serisinde Sunset, 1 tur, GO'dan bitişe kadar gerçek süre ve dokuz yeniden başlatma kullanılıyor. Yalnız ekran görüntülerinde sanal saat var.
- Offline ölçüm yeni WebGL kare numarası görülen ardışık rAF zaman damgalarını kullanıyor. FPS 1000 / ortalama ms, %1 Low 1000 / en yavaş ⌈N/100⌉ aralığın ortalaması. P95 ve P99 sıralı aralıklardan ⌊N × p⌋ diziniyle alındı. Tarayıcı zamanları sıklıkla 6,1, 12,1 ve 18,2 ms çevresinde kümelendi. Bunlar monitörde fiziksel sunum ölçümü değil. Tek koşu farkları sistem yüküne ve önbelleğe duyarlı.
- [Ölçüm betiği](./scripts/frame-study.mjs) yerel Vite preview kullanıyor. Önce V1.3 üretim paketini ayrı dizine alın. PowerShell'de `$env:STUDY_BUILD='docs/screenshots/v1.3.1/before/dist'` ile `node scripts/frame-study.mjs before runs` çalıştırın. Son argümanı sırayla `series`, `repeat`, `trace`, `online`, `network` ve `shots` olarak değiştirin. Ağ testleri için yerel 3001 sunucusu açık olmalı. Sonra `Remove-Item Env:STUDY_BUILD`, `npm run build` ve aynı komutları `after` etiketiyle çalıştırın. Yük testlerini eşzamanlı çalıştırmayın.
- Chrome Performance izi CDP Tracing ile devtools.timeline, V8 CPU/GC, Blink, cc, GPU ve kullanıcı işaretlerini içeriyor. `node scripts/trace-study.mjs before` ve `node scripts/trace-study.mjs after` kayıtları özetler. Profilleme koşuları ana tablolara katılmadı. `node scripts/compare-pixels.mjs` iki görüntü grubunu 8 bit RGB olarak karşılaştırır. Ham veriler, Chrome izleri ve PNG dosyaları yerelde `docs/screenshots/v1.3.1/` altında. Bu dizin Git'in dışında tutuluyor.

---

## Önceki sürümlerin arşivi

# Motorsport Polish 1.3 · Performans ve geometri

19 Aralık 2026 · Yerel üretim paketi · Chrome 159.0.8154.59 · WebGL2, ANGLE D3D11 · NVIDIA GeForce RTX 3050 6GB Laptop GPU · 1920 × 1080 Medium · 10 araç

| Koşu | Kare aralığı sayısı | Ort. FPS | %1 düşük FPS | p95 ms | En çok çizim çağrısı | En çok parçacık | En çok ses kaynağı |
|---|---:|---:|---:|---:|---:|---:|---:|
| Quick Race | 1.903 | 118,86 | 19,30 | 12,4 | 33 | 218 | 9 |
| Perfect × 10 | 1.540 | 96,19 | 35,14 | 18,3 | 31 | 392 | 8 |
| Overload × 10 | 1.615 | 100,91 | 34,18 | 18,2 | 34 | 446 | 9 |

**Kararlı 60 FPS doğrulanmadı.** Üç ortalama da 60'ın üzerinde. Stres koşularında p95, 16,67 ms kare bütçesini aştı. En yavaş %1'in ortalama süresi normal yarışta yaklaşık 51,8 ms. Tarayıcı uzun görev gözlemcisi bu örneklerde ana iş parçacığında 50 ms üstünde bir görev bildirmedi. Gecikmelerin tamamının nedeni belirlenmedi. Penceresiz tarayıcı zamanlaması fiziksel ekranın sunum hızından farklı olabilir.

### Tekrarlama ve ölçüm yöntemi

- `npm run build` ardından `node scripts/juice.mjs` çalıştırın. [Ölçüm betiği](./scripts/juice.mjs) kurulu Chrome'u açar. Ham kayıt yerelde `docs/screenshots/v1.3/metrics.json` dosyasına yazılır. Adaptif çözünürlük açıkken üç koşuda da tuval 1920 × 1080 kaldı.
- Her koşuda başlangıçtan sonra 16 saniye örnek alındı. Yeni bir WebGL karesi görülen ardışık tarayıcı karelerinin aralığı ölçüldü. FPS, 1000'in ortalama milisaniyeye bölümüdür. %1 düşük değeri için en yavaş %1'in ortalaması kullanıldı. p95 sıralanmış aralıkların yüzde 95 noktasındadır. Donanım sonuçları tek koşu örnekleridir.
- İlk koşuda sayaç 95'e ulaştığında SPACE gönderildi. Diğer iki koşuda Lab, on aracı yan yana gösterdi ve 1,7 saniyede bir on eşzamanlı tetikleme yaptı. İki koşunun her birinde bu işlem 10 kez tekrarlandı. Normal yarışta kullanılan havuz, efektler ve ses sınırları çalıştı. Stres koşusu görsel sunumu zorluyor. Ağ yükü ölçümü ayrı yapılıyor.
- Çizim çağrıları Three.js renderer bilgisinden, canlı parçacıklar örneklenmiş geometri sayısından, ses kaynakları Web Audio oluşturma ve bitiş olaylarından alındı. Ses çıkışında gözlenen mutlak örnek tepe değerleri sırasıyla 0,125, 0,194 ve 0,168 oldu. Örnekleme bütün olası mikslerde kırpılma olmayacağını garanti etmez. Motorların gerçekçiliği ve dinleme konforu için dinleyici değerlendirmesi yapılmadı.
- Ölçülen bölümden sonra test profilindeki kalan süre ileri sarılıp gerçek **Retry** düğmesi üç kez kullanıldı. Üç sonuç ekranında bir müzik kaynağı, sonraki üç yarışta aynı örnek anında 5 ses, 25 geometri, 5 doku ve 0 canlı parçacık sayıldı. Bu kontrol kapsamlı bellek sızıntısı testi değildir.
- 40 tekerlek ortak geometriyle tek çağrıda, geçici efektler en çok 900 yuvalı havuzdan tek çağrıda çizilir. Uzak araçlarda parçacık sıklığı düşürülür. Yarış sırasında müzik geçişlerinin örnekleri Worker üzerinde hazırlanır. İlk ölçümdeki 69 çağrı, son normal yarışta 33'e indi. Paket 1.607.693 bayt, 1,53 MiB. 2,5 MiB bütçesi içinde. Three.js parçası için Vite boyut uyarısı devam ediyor.

### Pist tanısı

Önceki eğride, ardışık kenar noktalarının yer değiştirmesini merkez teğetine yansıttım. 1.024 eşit aralıklı örnekte negatif sonuç, kenarın geriye katlandığını gösteriyor. Ayrı kutuların sabit boyu da virajların iç tarafında üst üste binmeye ve dışta açıklıklara yol açıyordu. Eski asfaltın yalnızca merkez hattını incelemek bu sorunu yakalamıyordu. Z-fighting her iz için tek başına kanıtlanmadı.

| Pist | Önceki en küçük yarıçap | Yeni yarıçap | ±4,20 ters kenar önce → sonra | ±5,38 önce → sonra |
|---|---:|---:|---:|---:|
| Sunset Circuit | 3,96 | 8,88 | 2 → 0 | 9 → 0 |
| Desert Canyon | 1,17 | 6,34 | 63 → 0 | 87 → 0 |
| Neon City | 1,68 | 6,35 | 64 → 0 | 90 → 0 |

Döngüsel yumuşatma ve eşit aralıklı yeniden örnekleme yalnızca görsel eğriyi değiştirir. Mantıksal pist uzunlukları 430, 455 ve 480 metredir. [Yüzey testi](./tests/unit/surface.test.ts) merkez, asfalt ve bariyer kenarlarını birlikte tarar. Üçgen alanı, yukarı bakan yüzeyler, UV yönü, dikiş ve viraj yarıçapı denetlenir. Chrome'da her pistin 7 ve 38 birim kamera yüksekliğindeki kareleri incelendi. Alçak Desert Canyon çekiminde görülen kaya engeli giderildi. İncelenen kareler bütün yarışın her açısı için garanti oluşturmaz.

---

## Arşiv · Friends on Track 1.2 · Performans raporu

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
