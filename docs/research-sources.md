# Судалгаа, ашигласан эх сурвалж (2026-11-17)

Эх сурвалжуудыг **ойлголт ба шаардлагыг судлахад** ашигласан. Бусдын HTML/CSS/JS код болон UI framework хуулж тавиагүй.

- W3Schools — [Fetch API](https://www.w3schools.com/js/js_api_fetch.asp): `fetch()`, `response.ok`, JSON ачаалалт.
- W3Schools — [JSON](https://www.w3schools.com/js/js_json.asp): өгөгдлийг бүтэцтэй хадгалах.
- W3Schools — [Responsive media queries](https://www.w3schools.com/css/css_rwd_mediaqueries.asp): 360px / 768px / 1280px орчинд дасан зохицох.
- W3Schools — [CSS animations](https://www.w3schools.com/css/css3_animations.asp): `@keyframes` болон хөдөлгөөн багасгах тохиргоо.
- MDN — [Using Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch): HTTP 404 үед `fetch()` амжилттай promise буцаадаг тул `response.ok` шалгах.
- OpenTable — [Restaurant website creation](https://www.opentable.com/restaurant-solutions/resources/restaurant-website-creation/): хэрэглэгч хоол, ажиллах цаг, байршил, захиалгын мэдээллийг амархан олох.
- [Restaurant essentials guide](https://support.mydirigible.com/docs/guides/website-planning/restaurant-website/): mobile-first, хүнсний цэсийг HTML текстээр өгөх.

**Өгөгдлийн статус**: Эдгээр эх сурвалж нь сайт ямар боломжтой байхыг зөвлөдөг. Манай `data/*.json`-ын үнэ, хаяг, цаг, танхим, жор, хоолны орц болон түүхүүд нь бодит байгууллагын баталгаат мэдээлэл биш — сургалтын зориулалттай зохиомол жишээ.

## HTML ба рестораны хэрэглэгчийн үйлдэл

| Эх сурвалж | Судалсан зүйл | Төсөл дэх хэрэглээ |
| --- | --- | --- |
| [W3Schools HTML Tutorial](https://www.w3schools.com/html/default.asp), [HTML Semantics](https://www.w3schools.com/html/html5_semantic_elements.asp) | Хуудасны гол агуулга, навигаци, утгатай нийтлэл | `main`, `nav`, `section`, `article`, логик дараалалтай гарчиг |
| [W3Schools HTML Forms](https://www.w3schools.com/html/html_forms.asp) | `label`, оролтын төрөл, submit | `index.html`, `contact.html`, үйлчилгээний маягтуудын шошго ба оролтын шалгалт |
| [MDN Form validation](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation) | HTML атрибут болон браузерын validity төлөв | Утас, имэйл, огноо, тоон оролтын шалгалт |
| [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) | Хэрэглэгч хөдөлгөөн багасгах тохиргоо | Мэдээний карт, цэсийн хөдөлгөөнийг тохиргоогоор багасгах |
| [W3Schools Flexbox](https://www.w3schools.com/css/css3_flexbox.asp) | Уян хэмжээтэй багана, жижиг өргөнд босоо байрлал | Нүүр, үйлчилгээ, захиалга ба зочлох хэсгийн хоёр баганатай үндсэн байрлал |
| [Modern Nomads цэс](https://www.modernnomads.mn/menu) | Үйлчлүүлэгч эхлээд салбар, дараа нь хоолоо сонгодог | Цэсийг бүх хэсгээс олох, үндсэн хоол ба ундааг салгаж шүүх |
| [Modern Nomads түгээмэл асуулт](https://www.modernnomads.mn/faq) | Ирэхээс өмнө байршил, үйлчилгээний асуулт нээлттэй | `booking/faq.html`, `visit/access.html` дахь хайлт болон бэлдэх асуулт |
| [Naadam Bar & Restaurant](https://www.shangri-la.com/ulaanbaatar/shangrila/dining/restaurants/naadam/) | Нэг хуудсаас цэс, хаяг, ажиллах цагт хүрэх | Нүүр, холбоо барих болон зочлох хэсэгт цагийн мэдээлэл нийцтэй харагдах |

## Ашигласан туслах хэрэгсэл

Кодын алдаа засах, турших, тайлбар бэлтгэхэд ChatGPT ашиглагдсан.

## Эхний нэгтгэл · 725bac27

| Материал | Уншсан агуулга, ашигласан шийдэл |
| --- | --- |
| F.ITM202 Self study (2).docx | Хувь хүний таван хуудас, 360/768/1280px, 4 + 12 оноо, хоёр минутын хамгаалалт. |
| [Багийн repository](https://github.com/sugara07/BiyDaalt_Web_Zohoimj) | Main, бүх feature ба integration салбарын заалт, PR #1–9, commit ба tag, хуудсууд, JS/CSS/JSON. Таван чиглэлийн feature `a55762d`, нүүрийн лабораторийн толгой `416f469`, статик салбар `616f042`. |
| Багийн өмнөх танилцуулга ба архив | 13 слайдыг үзсэн. ZIP доторх 84 файлын байт Git-ийн `d51c536` модтой таарсан. Хоёр видеог минутын зайтай сонгосон кадраар үзсэн. Нэг нь гишүүдийн илтгэл, нөгөө нь өмнөх вебийн дэлгэцийн бичлэг. Дууг бүхэлд нь хянаагүй. |
| Багшийн Teams зарлал | Нийтийн холбоосоор зарлалын текст харагдаагүй. Шаардлагыг хавсаргасан DOCX болон даалгаврын текстээр тулгасан. |
| Хавсаргасан Lab 4 / Lab 5 / Lab 6 ZIP | Машины хөдөлгөөн, саналын DOM, GET/POST болон Node endpoint. Lab 5-ын JS/CSS, Lab 6-ын JS болон мэдээний JSON-ийг нүүрийн салбартай тулгасан. Нэгдсэн серверийн эхийг Node хувилбартай хавсралтаас авсан. |
| Соёлын хэсгийн Lab 4, `0cb15b0` | Улирал солигдох хэсгийн HTML, хөдөлгөөнт давхарга, түр зогсоох болон хөдөлгөөн багасгах дүрмийг медиа хуудсанд тусгаарлан оруулсан. |
| [ЮНЕСКО · Хөхүүрийн айраг](https://ich.unesco.org/en/RL/traditional-technique-of-making-airag-in-khokhuur-and-its-associated-customs-01172) | Айраг, хөхүүр, бүлүүрийн тодорхойлолтыг монгол хэлээр хураангуйлсан. Бусад жор, тайлбарын эх нь багийн өмнөх контент. |
| [Google Fonts · Bitter](https://github.com/google/fonts/tree/main/ofl/bitter), [Rubik](https://github.com/google/fonts/tree/main/ofl/rubik) | Латин, кирилл үсэг болон төгрөгийн тэмдэгтэй WOFF бэлтгэсэн. Лиценз нь `fonts/` хавтаст бий. |

Өмнөх 725bac27 хувилбарын дөрвөн эх MP4 нийлээд 247.8 MB. H.264 CRF 24, AAC 96 кбит/с туршилтын хөрвүүлэлтээр 76.7 MB болсон. Хэмжээг харьцуулсан, үзэгдэх чанарт гишүүдийн үнэлгээ аваагүй. Тухайн хувилбарт эх файлуудыг ашигласан.

## Эцсийн хувилбарыг тулгасан материал

| Материал | Нягталсан зүйл | Хязгаар |
| --- | --- | --- |
| Багшийн хавсаргасан DOCX, «Үнэлгээ», «Хүлээлгэн өгөх ба хамгаалах» хэсэг | Нэгдсэн загвар/тогтвортой ажиллагаа 2, шалгалт ба баримт 2. Хувь хүний responsive 4, JS 3, AJAX 2, хөдөлгөөн 1, тайлбар ба нотолгоо 2. Гишүүн тус бүр 2 минутын хамгаалалттай. | ZIP-ийн дээд хэмжээ заагаагүй. |
| Өгсөн Drive хавтас → Lab 2-3 → Team-4 (Рестораны веб сайт) | Эх PDF 2,493,182 байт, өмнөх ZIP 248,266,072 байт, MOV 428,807,636 байт, MP4 413,164,733 байт. Өмнө үзсэн архив, PDF, бичлэгийн локал хуулбарын хэмжээ тус бүр таарсан. | Өмнөх шатны материалын хавтас. Файлын бодит хэмжээ нь хүлээн авах системийн дээд хязгаарыг батлахгүй. |
| Багшийн Teams зарлал | Зарлалын агуулга, хүлээн авах системийн шинэ нөхцөл баталгаажаагүй. | Албан ёсны бүртгэл, хүлээн авах хэмжээний хязгаарыг баг шалгаж гүйцээнэ. |
| Локал Git ба PR #10 | Ажил эхлэхэд main `d51c536`, статик `616f042`, өмнөх нэгтгэл `725bac27`. Түүхээс PR #1–6 ба соёлын эх commit-уудыг салгаж бүртгэсэн. | Нэгтгэлийн commit-ийн эзнийг зургаан хүний хувийн гүйцэтгэл гэж хуваарилаагүй. |
| Соёлын тайлбар | [ЮНЕСКО — хөхүүрийн айраг](https://ich.unesco.org/en/RL/traditional-technique-of-making-airag-in-khokhuur-and-its-associated-customs-01172), [Discover Mongolia — уламжлалт хоол ба ундаа](https://www.discovermongolia.mn/about-mongolia/culture-art-history/mongolian-traditional-food-and-beverage). Айраг, хөхүүр, сүү ба мах боловсруулах аргын тодорхойлолтыг нягталсан. | Нотлогдоогүй нарийн он, эрүүл мэндийн амлалтыг соёлын тайлбараас хассан. |
| Эх медиа | Өмнөх дөрвөн MP4 Git түүхэнд бий. Эцсийн хуулбарт харьцаа, кадрын тоо ба эх AAC дууны урсгалыг хадгалж шахсан. | Дүрсний чанарыг дээжээр шалгасан. Бүх бичлэгийг бүхэлд нь хүний нүд, сонсголоор үнэлээгүй. |

Эцсийн кодын засвар, бие даасан регресс шалгалт, харагдацын хэмжилт, FFmpeg хөрвүүлэлт, хамгаалалтын бэлтгэлд ChatGPT/Codex тусалсан. Багийн гишүүдийн дуу, гарын үсэг, review эсвэл өөрсдийн хийсэн commit-ийг нөхөн зохиогоогүй. Хувийн мэдээллийг зөвхөн багшид өгөх бүртгэлд оруулна.

2026-12-03-ны засварт багшийн хавсаргасан F.ITM202 удирдамж, багийн Git түүх, өмнөх лабораторийн эх, төслийн дөрвөн хоолны зургийг ашиглав. Нүүрийн өмнө бүтээсэн зургийг ижил хэмжээтэй WebP хувилбарт оруулав. Зохиомж, нэгтгэлийн засвар ба туршилтад Codex тусалсан.

## Эхний таван хуудасны сэдвийн судалгаа

| Эх сурвалж | Ажигласан зарчим | Манай шийдэл |
|---|---|---|
| [Modern Nomads](https://www.modernnomads.mn/) ба [цэс](https://www.modernnomads.mn/menu) | Салбар, цэс, арга хэмжээ, танилцуулгын ангилал | Цэсний товч, танилцуулга, сайтын зураглал |
| [Хаан Бууз](https://www.khaanbuuz.mn/product) | Бүтээгдэхүүний төрөл, зураг, үнэ ба илчлэг | Зурагтай 4 хоолны карт, жишиг үнэ; баталгаагүй илчлэг оруулаагүй |
| [Din Tai Fung](https://www.dintaifungusa.com/) | Уламжлалт хоол хийх үйл явц болон брэндийн түүх | Төслийн тухай ба үйл явцын timeline |
| [Wagamama](https://www.wagamama.com/restaurants/dartford/bluewater) | Хаяг, ажиллах цаг, үйлчилгээ, хоолны харшлын тайлбар | Холбоо барих, цагийн хүснэгт, асуулт-хариулт |

2026-12-04-нд багшийн өмнө хавсаргасан F.ITM202 DOCX, Team 4-ийн Drive хавтас дахь эхний танилцуулга ба эх кодын багц, ирүүлсэн Lab 4–6 архив, PR #1–11-ийн холбогдох түүхийг тулгав. Нэрийн төгсгөлд (2)(2) орсон тусдаа DOCX болон гишүүн бүрийн зургаан анхны лабораторийн зааврыг бүрэн баталгаажуулах эх олдоогүй.

2026-12-04-ний дахин хяналтаар `F.ITM202 Self study (2)(2).docx` удирдамжийн 4 хуудсыг уншиж, хоёр үе шатны үнэлгээ, гишүүний таван хуудас, бие даасан лабораторийн нөхцөлийг тулгав. Гишүүн бүрийн зургаан анхны лабораторийн тусдаа заавар болон хувийн гүйцэтгэлийг бүрэн баталгаажуулаагүй хэвээр. `cooking.html` дахь эх сурвалжгүй таван хэрэглэгчийн үнэлгээний тоог нэгдсэн хувилбараас хасав; статик түүхэн tag-ийг өөрчлөөгүй.


<a id="menu-photos"></a>

## Цэсийн зураг · 2026-12-07

Каталог, хоолны дэлгэрэнгүй, нүүрийн дөрвөн карт болон жорын хуудсанд нэг хоол ижил зурагтай. Доорх гэрэл зургийг хоолыг голлуулан 4:3 харьцаанд хүрээлж, 800 × 600 px WebP болгон багасгасан. Гэрэл зургийн хувилбар бүр эхийнхээ лицензээр түгээгдэнэ. Ногооны салат, аарцтай бялуунд цэсийн орцод тохируулж үүсгэсэн жишиг дүрслэл ашиглав. Хонины шөлний зурагт Буриадад тавагласан хонины махан шөл (бүхлээр) харагдана.

| Хоол ба файл (`img/`) | Зохиогч | Эх бүтээл | Ашиглах нөхцөл |
| --- | --- | --- | --- |
| Бууз · `menu-buuz.webp` | Mizu_Basyo | [Buuz.jpg](https://commons.wikimedia.org/wiki/File:Buuz.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Хуушуур · `menu-khuushuur.webp` | Tamorlan (Jens courtesy) | [MongolFood01.jpg](https://commons.wikimedia.org/wiki/File:MongolFood01.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Цуйван · `menu-tsuivan.webp` | Brücke-Osteuropa | [Mongolian Cuisine 01.JPG](https://commons.wikimedia.org/wiki/File:Mongolian_Cuisine_01.JPG) | Зохиогч нийтийн өмчид шилжүүлсэн (public domain) |
| Хорхог · `menu-khorkhog.webp` | Mizu_Basyo | [Khorkhog.jpg](https://commons.wikimedia.org/wiki/File:Khorkhog.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Сүүтэй цай · `menu-milk-tea.webp` | Takoradee | [Tsai.JPG](https://commons.wikimedia.org/wiki/File:Tsai.JPG) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Ногооны салат · `menu-salad.webp` | OpenAI ImageGen | OpenAI ImageGen | Төслийн захиалгаар үүсгэсэн жишиг дүрслэл |
| Айраг · `menu-airag.webp` | Takoradee | [Bowl of Kumis.JPG](https://commons.wikimedia.org/wiki/File:Bowl_of_Kumis.JPG) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Хонины шөл · `menu-mutton-soup.webp` | Аркадий Зарубин | [Buhler-borgoy.jpg](https://commons.wikimedia.org/wiki/File:Buhler-borgoy.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Аарцтай бялуу · `menu-curd-cake.webp` | OpenAI ImageGen | OpenAI ImageGen | Төслийн захиалгаар үүсгэсэн жишиг дүрслэл |
