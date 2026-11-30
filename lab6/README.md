# Лабораторийн ажил 6 — AJAX ба JSON

- Хичээл: F.ITM202 Веб хөгжүүлэлт
- Баг: Хөх тэнгэр
- Оюутан: А.Сугар-Очир (B252270076)
- Хариуцсан хуудас: news.html#lab6-news
- Файлууд: news.html, css/lab6.css, js/lab6.js, data/news.json, data/empty-news.json, fragments/news-notice.html, server.py

## Ажиллуулах
Python 3 ашиглан repository-ийн үндсэн хавтсаас `py server.py` (эсвэл `python server.py`) ажиллуулна. http://127.0.0.1:8000/news.html#lab6-news нээнэ. Ctrl+C дарж зогсооно. Live Server дангаараа POST endpoint боловсруулахгүй.

## Код
HTML GET: fragments/news-notice.html; JSON GET: data/news.json (3 бичлэг, 6 талбар), data/empty-news.json; POST: /api/feedback. id, views нь number; title, category, date нь string; date ISO YYYY-MM-DD; published нь boolean бөгөөд Нийтлэгдсэн/Ноорог гэж харуулна. JSON хүснэгтийн утгыг textContent ашиглан оруулна. HTML нь өөрийн хянаж буй тогтмол эх үүсвэр. fetch/async/await нь UI-г блоклохгүй, харин синхрон хүсэлт main thread-ийг хүлээлгэж UI гацаана. response.ok, try/catch/finally ашиглан HTTP алдаа болон loading/success/empty/error төлөвийг боловсруулна. request() нь cache ашиглахгүй, AbortSignal.timeout(10000) нь 10 секундийн хязгаар тогтооно. POST JSON.stringify ашиглаж, сервер нэр болон саналын уртыг шалгана; saved:false нь бодитоор хадгалаагүйг илтгэнэ. JSON бус алдаанд HTTP кодыг хадгална.

## Туршилт
| Үйлдэл | HTTP | Үр дүн |
| --- | --- | --- |
| Мэдээлэл ачаалах, Мэдээ шинэчлэх | 200 | HTML, 3 мөр |
| Хоосон жагсаалт | 200 | Мэдээ байхгүй |
| JSON хэсгийн GET алдаа турших | 404 | Алдааны мэдэгдэл |
| HTML хэсгийн GET алдаа турших | 404 | Алдааны мэдэгдэл |
| Нэр, санал бөглөөд илгээх | 200 | Хүлээн авлаа, хадгалаагүй |
| POST алдаа турших | 400 | Алдааны мэдэгдэл |

Файл өөрчлөх шаардлагагүй. Хэвийн товчоор алдааны дараа сэргээнэ. [Бодит 9 HTTP хүсэлт/хариу](requests.txt), [браузерийн тестийн бүртгэл](browser-tests.txt). ZIP-д зургаан шинэ screenshot орсон; зураг авахдаа sticky цэсийг түр static болгосон. Chromium localhost-ыг шууд нээхийг хориглосон тул HTML/CSS/JS-г түр дотогш холбоод бодит Python серверийн хариуг дамжуулж DOM-г шалгасан. HTML 502, сүлжээний алдаа, TimeoutError-ийг дуурайлган шалгасан; бодит хугацаа дуусах туршилт биш. 360/768/1280px, Lab 5-ын санал/reset, бусад хуудсыг шалгасан. Өөрийн компьютер дээр Chrome F12 → Network → Fetch/XHR → Status, Payload, Response шалгана.

## Судлах материал
- https://www.w3schools.com/js/js_api_fetch.asp
- https://www.w3schools.com/js/js_async.asp
- https://www.w3schools.com/js/js_json_intro.asp
- https://www.w3schools.com/js/js_json_stringify.asp

Туслах хэрэгсэл: ChatGPT-ээр жишээ код, засвар, туршилт болон багцлалтад туслуулсан. Гол кодыг өөрөө бичиж, ойлгож, бие даан хамгаална. Main-д хамгаалсны дараа нэгтгэнэ.
