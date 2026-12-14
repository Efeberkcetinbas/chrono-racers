# Friends on Track · Ağ mimarisi

## Yetki ve durum

Tek Node süreci, bir HTTP sağlık rotası ve Socket.IO WebSocket taşıyıcısı çalışır. [Sunucu](./server/game.ts) oda, pilot kimliği, sıra, tur, başlangıç, bot kararları, kazanç ve ödülsüz sonuçların otoritesidir. Online ve tek oyunculu modlar [RaceEngine](./src/game/core/RaceEngine.ts), zamanlama, mesafe ve yükseltme hesaplarını paylaşır. [İstemci görünümü](./src/multiplayer/OnlineView.ts) aynı araç kayıtlarını 3D sahneye sunar. Kendi bot kararlarını üretmez ve sunucuya sonuç veya mesafe iletmez.

```text
LOBBY → LOADING → SYNCING → COUNTDOWN → RACING → RACE_FINISHING
  ↑                                                    ↓
REMATCH_LOBBY ←──────────────────────────────────── RESULTS
```

Son üye ayrılınca CLOSED durumu odayı siler. En çok 10 oda ve oda başına 10 yarışmacı vardır. Lobi ve sonuç ekranı 30 dakika işlem almazsa kapanır. Yarış açılmadan önce bütün gerçek üyeler hazır olmalıdır. Ayar değişikliği hazır işaretlerini kaldırır. Kapasite doluyken katılan insan bir botun yerini alır. Sahne üç kare çizince istemci loaded mesajını iletir. 30 saniyede yüklenemeyen oda tekrar lobiye döner. En az üç geçerli saat örneğinden sonra sunucu başlangıcı 3,5 saniye ileriye koyar.

## Zaman ve giriş

Sunucu monotonik saatte a anında clock isteğini yollar. İstemci olay anındaki c değerini iletir. Yanıt b anında alındığında RTT = b − a ve ofset = (a + b)/2 − c olur. Son 15 örneğin en düşük RTT'li beşinin medyan ofseti kullanılır. Ping medyan RTT, jitter medyan mutlak sapmadır. İlk örnekler 130 ms aralıklı, sonrakiler iki saniye aralıklıdır. Başlangıçtan sonra ekrandaki ofset en çok saniyede 3 ms düzelir. Sistem saatleri karşılaştırılmaz.

STOP yalnızca yarış kimliği, pencere sıra numarası, artan input numarası ve monotonik istemci damgasını içerir. Sunucu soketin kimliğini kullanır. İletinin tahmini yaşı 0–160 ms içinde ve yarım RTT'den en çok **min(65, 30 + 3 × jitter)** ms uzakta olmalıdır. 12 saniyeden eski saat örnekleri yeterli sayılmaz. Hesaplanan olay zamanı kişisel pencerenin içinde olmalıdır. 160 ms ortak iletim süresinde araçlar ilerler. Yeni sonuçlar bu sürenin bitiminde birlikte uygulanır. 100 aralığı uzatılmaz. Kilitli veya geçmiş bir döngü tekrar açılamaz.

Sunucuda sürekli mesafe hesabı vardır. Simülasyon hedefi 60 Hz, anlık durum aktarımı yaklaşık 15–20 Hz'dir. STOP zamanı sunucu karesine yuvarlanmaz. Online yarışta araçlar aynı mesafede farklı şeritlerden başlar. Finiş anı kesirli çözülür. Her pilot kendi geçişinde sınıflandırılır. Tüm araçlar bitirdiğinde veya DNF olduğunda ortak sonuçlar yayınlanır. 180 ms foto finiş ve 1 ms altı ortak birincilik geçerlidir.

## Mesajlar

- [Protokol](./shared/protocol.ts) ve [katı giriş şemaları](./server/validate.ts) alanları sınırlar. act olayı bireysel yanıt alır. room yalnızca lobi ve yarış meta verilerini taşır. Kişisel yeniden bağlanma anahtarı sadece ilgili sokete döner.
- frame mesajı sıralı, tam ve atlanabilir bir anlık durumdur. Araç dizisinin sırası yarış başında sabitlenir. Her kayıtta 15 sayısal alan vardır. Pist modeli, kaplamalar ve istemci ayarları iletilmez.
- 14 karelik tamponda sıra dışı veya başka yarışa ait kayıtlar atılır. Görsel gecikme 85–190 ms arasında RTT ve jitter ile ayarlanır. İki ölçüm arası doğrusal hesaplanır. En çok 95 ms hız tahmini yapılır. İbre ortak saate bağlıdır. Onay gelene kadar PENDING görünür. Boost, etkinlikler ve sesler onaylı veriye dayanır.
- Yarış ekranında ping göstergesi ağ ölçümlerini açar. ID düğmesi isimleri gösterir. Esc yerel menüyü açar. Sekme değişikliği yarışı durdurmaz.

## Yaşam döngüsü ve sınırlar

Kodlar kriptografik rastgele seçimle üretilir. Gizli 256 bit yeniden bağlanma anahtarı sekmenin sessionStorage alanında tutulur ve başarılı dönüşte değiştirilir. Sunucuda 30 saniye yer ayrılır. Bu sırada eksik girişler Overload olur. Host bağlantısı kesilirse ilk bağlı üyeye devredilir. İstemci çıkışta dinleyicileri temizler. Kapanışta sunucu shutdown bildirimi gönderir.

Üretimde izinli HTTPS origin WebSocket el sıkışmasında ve HTTP yanıtında kontrol edilir. Soket üyeliği ve host yetkisi her işlemde sunucuda denetlenir. Mesaj sınırı 4 KiB. Soket başına saniyede en çok 40 işlem, 5 STOP ve 10 ayar isteği uygulanır. IP başına 10 saniyede 15 oluşturma, 55 katılma ve 55 yeniden bağlanma isteği kabul edilir. Limitler bellektedir. Arkadaş demosu asimetrik hatları kusursuz düzeltemez ve değiştirilmiş istemciye veya otomatik zamanlamaya karşı tam hile koruması sunmaz.
