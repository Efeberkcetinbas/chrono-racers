# Chrono Racers 1.2 — Friends on Track

## Özel yarış kuralları

Altı karakterli kodla girilen odada 1–10 gerçek pilot bulunur. En az iki araç gerekir. Kapasiteyi botlarla tamamlamak mümkündür. Bir araç görünümü seçmek çevrim içi performansı değiştirmez. Herkes aynı çizgiden başlar. Uluslararası saatler veya cihazın sistem saati kullanılmaz. Sunucu ortak başlangıcı ve ritmi bildirir.

Normal profil aşağıdaki çevrim dışı sürelerle aynıdır. Online **Friendly** seçeneği 35/28/30 ms kullanır ve toplamı 3.310 ms'dir. Oda sahibi bu seçeneği tüm grup için açabilir. Gecikmeye göre bireysel sayı penceresi verilmez. Bekleyen kilit anında gösterilir. Sunucu kabulünden sonra sonuç görünür ve ortak çözüm anında hızlanma uygulanır. [Ağ mimarisi](./NETWORK_ARCHITECTURE.md) 160 ms taşıma sınırını açıklar.

Çevrim içi yarış tamamlanana kadar diğer pilotlar kendi finişlerine devam eder. Nihai sıralama, her aracın geçiş zamanı, liderle fark, Perfect, Overload ve sollamalar sunucudan gelir. Ayrılan pilotun dönüş hakkı biterse DNF sayılır. Sonuçlardan lobiye dönen ilk üye ortak rövanş lobisini açar. Tüm pilotlar yeniden hazır olmalıdır. Yerel ödüller yalnızca çevrim dışı modlara aittir.

## V1.1'den korunan tek oyunculu kurallar

**The timer stops. The race never does.** Oyuncu tek bir karar verir. Daha yüksek kazanç için biraz daha bekler veya aldığı sonucu kilitler. Direksiyon ve gaz otomatik çalışır.

## Ortak yarış saati

V1.0'da zamanlama ve hareket ayrı evrelerdi. V1.1'de üç ışığın ardından 2–10 araç 13 m/s taban hızla ilerler. STOP sadece o pencerenin girdisini kilitler. Saat, konum ve rakipler ilerlemeyi sürdürür. Her pencere başında botlar seed üzerinden hedeflerini seçer. En uzun kişisel pencere bittikten 120 ms sonra bütün sonuçlar birlikte uygulanır ve sonraki sayaç başlar. Bu aralık 100'ü uzatmaz. Erken kilit erken ivmelenme sağlamaz.

Yarış motoru monotonik saat kullanır. Tek girdi pointerdown veya tekrarlanmayan Space keydown olayının zaman damgasıyla alınır. Sekme gizlendiğinde oyun duraklar. Devam edildiğinde zaman kökenleri kaydırılır. Sıra ve sonuçlar 3D modelin ekrandaki konumundan bağımsızdır.

## Sayaç

| Profil | 1–70 | 71–90 | 91–100 | Standart toplam |
|---|---:|---:|---:|---:|
| Beginner | 50 ms | 40 ms | 35 ms | 4.650 ms |
| Normal | 32 ms | 25 ms | 22 ms | 2.960 ms |
| Expert | 26 ms | 20 ms | 18 ms | 2.400 ms |
| Extreme | 22 ms | 17 ms | 15 ms | 2.030 ms |

Her sütun sayı başına süreyi gösterir. Normal'de araç ve yükseltme etkileri öncesi 100 aralığı [2938, 2960) ms'dir. 2960 ms Overload olur. İbre, değer ve giriş aynı eşik tablosunu kullanır. Araç kontrolü ve Control Unit sadece son 10 sayıyı genişletir. Rookie'nin %8 katkısıyla standart Normal toplamı 2.977,6 ms olur.

İlk pencere Standard'dır. Değişken ritimde sonraki profil yaklaşık 800 ms önce görünür. **Fast** süreleri 0,94 ile çarpar. **Accelerating** bölümleri sırayla 1,04, 0,94 ve 0,86 ile çarpar. İsteğe bağlı **Turbo Round** her beşinci pencerede süreleri 0,84 ile çarpar. Profil herkes için aynıdır. İki seçenek kapalıyken ritim sabit kalır.

