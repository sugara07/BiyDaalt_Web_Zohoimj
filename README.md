# Хөх тэнгэр — Монгол уламжлалт хоолны рестораны веб сайт

**F.ITM202 Веб хөгжүүлэлт · Team 4 · Бие даалт 2**

Зочин хоолны орц, порц, үнийг харьцуулж, сагсаа бүрдүүлэн, ирэх цаг болон танхимаа сонгож демо захиалга үүсгэнэ. Багшид үзүүлэх нэгдсэн эх нь `main`.

[Онлайн веб](https://sugara07.github.io/BiyDaalt_Web_Zohoimj/) · [Бие даалт 1 — шалгасан статик эх](https://github.com/sugara07/BiyDaalt_Web_Zohoimj/tree/616f0420d965fcf2ddaad435a8d95e016852e6c1) · [31 хуудасны зураглал](https://sugara07.github.io/BiyDaalt_Web_Zohoimj/sitemap.html)

## Үйлчилгээ · гишүүний ажлын салбар

**Таван хуудас** [services/index.html](services/index.html) · [services/delivery.html](services/delivery.html) · [services/catering.html](services/catering.html) · [services/offers.html](services/offers.html) · [services/feedback.html](services/feedback.html)

**Нотлох код ба өгөгдөл** [css/services.css](css/services.css) · [css/project-bridge.css](css/project-bridge.css) · [js/services.js](js/services.js) · [js/services-data.js](js/services-data.js) · [data/service-guide.json](data/service-guide.json)

[Гишүүний лабораторийн тайлбар](docs/team-responsibilities.md) · [Багшид өгөх нэгдсэн main хувилбар](https://github.com/sugara07/BiyDaalt_Web_Zohoimj/tree/main)

## Зургаан гишүүний хариуцлага

| Чиглэл | Ажлын салбар | Хариуцсан таван хуудас |
| --- | --- | --- |
| Нүүр, мэдээлэл | [feature/home-sugara](https://github.com/sugara07/BiyDaalt_Web_Zohoimj/tree/feature/home-sugara) | Нүүр, танилцуулга, мэдээний самбар, холбоо барих маягт, сайтын зураглал. |
| Үйлчилгээ | [feature/services-amraa](https://github.com/sugara07/BiyDaalt_Web_Zohoimj/tree/feature/services-amraa) | Үйлчилгээний жагсаалт, хүргэлтийн бүс, кетерингийн төсөв, купон, одны үнэлгээ. |
| Захиалга | [feature/booking-javkhlantugs](https://github.com/sugara07/BiyDaalt_Web_Zohoimj/tree/feature/booking-javkhlantugs) | Захиалгын маягт ба сагс, суудал сонголт, бүлгийн төсөв, дугаарын хайлт, дэлгэгддэг FAQ. |
| Хоолны цэс | [feature/menu-davkhar](https://github.com/sugara07/BiyDaalt_Web_Zohoimj/tree/feature/menu-davkhar) | Шүүлттэй каталог, нэг хоолны тайлбар, хоёр хоолны хүснэгт, орцын лавлах, багцын тооцоо. |
| Зочлох | [feature/visit-javhaa](https://github.com/sugara07/BiyDaalt_Web_Zohoimj/tree/feature/visit-javhaa) | Зочлох заавар, долоо хоногийн хүснэгт, танхимын карт, хүртээмжийн сонголт, төлөвлөгч. |
| Монгол хоолны соёл | [feature/culture-sarka](https://github.com/sugara07/BiyDaalt_Web_Zohoimj/tree/feature/culture-sarka) | Соёлын танилцуулга, хоол хийх дараалал, жорын тооцоо, медиа тоглуулагч, нэр томьёоны толь. |

[Хуудасны зам, Lab 1–6, эх commit ба нотлох код](docs/team-responsibilities.md). Нэмэлт дэлгэрэнгүй жор соёлын хэсэгт багтана. Нэр, кодын албан бүртгэлийг багшид өгөх хувийн багцад хөтөлнө.

## Бие даалт 2-ын гол боломж

Хоолны үнэ ба сагс нэг JSON каталог ашиглана. Зочлох төлөвлөгч болон захиалгын маягт цагийн хуваарь, суудлын багтаамжаа хамт шалгана. Гишүүн бүр өөрийн хэсэгт JavaScript үйлдэл, дөрвөн төлөвтэй өгөгдөл ачаалалт, CSS хөдөлгөөн хэрэгжүүлсэн.

## Технологи

HTML5, CSS3, Flexbox, Vanilla JavaScript, Fetch, JSON, localStorage болон Node.js. Фонт, зураг, дөрвөн видео, аудио багцад бий.

## Ажиллуулах

Node.js 22 буюу түүнээс шинэ хувилбар суулгана. Windows-д ZIP-ээ задлаад **Start.bat**-ийг хоёр дарна. Бусад орчинд төслийн үндсэн хавтсанд дараах командыг ажиллуулаад [локал веб](http://127.0.0.1:8000/)-ийг нээнэ.

```sh
node server.js
```

Демо захиалга тухайн браузерт хадгалагдана. Жишээ нэр, утас хэрэглэнэ. GitHub Pages дээр цэс, маягт, сагс болон JSON GET ажиллана. Lab 6-ын POST хүсэлтийг локал Node.js сервер шалгаж, `saved:false` гэж хариулна. Бодит захиалга, төлбөр, серверийн байнгын хадгалалт хэрэгжүүлээгүй.

[Эх сурвалж ба AI туслалцаа](docs/research-sources.md) · [Өөрчлөлтийн бүртгэл](docs/change-log.md) · [Туршилтын үр дүн](docs/test-checklist.md) · [Хоёр минутын хамгаалалт](docs/defense-guide.md)
