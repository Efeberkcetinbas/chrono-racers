# Changelog

## 1.5.0 — Grand Prix Experience · 20 Aralık 2026

- Özel odalarda tek yarış veya 3, 5 ve 10 etaplık takvim, rastgele şampiyona, sunucuda puanlama ve eşitlik çözümü. Puanlar yalnızca oda belleğinde.
- Etap sonuçları, genel sıralama, yedi istatistik ödülü, kupalı 3B podyum ve kişiselleştirilmiş araçlar.
- 12 saniyelik atlanabilir yarış özeti, dört yeni kamera, bitiren veya yarışı bırakan pilotlar için izleyici modu. Tekrarlar ağa gönderilmez.
- İsteğe bağlı İngilizce pit radyosu. Ayarlar → Audio → Pit Radio ile açılır. Cihazda uygun yerel ses yoksa yalnızca altyazı kullanılır.
- Protokol 1.5.0. Eski sekmelerde sürüm uyuşmazlığı görülürse sayfayı yenileyin. Yarış dengesi, giriş toleransları ve yerel kayıt şeması korunuyor.

## 1.4.1 — Vehicle & Garage Expansion · 20 Aralık 2026

- Mevcut altı araç yenilendi. Vortex GP, Legend 88, Stratos, Thunder GP, Leviathan, Eclipse LMP, Raptor GT, Kitsune R, Venom RS, Dust Wolf, Glacier RX, Titan X, Retro V12 ve Orion One ile toplam 20 araç oldu.
- Dönen stüdyo, dokunmatik inceleme, yakınlaştırma, sınıf filtresi, motor sesi, araç satın alma ve yükseltmeler aynı garajda. Sahip olunan araçlarda tasarımlar otomatik kaydolur. Kilitli araçta tasarım satın alınana kadar ön izlemedir.
- İki boya rengi, üç yüzey, altı kaplama, dört jant ve jant rengi, 1–99 numara, beş nitro, dört iz ve üç zafer efekti eklendi.
- STOP testi ilk yanıtı ve LOCKED göstergesini birlikte kontrol ediyor. Performans denemesi tutarlı iyileşme göstermediği için oyun kodu korundu.
- Protokol 1.4.1. Araç ve kozmetikler oda kadrosuyla iletilir. Eşit performans korunur. Eski kayıtlara yeni araçların ilk seviyeleri ve boş tasarım alanı eklenir.

## 1.4.0 — World Expansion · yerel geliştirme

- Monaco Coast, Sakura Speedway, Frozen Alps, Tropical Rush, Volcano Circuit, Orbital GP ve Grand Prix Stadium eklendi. Mevcut üç pist korundu.
- Sunny, Golden Sunset, Night Race, Heavy Rain, Foggy Morning ve Snow için yüzey, ışık, parçacık ve ses katmanları eklendi.
- Oda sahibi sabit, rastgele veya dinamik hava seçebilir. Hava yalnızca sunumu etkiler. Yeniden bağlanma ve rövanş, sunucunun yarışa özel hava sırasını kullanır.
- Yerel ağ protokolü 1.4.0 oldu. Canlı V1.3.1 değiştirilmedi.

## 1.3.1 — Production · 2026-12-19

