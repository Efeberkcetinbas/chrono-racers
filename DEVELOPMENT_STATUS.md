# Chrono Racers 1.2 — Friends on Track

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