## Boost ve risk

| Sonuç | 0 | 20 | 40 | 60 | 70 | 80 | 90 | 95 | 98 | 100 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Puan | 0 | 10 | 20 | 35 | 50 | 65 | 85 | 105 | 125 | 150 |

Ara puanlar doğrusal enterpolasyon ile hesaplanır. Bir puan 0,155 metre kazandırır. 90 için 13,175 m, 95 için 16,275 m, Perfect için 23,25 m ek mesafe verilir. Kazanç 1,55 saniyeye yayılır. Sürenin geçen oranı u ise kazanılan mesafenin oranı `u − sin(2πu)/(2π)` olur. Hız taban değerden başlar ve oraya döner. Etki süresi sonraki pencereye sığacak şekilde sınırlanır. Boost yığılmaz.

Overload sıfır puandır. Aynı eğri ters yönde 1,05 sn uygulanır. Rookie için hız en düşük noktada %36 azalır ve 8,32 m/s olur. Taban hıza göre kayıp 2,457 metredir. Araç ilerler ve oyuncu sonraki girişinde toparlanabilir. 90 altı sonuç seriyi keser. Art arda 90+ ile Double Boost, Triple Boost, On Fire ve beşten itibaren Unstoppable görünür. İki ardışık 100 Perfect Streak oluşturur. Seri standart ayarda görsel ve işitsel ödüldür. Ek kazanç yalnızca Lab'da ayarlanabilir.

## Araçlar ve ilerleme

- Engine seviyeleri başarılı boost mesafesini %0–12 artırır. Turbo, 95+ için 0–8 puan ekler. Araç karakteristikleri ayrıca uygulanır.
- Control Unit 91–100 pencerelerini %0–20 genişletir. Transmission beşinci seviyede %36 tepe kaybını Rookie'de %24,48'e düşürür.
- Equal Performance tüm araç ve geliştirme katkılarını kaldırır. Botların karar biçimi korunur. SAFE erken kilitler, AGGRESSIVE 91 civarını hedefler, BALANCED 84 civarında kalır ve COMEBACK geride daha fazla risk alır. Hedef hatası ve risk zorluğa bağlıdır.
- Sıra ödülleri 500, 350, 250, 175, 175 ve sonraki sıralar için 100 coin'dir. Her Perfect 25, hatasız yarış 75 ve ilk kariyer galibiyeti 200 coin ekler. Yarış kimliği ikinci ödemeyi önler. Kariyerde ilk üç etkinliği tamamlar, birincilik sonraki ligi açar.
- Sunset Circuit 430 m, Desert Canyon 455 m, Neon City 480 m uzunluğundadır. Quick Race varsayılanı üç tur ve dokuz rakiptir.

## Sunum ve bitiş

Tekerlekler mesafeye göre döner. Ön tekerlekler virajı izler, gövde ivme ve dönüşle yatar. Trafikte araçlar yanal olarak ayrılır. Açık pistte yarış çizgisine yaklaşırlar. Parçacıklar, egzoz ve hız çizgileri kazancı gösterir. Kamera virajın ilerisine bakar, boost sırasında açılır, sollamada konumunu değiştirir ve bitişte kazanana yaklaşır. Fare tekerleği yakınlığı ayarlar. Overview daha geniştir.

Finiş zamanı mesafe fonksiyonunda 35 adım ikili aramayla hesaplanır. İlk iki geçiş arasındaki fark en çok 180 ms ise Photo Finish görünür. 1 ms altı ortak birinciliktir. Bu sürede bitirmeyenler katettikleri mesafeye göre sıralanır. Podyum ve ödül özetinden Retry ile ayarlar korunarak yeni seed ile yarış başlar.

## Kod haritası

- [Merkezi değerler](./src/config/gameConfig.ts)
- [Sayaç](./src/game/timing/TimingEngine.ts) ve [yarış motoru](./src/game/core/RaceEngine.ts)
- [Ekonomi](./src/economy/economy.ts) ve [kayıt](./src/persistence/profile.ts)
- [Yarış ekranı](./src/components/Race.tsx), [kamera](./src/components/scene/RaceWorld.tsx) ve [ses](./src/game/audio/AudioEngine.ts)
