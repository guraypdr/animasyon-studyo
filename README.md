# Animasyon Tasarım Stüdyosu

Tarayıcıda çalışan, kare tabanlı bir eğitim videosu animasyon editörünün ilk sürümü.

Tüm nesne türleri için seçilebilir çıkış animasyonları, çıkış gecikmesi ve çıkış süresi desteklenir.

## Geliştirme planı

1. **Temel proje ve editör:** Vite, React, TypeScript, tasarım sistemi ve üç panelli masaüstü arayüzü.
2. **Sahne ve proje sistemi:** 16:9 sahne, benzersiz nesne kimlikleri, şema doğrulama, otomatik tarayıcı kaydı ve JSON açma/indirme.
3. **İçerik modülleri:** Metin, sayı, grafik, tablo, ikon/şekil ve metin kutusu; her birinin kendi editörü ve renderer bileşeni. Grafik türleri: sütun, çizgi, alan, yatay çubuk ve pasta. Tabloda sütun bazlı hizalama, sütun genişliği ve zebra deseni ayarlanabilir. İkon/şekil modülünde 7 dolgulu şekil ve 12 çizgi/ikon bulunur. Metin kutusu ayrı bir içerik türüdür: önce dar ve boş bir kutu olarak belirir; “Küçük kutudan açılarak belirsin” animasyonuyla yalnızca sağa ve sola doğru tam genişliğine açılır, ardından içindeki metin ayrıca seçilen metin animasyonuyla gelir. Yeni metin kutularında varsayılan metin animasyonu “Kelimeler sırayla kayarak”tır: kelimeler kutuda sırayla yer alır; biri soldan çıkarken sonraki sağdan girer. “Ters yön” seçeneğinde biri sağdan çıkarken sonraki soldan girer.
4. **Animasyon altyapısı:** İçerik türüne göre filtrelenen registry; ayarlar ve kare ilerlemesi animasyon tanımından değerlendirilir.
5. **Düzenleme ve Remotion önizlemesi:** Sahne öğeleri fareyle seçilip taşınabilir/boyutlandırılabilir; zaman çizelgesi önizlemeyi kareye göre tarar ve klip süreleri düzenlenebilir. Geri al/yinele geçmişi sürükleme işlemlerini tek adımda kaydeder. Aynı sahne verisi Remotion Player'da deterministik olarak çalışır.
6. **Sahne yönetimi:** Sahneler sekmelerden çift tıklanarak veya kalem düğmesiyle yeniden adlandırılabilir; ok düğmeleriyle ya da sürüklenerek sıralanabilir, kopyalanabilir ve onay alınarak silinebilir. Tüm işlemler geri alınabilir; MP4 dışa aktarımı güncel sekme sırasını izler.
7. **Sahne görünümü ve geçişler:** Her sahnenin kendi arka planı (düz renk veya gradyan; renkler ve açı ayarlanabilir) vardır. Sahne ayarları panelinden giriş geçişi seçilebilir: yok, yumuşak belirme (fade), sola kayma veya yukarı kayma (0,2–2 sn). Geçişler önceki sahnenin son karesini sabit tutarak yeni sahnenin ilk saniyelerinde oynar; aynı mantık MP4 çıktısında ve “Geçişi önizle” penceresinde kullanılır.
8. **Sonraki aşamalar:** Metin kutusu için ters çıkış animasyonu (metin kaybolup kutunun küçülmesi), düzenleme kolaylıkları (nesne kopyalama, katman sırası, hizalama kılavuzları), proje yönetimi ve SVG/Lottie içe aktarma adaptörleri.

Metin, sayı, beş tür grafik, tablo, ikon/şekil ve metin kutusu düzenlenebilir; toplam 40 hazır animasyon vardır. Çoklu sahneler arka plan ve geçişlerle birlikte MP4 olarak dışa aktarılabilir; kurulu Chrome veya Edge varsa doğrudan kullanılır, yoksa Remotion gerekli Chromium sürümünü indirmeyi dener. Yerel render API'si Vite geliştirme sunucusunda çalışır. Dış animasyon içe aktarma ve üretim ortamı için ayrı render servisi sonraki aşamalara bırakılmıştır.

## Kod yapısı

```text
src/
  app/                 Uygulama girişi
  animations/          Animasyon türleri, modülleri ve registry
    text/
    number/
    chart/
    table/
    shape/
    registry/
  content/             İçerik türüne özgü renderer bileşenleri
    text/
    number/
    chart/
    table/
    shape/
    textBox/
  editor/              Paneller, özellik editörleri ve zaman çizelgesi
    canvasGeometry.ts   Sahne öğelerini taşıma/boyutlandırma sınırları
  project/             JSON proje içe/dışa aktarma ve yerel kayıt
  renderer/            Remotion sahne bileşimi
  server/              Yerel Remotion MP4 render API'si
  schemas/             Zod proje ve nesne şemaları
  store/               Zustand editör durumu
  utils/               Boyutlandırma ve görsel güvenlik yardımcıları
```

Yeni bir animasyon eklemek için `src/animations/<içerik-türü>/index.ts` içinde `createAnimation(...)` ile tanım oluşturup `src/animations/registry/index.ts` içindeki kayıt listesine ekleyin. Animasyon tanımı, içerik verisinden ayrı kalır; sahne renderer'ı kaydedilmiş `animationId` üzerinden ilerleme değerini hesaplar.

## Çalıştırma

```bash
npm install
npm run dev
```

Tarayıcıda Vite'ın gösterdiği localhost adresini açın.

## Kontroller

```bash
npm run build
npm test
npm audit
```
