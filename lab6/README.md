# Лабораторийн ажил 6 — AJAX ба JSON

- Хичээл: F.ITM202 Веб хөгжүүлэлт
- Баг: Хөх тэнгэр
- Оюутан: А.Сугар-Очир (B252270076)
- Хариуцсан хуудас: news.html#lab6-news
- Файлууд: news.html, css/lab6.css, js/lab6.js, data/news.json, data/empty-news.json, fragments/news-notice.html, server.py

## Ажиллуулах
Repository-ийн үндсэн хавтсаас Python 3 ашиглан `python server.py` (Windows: `py server.py`) ажиллуулаад http://127.0.0.1:8000/news.html#lab6-news нээнэ. Ctrl+C дарж зогсооно. Live Server дангаараа POST хийхгүй.

## Хүсэлт ба тайлбар
HTML GET: fragments/news-notice.html; JSON GET: data/news.json (3 бичлэг, 6 талбар), data/empty-news.json; POST: /api/feedback. id, views нь number; title, category, date нь string; date ISO YYYY-MM-DD; published нь boolean бөгөөд Нийтлэгдсэн/Ноорог гэж харуулна. JSON хүснэгтийн утгыг textContent ашиглан оруулна. HTML нь өөрийн хянаж буй тогтмол эх үүсвэр. fetch/async/await нь UI-г блоклохгүй, харин синхрон хүсэлт main thread-ийг хүлээлгэж UI гацаана. response.ok, try/catch/finally ашиглан HTTP алдаа болон loading/success/empty/error төлөвийг боловсруулна. POST JSON.stringify ашиглаж, сервер нэр болон саналын уртыг шалгана; saved:false нь бодитоор хадгалаагүйг илтгэнэ.

## Туршилт
| Тохиолдол | HTTP | Үр дүн |
| --- | --- | --- |
| HTML болон JSON зөв | 200 | HTML, 3 мөр |
| Хоосон массив | 200 | Мэдээ байхгүй |
| JSON зам алдаатай | 404 | Алдааны мэдэгдэл |
| HTML зам алдаатай | 404 | Алдааны мэдэгдэл |
| POST зөв | 200 | Хүлээн авлаа, хадгалаагүй |
| POST буруу | 400 | Алдааны мэдэгдэл |

[HTTP хүсэлт/хариуны бүртгэл](requests.txt). ZIP-д зургаан screenshot орсон. Chromium localhost-ыг шууд нээхийг хориглосон тул бодит Python сервер рүү HTTP дамжуулагч ашиглан DOM-г туршсан; хуурамч хариу биш. ZIP нь өмнөх Balanced Lab 5-ыг хадгалсан, GitHub-ийн Lab 5 нь өмнөх commit хэвээр. Lab 6-ын код адил. Main-д хамгаалсны дараа нэгтгэнэ.

Алдаа турших: JSON/HTML файлыг түр нэр өөрчлөөд ачаалж, нэрийг буцаана; POST нэрэнд хоёр зай, саналд таван зай оруулна. Хоосон жагсаалтыг дэлгэцийн товчоор туршина.

## Судлах материал
- https://www.w3schools.com/js/js_api_fetch.asp
- https://www.w3schools.com/js/js_async.asp
- https://www.w3schools.com/js/js_json_intro.asp

Туслах хэрэгсэл: ChatGPT-ээр жишээ хэрэгжүүлэлт, сервер, туршилт, багцлалтад туслуулсан. Гол кодыг өөрөө бичиж, ойлгож, бие даан хамгаална.
