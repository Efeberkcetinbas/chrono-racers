# V1.2 · Çok oyunculu doğrulama

15 Aralık 2026 · [Canlı oyun](https://efeberkcetinbas.github.io/chrono-racers/) · [Sunucu sağlığı](https://chrono-racers-friends.onrender.com/health) · [İlk başarılı Pages çalıştırması](https://github.com/Efeberkcetinbas/chrono-racers/actions/runs/49394670103)

## Sonuç özeti

| Kapsam | Sonuç |
|---|---|
| V1.1 başlangıç regresyonu | 19/19 Vitest ve 9/9 Playwright |
| V1.2 mantık, entegrasyon ve simülasyon | 28/28 Vitest, 8 dosya |
| V1.2 önceki tarayıcı senaryoları | 9/9. Chromium masaüstü, mobil Chromium ve yatay WebKit |
| Üretim | TypeScript, Vite, sunucu paketi ve boyut kontrolü geçti |
| 2, 5, 10 gerçek Socket.IO bağlantısı | Her grupta ortak başlangıç, aynı sonuç ve aynı odada yeni yarış |
| 5 gerçek bağlantı + 5 bot | 10 araç, tek sıralama ve yeni yarış |
| Yerel Playwright | Üç ayrı profil, mobil STOP, bağlantıya dönüş, sonuç ve rövanş geçti |
| Pages + Render | HTTPS, WSS, davet, sayfa yenileme, STOP, aynı sonuç ve rövanş geçti |
| 10 bağlantılı canlı koşu | Bir gerçek Chrome sahnesi ve dokuz Node Socket.IO istemcisiyle 10 finiş |

## Gerçek bağlantılar ve test saati

[Socket testleri](./tests/multiplayer/sockets.test.ts) her testte gerçek bir HTTP dinleyicisi ve bağımsız Socket.IO istemcileri açar. Kesirli bitiş, beraberlik, doğru pencere ve oturum süresi için sunucu saati kontrollü ilerletilir. Sonuçları gerçek sunucu hesaplar. [Gecikme testi](./tests/multiplayer/latency.test.ts) ile tarayıcı ve yayın koşularında saat gerçek hızda ilerler. V1.1'den gelen 160 tek oyunculu simülasyon ağ testlerinin sayısına eklenmez.

Kontrol edilen olumsuz durumlar arasında geçersiz isim ve kod, kapasite aşımı, yanlış origin, eski protokol, hatalı oturum anahtarı, host yetkisi olmadan ayar ve çıkarma, kimlik veya skor eklenmiş giriş, önceki yarış kimliği, yinelenen STOP, gelecekteki veya eski damga ve hız sınırı bulunur. Yükleme süresi dolduğunda lobiye dönüş, host devri, oturum yenileme, bağlantısızlık sonrası DNF ve kapanış bildirimi sınandı. Sağlık yanıtında yalnızca durum, sürüm ve sayılar var.

## Gecikme deneyi

Normal ve Standard profilinde 100 penceresi [2938, 2960) ms. Bağımsız istemci saatleri birbirinden 100 saniye ayrıldı. Yerel soketlerde gecikme iki yönde zamanlayıcılarla uygulandı. Her pilot 2.949 ms'yi hedefledi. Aşağıdaki değerler bir ölçüm koşusuna aittir. İşletim sistemi zamanlayıcısı gerçek RTT'yi hedefin üzerine çıkarabilir.

| Hedef RTT | Ölçülen RTT | Jitter | Ofset hatası | Sonuç |
|---:|---:|---:|---:|---:|
| 30 ms | 43,5 ms | 4,5 ms | +1,1 ms | 100 |
| 60 ms | 78,2 ms | 4,6 ms | +3,1 ms | 100 |
| 100 ms | 111,1 ms | 3,0 ms | +2,0 ms | 100 |
| 150 ms | 158,4 ms | 4,3 ms | +0,3 ms | 100 |
| 200 ms | 214,7 ms | 2,5 ms | −1,9 ms | 100 |
| 120 ms değişken | 139,6 ms | 12,7 ms | +2,6 ms | 100 |

160 ms üst sınırı, ölçülen tek yön gecikmesini ve sınırlı dalgalanmayı karşıladı. Belirgin asimetri, giriş kuyruğu veya ani bağlantı kaybı bu pencerenin dışına taşabilir. Otomasyonla hedefe isabet etmek insan refleksini ölçmez.

## Gerçek yayın testi

[scripts/online.mjs](./scripts/online.mjs) iki 1280 × 720 masaüstü görünümü ve bir Pixel 5 yatay emülasyonunda farklı adlar, oturum kimlikleri ve WSS bağlantıları kullandı. İlk pilot oda açtı. Diğerleri küçük harfle yazılan oda parametresinden katıldı. Mobil sayfa yenilendi. Neon City'de tek tur ve iki bot seçildi. Başlangıç zamanı, parkur, ilk profil, sıra ve pencere numarası karşılaştırıldı. Esc açıldığında ilerleme sürdü. Bir pilotun ağı kesilip geri açıldı ve sayfa yenilendikten sonra Reconnect ile aynı kimlik ve yarışa dönüldü.

Üçü de aşağıdaki tabloyu aldı. Ardından aynı odada yeniden hazır olunup farklı başlangıç zamanıyla ikinci yarış başladı. Yeni STOP kabul edildi. Test sonunda sağlık yanıtı sıfır aktif oda ve sıfır bağlantı gösterdi.

| Sıra | Pilot | Araç | Süre |
|---|---|---|---:|
| 1 | Çağrı | Storm | 28,127 sn |
| 2 | DASH · bot | Bull | 28,664 sn |
| 3 | Efe | Rookie | 29,149 sn |
| 4 | MILA · bot | Storm | 31,025 sn |
| 5 | Deniz | Storm | 31,297 sn |

Örnek ağ panelinde RTT 71,1 ms, jitter 2,2 ms, STOP yanıtı 70,9 ms, tampon 110 ms, durum aktarımı 15,7 Hz ve 203 sıra geçişinde sıfır eksik mesaj görüldü. Üç tarayıcıda ölçülen ortalama kare hızları sırasıyla 83,6, 82,7 ve 83,1 FPS oldu. Bunlar aynı bilgisayardaki ayrı tarayıcı profilleridir. Fiziksel telefon, ayrı mobil operatör veya farklı şehirlerdeki arkadaşlarla oyun testi yapılmadı.

## 10 araçlı canlı koşu

[scripts/grid.mjs](./scripts/grid.mjs) önce Pages'te botlu Quick Race ve klavye kilidini kontrol etti. Bu sırada Socket.IO bağlantısı açılmadı. Sonra 1080p Chrome pilotu oda açtı. Dokuz bağımsız ağ istemcisi katıldı. İlk pencerede zamanlanmış dokuz girişin tamamı sunucudan 100 onayı aldı. Dokuz istemcinin sonuç verileri eşitti ve tarayıcıda 10 satır vardı. On araç bitirdi. Bu koşu dokuz insan oyuncunun tepkisini veya on ayrı GPU'nun performansını temsil etmez.

## Tekrar çalıştırma

- `npm test` tüm Vitest gruplarını çalıştırır. `npm run test:multiplayer -- --reporter=verbose` yalnızca soket gruplarını çalıştırır.
- `npm run build` ardından `npm run test:e2e -- --workers=1` önceki tarayıcı testlerini çalıştırır.
- `npm run dev:online` açıkken başka terminalde `npm run test:online` yerel tarayıcı kontrolünü çalıştırır.
- [Canlı test komutu](./MULTIPLAYER_DEPLOYMENT.md) ve `node scripts/grid.mjs` gerçek hizmette geçici odalar açar. Otomatik CI dağıtımı bu canlı testleri kendi başına başlatmaz.
- PNG ve sayısal sonuçlar yerelde `docs/multiplayer/local` ve `docs/multiplayer/live` klasörlerine kaydedilir. Yedekler ve tarayıcı kayıtları GitHub'a yüklenmez.