- [Chrono Racers 1.3.1](https://efeberkcetinbas.github.io/chrono-racers/) yayımlandı. Oyun kodu [8a41b00](https://github.com/Efeberkcetinbas/chrono-racers/commit/8a41b0043f40ace8517b30edd89f8e31af91e1f8) ve [Pages dağıtımı](https://github.com/Efeberkcetinbas/chrono-racers/actions/runs/50531329608) doğrulandı.
- V1.3 özellikleriyle birlikte ilk hızlanma efektlerinin hazırlığı, HUD, parçacık aktarımı, ses tamponları, kamera hesapları ve ağ interpolasyonu için performans düzeltmeleri yayına girdi. [Performans raporu](./PERFORMANCE_REPORT.md) kalan takılmaları ve ölçüm sonuçlarını içeriyor.
- Render üzerindeki mevcut 1.2.0 protokolü korundu. Üç istemcili canlı yarışta davet, yeniden bağlanma ve rövanş doğrulandı. [Yayın kontrolleri ve geri dönüş noktası](./DEVELOPMENT_STATUS.md) kaydedildi.

## 1.3.0 — Motorsport Polish · geliştirme dalı

- Üç pistte kıvrılan yol kenarları düzeltildi. Kesintisiz asfalt, çizgiler, renkli kerbler, tema dokuları ve pist çevresi yenilendi.
- Perfect, Insane, Overload, toparlanma, geçiş, yakın mücadele, lider, seri ve son tur için ses, HUD, kamera ve parçacıklar tek gözlemciden besleniyor.
- Altı aracın sürüş animasyonu ve sentezlenmiş motorları yenilendi. Tekerlekler ve efektler toplu çiziliyor. Ses kanalları ve ses kapatma davranışı korunuyor.
- Ekran parlaması ve efekt yoğunluğu ayarları, izole Motorsport Lab ve tekrarlanabilir görüntü ve stres testleri eklendi.
- Ortak yarış motoru, sayaç pencereleri, ağ protokolü, sunucu, ekonomi ve yayın yapılandırması değişmedi.

## 1.2.0 — Friends on Track · 2026-12-15

- Özel odalar, davet bağlantısı, katılımcı listesi, 3D ön izleme, araç görünümü seçimi ve hazır kontrolü eklendi.
- Sunucu otoriteli gerçek zamanlı yarışlar, ortak saat, gecikme doğrulaması, ara kare hesaplama ve isteğe bağlı Friendly sayacı eklendi.
- Host devri, 30 saniyelik yeniden bağlanma süresi, kesin sonuç tablosu, foto finiş ve rövanş eklendi.
- Online yarışta eşit performans zorunlu. Yerel garaj, kariyer ve ödül kaydı korunuyor.
- Neon City'de pistin önünü kapatan yapıların yüksekliği ve konumu ayarlandı.
- GitHub Pages yayını, Render hizmeti ve bağımsız tarayıcılarla canlı testler eklendi.

## 1.1.0 — Full Throttle · 2026-12-14

- Araçlar aktif sayaç ve kilit süresince ilerliyor. Ortak çözüm, yumuşak hız eğrisi, kesirli finiş ve 180 ms foto finiş eklendi.
- Dört sayaç hızı, önceden duyurulan ritim değişimleri, isteğe bağlı Turbo Round, artan boost getirisi ve geçici Overload cezası eklendi.
- Botlar her pencerenin başında bağımsız karar veriyor. Garaj geliştirmeleri yeni modele uyarlandı. Eski profil anahtarı korundu.
- Üç pistin çevresi, araç modelleri, tekerlekler, egzoz izleri, kamera, yarış göstergeleri ve seri bildirimleri yenilendi.
- Ses sistemi altı kanal, araçlara özgü motorlar, olaya bağlı efektler ve yedi müzik durumu ile değiştirildi. Yazı tipleri yerel pakete taşındı.
- İzole deney profili, ses laboratuvarı, yarış ölçümleri, ekran görüntüsü ve performans betikleri eklendi.

## 1.0.0 — 2026-12-09

- Tam 3D ana menü, garaj, üç pist ve altı prosedürel araç eklendi.
- Monotonik saat tabanlı 1–100 timing sistemi, geçerli 100 penceresi ve OVERLOAD uygulandı.
- Akıcı sonuç kilidi → araç hareketi → yeni tur döngüsü ve adil bitiş kesişimi tamamlandı.
- Dört bot kişiliği, dört zorluk, seed tabanlı planlama ve 2–10 yarışçı desteği eklendi.
- Quick Race, Career ve Practice akışları tamamlandı.
- Ekonomi, araç satın alma, dört geliştirme kategorisi ve tekrar ödül koruması eklendi.
- Dinamik kamera, minimap, canlı sıralama, güç bölgeleri ve mobil HUD eklendi.
- Prosedürel müzik/SFX, ses mikseri ve performans kalite seçenekleri eklendi.
- Sürüm kontrollü ve sanitize edilen localStorage kayıt sistemi eklendi.
- Unit, integration, seeded simulation ve Playwright E2E testleri eklendi.
- GitHub Pages üretim iş akışı ve 15 durumluk görsel QA seti eklendi.
